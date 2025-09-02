import axios, { AxiosResponse } from 'axios';
import { auditLogger } from '@/lib/supabase';

// Types for ESGi API based on official documentation
export interface ESGiConfig {
  baseUrl: string;
  apiKey: string;
  timeout?: number;
}

export interface ESGiEvidenceParams {
  lei: string;
  dataPoint: string;
  year: string;
  documentName: string;
}

export interface ESGiEvidenceResult {
  name: string;
  contentType: string;
  document: string; // Base64 encoded file
}

export interface ESGiCompanyDataRequest {
  lei: string;
  returnEvidence: boolean;
  dataElements: Array<{
    name: string;
    period: string;
  }>;
}

export interface ESGiCompanyAccessDataRequest {
  data: ESGiCompanyDataRequest[];
}

export interface ESGiCompanyAvailableDataRequest {
  lei: string[];
}

export interface ESGiDataElement {
  name: string;
  period: string;
}

export interface ESGiDataAccessElement {
  name: string;
  period: string;
  value: string;
  unit: any;
  evidence: string[];
}

export interface ESGiCompanyDataResponse {
  legalName: string;
  lei: string;
  validLei: boolean;
  dataElements: ESGiDataElement[];
}

export interface ESGiCompanyAccessDataResponse {
  legalName: string;
  lei: string;
  validLei: boolean;
  dataElements: ESGiDataAccessElement[];
}

export interface ESGiResponse {
  success: boolean;
  data: any;
  error?: string;
}

export interface ESGiError {
  success: false;
  error: string;
  code: string;
  details?: any;
}

// Default configuration
const DEFAULT_CONFIG: ESGiConfig = {
  baseUrl: 'https://esgi.nayaone.com',
  apiKey: 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw',
  timeout: 30000, // 30 seconds
};

export class ESGiService {
  private config: ESGiConfig;
  private axiosInstance: any;

  constructor(config: Partial<ESGiConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.initializeAxios();
  }

  private initializeAxios() {
    this.axiosInstance = axios.create({
      baseURL: this.config.baseUrl,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'sandpit-key': this.config.apiKey,
      },
    });

    // Add request interceptor for logging
    this.axiosInstance.interceptors.request.use(
      (config: any) => {
        console.log(`ESGi API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error: any) => {
        console.error('ESGi API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => {
        console.log(`ESGi API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error: any) => {
        console.error('ESGi API Response Error:', error.response?.status, error.response?.data);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get evidence document from ESGi using the official API endpoint
   */
  async getEvidence(
    params: ESGiEvidenceParams,
    context: { tenantId: string; userId: string }
  ): Promise<ESGiResponse> {
    try {
      // Log the request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_EVIDENCE',
        'esgi_service',
        {
          lei: params.lei,
          dataPoint: params.dataPoint,
          year: params.year,
          documentName: params.documentName,
          timestamp: new Date().toISOString(),
        }
      );

      // Use the correct API endpoint from the official documentation
      const url = `/esgi-data-api/v1/sfdr/evidence/${params.lei}/${params.dataPoint}/${params.year}/${params.documentName}`;

      const response = await this.axiosInstance.get(url);

      // Transform the response to match our interface
      const result: ESGiEvidenceResult = {
        name: response.data.name,
        contentType: response.data.contentType,
        document: response.data.document,
      };

      const esgiResponse: ESGiResponse = {
        success: true,
        data: result,
      };

      // Log successful response
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_EVIDENCE_SUCCESS',
        'esgi_service',
        {
          lei: params.lei,
          dataPoint: params.dataPoint,
          year: params.year,
          documentName: params.documentName,
          contentType: result.contentType,
          timestamp: new Date().toISOString(),
        }
      );

      return esgiResponse;
    } catch (error: any) {
      const errorResult: ESGiError = {
        success: false,
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
        details: error.response?.data,
      };

      // Log error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_EVIDENCE_ERROR',
        'esgi_service',
        {
          lei: params.lei,
          dataPoint: params.dataPoint,
          year: params.year,
          documentName: params.documentName,
          error: errorResult.error,
          code: errorResult.code,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResult;
    }
  }

  /**
   * Get available data for companies using their LEI
   */
  async getCompanyAvailableData(
    leis: string[],
    context: { tenantId: string; userId: string }
  ): Promise<ESGiResponse> {
    try {
      // Log the request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_COMPANY_AVAILABLE_DATA',
        'esgi_service',
        {
          leis,
          timestamp: new Date().toISOString(),
        }
      );

      const requestData: ESGiCompanyAvailableDataRequest = {
        lei: leis,
      };

      const response = await this.axiosInstance.post('/esgi-data-api/v1/sfdr/company-available-data', requestData);

      const esgiResponse: ESGiResponse = {
        success: true,
        data: response.data,
      };

      // Log successful response
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_COMPANY_AVAILABLE_DATA_SUCCESS',
        'esgi_service',
        {
          leis,
          resultsCount: response.data.length,
          timestamp: new Date().toISOString(),
        }
      );

      return esgiResponse;
    } catch (error: any) {
      const errorResult: ESGiError = {
        success: false,
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
        details: error.response?.data,
      };

      // Log error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_COMPANY_AVAILABLE_DATA_ERROR',
        'esgi_service',
        {
          leis,
          error: errorResult.error,
          code: errorResult.code,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResult;
    }
  }

  /**
   * Access data for companies using their LEI, data element name and period
   */
  async getCompanyAccessData(
    requests: ESGiCompanyDataRequest[],
    context: { tenantId: string; userId: string }
  ): Promise<ESGiResponse> {
    try {
      // Log the request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_COMPANY_ACCESS_DATA',
        'esgi_service',
        {
          requestCount: requests.length,
          timestamp: new Date().toISOString(),
        }
      );

      const requestData: ESGiCompanyAccessDataRequest = {
        data: requests,
      };

      const response = await this.axiosInstance.post('/esgi-data-api/v1/sfdr/company-access-data', requestData);

      const esgiResponse: ESGiResponse = {
        success: true,
        data: response.data,
      };

      // Log successful response
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_COMPANY_ACCESS_DATA_SUCCESS',
        'esgi_service',
        {
          requestCount: requests.length,
          resultsCount: response.data.length,
          timestamp: new Date().toISOString(),
        }
      );

      return esgiResponse;
    } catch (error: any) {
      const errorResult: ESGiError = {
        success: false,
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
        details: error.response?.data,
      };

      // Log error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_COMPANY_ACCESS_DATA_ERROR',
        'esgi_service',
        {
          requestCount: requests.length,
          error: errorResult.error,
          code: errorResult.code,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResult;
    }
  }

  /**
   * Get evidence with legacy URL support (for backward compatibility)
   */
  async getEvidenceByUrl(
    url: string,
    context: { tenantId: string; userId: string }
  ): Promise<ESGiResponse> {
    try {
      // Log the request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_EVIDENCE_BY_URL',
        'esgi_service',
        {
          url,
          timestamp: new Date().toISOString(),
        }
      );

      // Extract parameters from the legacy URL format
      const urlParts = url.split('/');
      const lei = urlParts[urlParts.length - 4] || 'unknown';
      const dataPoint = urlParts[urlParts.length - 3] || 'unknown';
      const year = urlParts[urlParts.length - 2] || 'unknown';
      const documentName = urlParts[urlParts.length - 1] || 'unknown';

      // Use the new API endpoint
      const apiUrl = `/esgi-data-api/v1/sfdr/evidence/${lei}/${dataPoint}/${year}/${documentName}`;
      const response = await this.axiosInstance.get(apiUrl);

      const result: ESGiEvidenceResult = {
        name: response.data.name,
        contentType: response.data.contentType,
        document: response.data.document,
      };

      const esgiResponse: ESGiResponse = {
        success: true,
        data: result,
      };

      // Log successful response
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_EVIDENCE_BY_URL_SUCCESS',
        'esgi_service',
        {
          url,
          lei,
          dataPoint,
          year,
          documentName,
          contentType: result.contentType,
          timestamp: new Date().toISOString(),
        }
      );

      return esgiResponse;
    } catch (error: any) {
      const errorResult: ESGiError = {
        success: false,
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
        details: error.response?.data,
      };

      // Log error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESGI_GET_EVIDENCE_BY_URL_ERROR',
        'esgi_service',
        {
          url,
          error: errorResult.error,
          code: errorResult.code,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResult;
    }
  }

  /**
   * Health check for the ESGi API
   */
  async healthCheck(): Promise<{ status: string; message: string }> {
    try {
      // Test with a simple company available data request
      const testRequest = {
        lei: ['IWUQB36BXD6OWD6X4T14'],
      };

      const response = await this.axiosInstance.post('/esgi-data-api/v1/sfdr/company-available-data', testRequest);

      return {
        status: 'healthy',
        message: 'ESGi API is responding correctly',
      };
    } catch (error: any) {
      return {
        status: 'unhealthy',
        message: error.response?.data?.message || error.message || 'Unknown error',
      };
    }
  }
}

// Export singleton instance
export const esgiService = new ESGiService();

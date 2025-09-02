import axios, { AxiosResponse } from 'axios';
import { auditLogger } from '@/lib/supabase';

// Types for ESG Enterprise API
export interface ESGEnterpriseConfig {
  baseUrl: string;
  sandpitKey: string;
  timeout?: number;
}

export interface ESGEnterpriseSearchParams {
  q: string;
  limit?: number;
  offset?: number;
  filters?: Record<string, any>;
}

export interface ESGEnterpriseSearchResult {
  id: string;
  name: string;
  ticker?: string;
  isin?: string;
  sector?: string;
  country?: string;
  esgScore?: number;
  environmentalScore?: number;
  socialScore?: number;
  governanceScore?: number;
  lastUpdated?: string;
  dataSource?: string;
  // ESG Enterprise specific fields
  environmentGrade?: string;
  environmentLevel?: string;
  socialGrade?: string;
  socialLevel?: string;
  governanceGrade?: string;
  governanceLevel?: string;
  totalGrade?: string;
  totalLevel?: string;
  exchangeSymbol?: string;
}

export interface ESGEnterpriseResponse {
  success: boolean;
  data: ESGEnterpriseSearchResult[];
  total: number;
  limit: number;
  offset: number;
  error?: string;
}

export interface ESGEnterpriseError {
  success: false;
  error: string;
  code: string;
  details?: any;
}

// Default configuration
const DEFAULT_CONFIG: ESGEnterpriseConfig = {
  baseUrl: 'https://esgenterprise.nayaone.com/api',
  sandpitKey: 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw',
  timeout: 30000, // 30 seconds
};

export class ESGEnterpriseService {
  private config: ESGEnterpriseConfig;
  private axiosInstance: any;

  constructor(config: Partial<ESGEnterpriseConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.initializeAxios();
  }

  private initializeAxios() {
    this.axiosInstance = axios.create({
      baseURL: this.config.baseUrl,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'sandpit-key': this.config.sandpitKey,
      },
    });

    // Add request interceptor for logging
    this.axiosInstance.interceptors.request.use(
      (config: any) => {
        console.log(`ESG Enterprise API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error: any) => {
        console.error('ESG Enterprise API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => {
        console.log(`ESG Enterprise API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error: any) => {
        console.error('ESG Enterprise API Response Error:', error.response?.status, error.response?.data);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Search for companies in the ESG Enterprise database
   */
  async searchCompanies(
    params: ESGEnterpriseSearchParams,
    context: { tenantId: string; userId: string }
  ): Promise<ESGEnterpriseResponse> {
    try {
      // Log the search request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESG_ENTERPRISE_SEARCH',
        'esg_enterprise_service',
        {
          query: params.q,
          limit: params.limit,
          offset: params.offset,
          timestamp: new Date().toISOString(),
        }
      );

      const response = await this.axiosInstance.get('/Authorization/search', {
        params: {
          q: params.q,
          limit: params.limit || 20,
          offset: params.offset || 0,
          ...params.filters,
        },
      });

      // Transform the response to match our interface
      const transformedData = this.transformSearchResults(response.data);

      const result: ESGEnterpriseResponse = {
        success: true,
        data: transformedData,
        total: response.data.total || transformedData.length,
        limit: params.limit || 20,
        offset: params.offset || 0,
      };

      // Log successful response
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESG_ENTERPRISE_SEARCH_SUCCESS',
        'esg_enterprise_service',
        {
          query: params.q,
          resultsCount: result.data.length,
          total: result.total,
          timestamp: new Date().toISOString(),
        }
      );

      return result;
    } catch (error: any) {
      const errorResult: ESGEnterpriseError = {
        success: false,
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
        details: error.response?.data,
      };

      // Log error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESG_ENTERPRISE_SEARCH_ERROR',
        'esg_enterprise_service',
        {
          query: params.q,
          error: errorResult.error,
          code: errorResult.code,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResult;
    }
  }

  /**
   * Get detailed ESG data for a specific company
   */
  async getCompanyESGData(
    companyId: string,
    context: { tenantId: string; userId: string }
  ): Promise<ESGEnterpriseSearchResult> {
    try {
      // Log the request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESG_ENTERPRISE_COMPANY_DATA',
        'esg_enterprise_service',
        {
          companyId,
          timestamp: new Date().toISOString(),
        }
      );

      const response = await this.axiosInstance.get(`/Authorization/company/${companyId}`);

      const result = this.transformCompanyData(response.data);

      // Log successful response
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESG_ENTERPRISE_COMPANY_DATA_SUCCESS',
        'esg_enterprise_service',
        {
          companyId,
          companyName: result.name,
          timestamp: new Date().toISOString(),
        }
      );

      return result;
    } catch (error: any) {
      const errorResult: ESGEnterpriseError = {
        success: false,
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
        details: error.response?.data,
      };

      // Log error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESG_ENTERPRISE_COMPANY_DATA_ERROR',
        'esg_enterprise_service',
        {
          companyId,
          error: errorResult.error,
          code: errorResult.code,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResult;
    }
  }

  /**
   * Get ESG scores for multiple companies
   */
  async getBulkESGScores(
    companyIds: string[],
    context: { tenantId: string; userId: string }
  ): Promise<ESGEnterpriseSearchResult[]> {
    try {
      // Log the request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESG_ENTERPRISE_BULK_SCORES',
        'esg_enterprise_service',
        {
          companyCount: companyIds.length,
          timestamp: new Date().toISOString(),
        }
      );

      const response = await this.axiosInstance.post('/Authorization/bulk-scores', {
        companyIds,
      });

      const results = response.data.map((item: any) => this.transformCompanyData(item));

      // Log successful response
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESG_ENTERPRISE_BULK_SCORES_SUCCESS',
        'esg_enterprise_service',
        {
          companyCount: results.length,
          timestamp: new Date().toISOString(),
        }
      );

      return results;
    } catch (error: any) {
      const errorResult: ESGEnterpriseError = {
        success: false,
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
        details: error.response?.data,
      };

      // Log error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'ESG_ENTERPRISE_BULK_SCORES_ERROR',
        'esg_enterprise_service',
        {
          companyCount: companyIds.length,
          error: errorResult.error,
          code: errorResult.code,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResult;
    }
  }

  /**
   * Transform search results to match our interface
   */
  private transformSearchResults(data: any): ESGEnterpriseSearchResult[] {
    if (!Array.isArray(data)) {
      return [];
    }

    return data.map((item: any) => ({
      id: item.esg_id?.toString() || item.id || item.companyId || item.stock_symbol,
      name: item.company_name || item.name || item.companyName || 'Unknown',
      ticker: item.stock_symbol || item.ticker,
      isin: item.isin,
      sector: item.sector || item.industry,
      country: item.country || item.region,
      esgScore: item.total || item.esgScore || item.overallScore,
      environmentalScore: item.environment_score || item.environmentalScore || item.envScore,
      socialScore: item.social_score || item.socialScore || item.socScore,
      governanceScore: item.governance_score || item.governanceScore || item.govScore,
      lastUpdated: item.last_processing_date || item.lastUpdated || item.updatedAt,
      dataSource: 'ESG Enterprise',
      // Additional ESG Enterprise specific fields
      environmentGrade: item.environment_grade,
      environmentLevel: item.environment_level,
      socialGrade: item.social_grade,
      socialLevel: item.social_level,
      governanceGrade: item.governance_grade,
      governanceLevel: item.governance_level,
      totalGrade: item.total_grade,
      totalLevel: item.total_level,
      exchangeSymbol: item.exchange_symbol,
    }));
  }

  /**
   * Transform company data to match our interface
   */
  private transformCompanyData(data: any): ESGEnterpriseSearchResult {
    return {
      id: data.esg_id?.toString() || data.id || data.companyId || data.stock_symbol,
      name: data.company_name || data.name || data.companyName || 'Unknown',
      ticker: data.stock_symbol || data.ticker,
      isin: data.isin,
      sector: data.sector || data.industry,
      country: data.country || data.region,
      esgScore: data.total || data.esgScore || data.overallScore,
      environmentalScore: data.environment_score || data.environmentalScore || data.envScore,
      socialScore: data.social_score || data.socialScore || data.socScore,
      governanceScore: data.governance_score || data.governanceScore || data.govScore,
      lastUpdated: data.last_processing_date || data.lastUpdated || data.updatedAt,
      dataSource: 'ESG Enterprise',
      // Additional ESG Enterprise specific fields
      environmentGrade: data.environment_grade,
      environmentLevel: data.environment_level,
      socialGrade: data.social_grade,
      socialLevel: data.social_level,
      governanceGrade: data.governance_grade,
      governanceLevel: data.governance_level,
      totalGrade: data.total_grade,
      totalLevel: data.total_level,
      exchangeSymbol: data.exchange_symbol,
    };
  }

  /**
   * Health check for the ESG Enterprise API
   */
  async healthCheck(): Promise<{ status: string; message: string }> {
    try {
      const response = await this.axiosInstance.get('/Authorization/search', {
        params: { q: 'test', limit: 1 },
      });

      return {
        status: 'healthy',
        message: 'ESG Enterprise API is responding correctly',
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
export const esgEnterpriseService = new ESGEnterpriseService();

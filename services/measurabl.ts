import axios, { AxiosResponse } from 'axios';
import { auditLogger } from '@/lib/supabase';

// Types for Measurabl API
export interface MeasurablConfig {
  baseUrl: string;
  sandpitKey: string;
  timeout?: number;
}

export interface MeasurablPortfolio {
  id: string;
  name: string;
  description?: string;
  type?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  properties?: Record<string, any>;
  metrics?: Record<string, any>;
  dataSource?: string;
}

export interface MeasurablPortfolioListParams {
  limit?: number;
  offset?: number;
  filters?: Record<string, any>;
}

export interface MeasurablPortfolioListResponse {
  success: boolean;
  data: MeasurablPortfolio[];
  total: number;
  limit: number;
  offset: number;
  error?: string;
}

export interface MeasurablError {
  success: false;
  error: string;
  code: string;
  details?: any;
}

// Default configuration
const DEFAULT_CONFIG: MeasurablConfig = {
  baseUrl: 'https://measurabl.nayaone.com',
  sandpitKey: 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw',
  timeout: 30000, // 30 seconds
};

export class MeasurablService {
  private config: MeasurablConfig;
  private axiosInstance: any;

  constructor(config: Partial<MeasurablConfig> = {}) {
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
        console.log(`Measurabl API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error: any) => {
        console.error('Measurabl API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => {
        console.log(`Measurabl API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error: any) => {
        console.error('Measurabl API Response Error:', error.response?.status, error.response?.data);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get list of portfolios
   */
  async getPortfolios(
    params: MeasurablPortfolioListParams = {},
    context: { tenantId: string; userId: string }
  ): Promise<MeasurablPortfolioListResponse> {
    try {
      const startTime = Date.now();

      // Log the request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MEASURABL_GET_PORTFOLIOS',
        'api_measurabl',
        {
          params,
          timestamp: new Date().toISOString(),
        }
      );

      const response = await this.axiosInstance.get('/core/v0/portfolios', {
        params: {
          limit: params.limit || 20,
          offset: params.offset || 0,
          ...params.filters,
        },
      });

      const executionTime = Date.now() - startTime;

      // Transform the response to match our interface
      const portfolios: MeasurablPortfolio[] = Array.isArray(response.data) 
        ? response.data.map((item: any) => this.transformPortfolio(item))
        : [];

      const result: MeasurablPortfolioListResponse = {
        success: true,
        data: portfolios,
        total: portfolios.length,
        limit: params.limit || 20,
        offset: params.offset || 0,
      };

      // Log the successful response
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MEASURABL_GET_PORTFOLIOS_SUCCESS',
        'api_measurabl',
        {
          result: {
            total: result.total,
            limit: result.limit,
            offset: result.offset,
          },
          executionTime,
          timestamp: new Date().toISOString(),
        }
      );

      return result;

    } catch (error: any) {
      const errorResponse: MeasurablError = {
        success: false,
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
        details: error.response?.data || error.stack,
      };

      // Log the error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MEASURABL_GET_PORTFOLIOS_ERROR',
        'api_measurabl',
        {
          error: errorResponse,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResponse;
    }
  }

  /**
   * Get a specific portfolio by ID
   */
  async getPortfolio(
    portfolioId: string,
    context: { tenantId: string; userId: string }
  ): Promise<MeasurablPortfolio> {
    try {
      const startTime = Date.now();

      // Log the request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MEASURABL_GET_PORTFOLIO',
        'api_measurabl',
        {
          portfolioId,
          timestamp: new Date().toISOString(),
        }
      );

      const response = await this.axiosInstance.get(`/core/v0/portfolios/${portfolioId}`);

      const executionTime = Date.now() - startTime;
      const portfolio = this.transformPortfolio(response.data);

      // Log the successful response
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MEASURABL_GET_PORTFOLIO_SUCCESS',
        'api_measurabl',
        {
          portfolioId,
          executionTime,
          timestamp: new Date().toISOString(),
        }
      );

      return portfolio;

    } catch (error: any) {
      const errorResponse: MeasurablError = {
        success: false,
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
        details: error.response?.data || error.stack,
      };

      // Log the error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MEASURABL_GET_PORTFOLIO_ERROR',
        'api_measurabl',
        {
          portfolioId,
          error: errorResponse,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResponse;
    }
  }

  /**
   * Health check for the Measurabl API
   */
  async healthCheck(context: { tenantId: string; userId: string }): Promise<{ success: boolean; status: string; timestamp: string }> {
    try {
      const startTime = Date.now();

      // Log the health check request
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MEASURABL_HEALTH_CHECK',
        'api_measurabl',
        {
          timestamp: new Date().toISOString(),
        }
      );

      const response = await this.axiosInstance.get('/core/v0/portfolios', {
        params: { limit: 1 },
      });

      const executionTime = Date.now() - startTime;

      const result = {
        success: true,
        status: 'healthy',
        timestamp: new Date().toISOString(),
        executionTime,
      };

      // Log the successful health check
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MEASURABL_HEALTH_CHECK_SUCCESS',
        'api_measurabl',
        {
          result,
          timestamp: new Date().toISOString(),
        }
      );

      return result;

    } catch (error: any) {
      const errorResponse = {
        success: false,
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.response?.data?.message || error.message || 'Unknown error occurred',
        code: error.response?.status?.toString() || 'UNKNOWN_ERROR',
      };

      // Log the health check error
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MEASURABL_HEALTH_CHECK_ERROR',
        'api_measurabl',
        {
          error: errorResponse,
          timestamp: new Date().toISOString(),
        }
      );

      throw errorResponse;
    }
  }

  /**
   * Transform raw API response to our standardized format
   */
  private transformPortfolio(rawData: any): MeasurablPortfolio {
    return {
      id: rawData.id || rawData.portfolio_id || rawData.portfolioId || '',
      name: rawData.name || rawData.portfolio_name || rawData.portfolioName || '',
      description: rawData.description || rawData.portfolio_description || '',
      type: rawData.type || rawData.portfolio_type || '',
      status: rawData.status || rawData.portfolio_status || '',
      createdAt: rawData.created_at || rawData.createdAt || rawData.created_date || '',
      updatedAt: rawData.updated_at || rawData.updatedAt || rawData.updated_date || '',
      properties: rawData.properties || rawData.attributes || {},
      metrics: rawData.metrics || rawData.data || {},
      dataSource: 'Measurabl',
    };
  }
}

// Export a default instance
export const measurablService = new MeasurablService();

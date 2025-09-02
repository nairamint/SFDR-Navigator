import { MSCIData, SFDRError } from '@/types';
import { supabaseAdmin, auditLogger } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

export interface MSCIConfig {
  clientId: string;
  clientSecret: string;
  apiUrl: string;
  timeout?: number;
  maxRetries?: number;
}

export interface MSCIApiResponse {
  success: boolean;
  data?: any;
  error?: string;
  rateLimitRemaining?: number;
  rateLimitReset?: number;
}

export interface MSCISearchParams {
  isin?: string;
  ticker?: string;
  companyName?: string;
  limit?: number;
  offset?: number;
}

export class MSCIService {
  private config: MSCIConfig;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;
  private cache: Map<string, { data: MSCIData; expiry: number }> = new Map();

  constructor(config: MSCIConfig) {
    this.config = {
      timeout: 30000,
      maxRetries: 3,
      ...config,
    };
  }

  /**
   * Get MSCI ESG data for a specific ISIN
   */
  async getESGData(
    isin: string,
    context: {
      tenantId: string;
      userId: string;
    }
  ): Promise<MSCIData> {
    const startTime = Date.now();
    const requestId = uuidv4();

    try {
      // Check cache first
      const cacheKey = `esg_${isin}_${context.tenantId}`;
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiry > Date.now()) {
        await this.logMSCIUsage(context.tenantId, context.userId, requestId, {
          isin,
          operation: 'GET_ESG_DATA',
          cached: true,
          duration: Date.now() - startTime,
        });
        return cached.data;
      }

      // Check database for existing data
      const existingData = await this.getFromDatabase(isin, context.tenantId);
      if (existingData && this.isDataFresh(existingData.lastUpdated)) {
        // Cache the database result
        this.cache.set(cacheKey, {
          data: existingData,
          expiry: Date.now() + 3600000, // 1 hour cache
        });
        
        await this.logMSCIUsage(context.tenantId, context.userId, requestId, {
          isin,
          operation: 'GET_ESG_DATA',
          source: 'database',
          cached: false,
          duration: Date.now() - startTime,
        });
        
        return existingData;
      }

      // Fetch from MSCI API
      const apiResponse = await this.fetchFromMSCIAPI(isin, requestId);
      
      if (!apiResponse.success || !apiResponse.data) {
        throw new Error(`MSCI API error: ${apiResponse.error || 'Unknown error'}`);
      }

      // Transform API response to MSCIData format
      const msciData = this.transformAPIResponse(apiResponse.data, isin);

      // Store in database
      await this.storeInDatabase(msciData, context.tenantId);

      // Cache the result
      this.cache.set(cacheKey, {
        data: msciData,
        expiry: Date.now() + 3600000, // 1 hour cache
      });

      // Log successful API call
      await this.logMSCIUsage(context.tenantId, context.userId, requestId, {
        isin,
        operation: 'GET_ESG_DATA',
        source: 'api',
        cached: false,
        duration: Date.now() - startTime,
        rateLimitRemaining: apiResponse.rateLimitRemaining,
      });

      return msciData;

    } catch (error) {
      console.error('MSCI ESG data fetch failed:', error);
      
      // Log error for audit
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MSCI_API_ERROR',
        'msci_service',
        {
          isin,
          requestId,
          error: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime,
        }
      );

      throw new SFDRError({
        code: 'MSCI_API_ERROR',
        message: `Failed to fetch MSCI ESG data for ISIN ${isin}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { isin, requestId },
        timestamp: new Date().toISOString(),
        requestId,
      });
    }
  }

  /**
   * Search for companies by various criteria
   */
  async searchCompanies(
    params: MSCISearchParams,
    context: {
      tenantId: string;
      userId: string;
    }
  ): Promise<MSCIData[]> {
    const startTime = Date.now();
    const requestId = uuidv4();

    try {
      // Get access token
      await this.ensureValidToken();

      const searchParams = new URLSearchParams();
      if (params.isin) searchParams.append('isin', params.isin);
      if (params.ticker) searchParams.append('ticker', params.ticker);
      if (params.companyName) searchParams.append('company_name', params.companyName);
      if (params.limit) searchParams.append('limit', params.limit.toString());
      if (params.offset) searchParams.append('offset', params.offset.toString());

      const response = await this.makeAuthenticatedRequest(
        `/v3/esg/search?${searchParams.toString()}`,
        requestId
      );

      if (!response.success || !response.data) {
        throw new Error(`MSCI search API error: ${response.error || 'Unknown error'}`);
      }

      // Transform search results
      const results = Array.isArray(response.data) 
        ? response.data.map(item => this.transformAPIResponse(item, item.isin || ''))
        : [];

      // Log successful search
      await this.logMSCIUsage(context.tenantId, context.userId, requestId, {
        operation: 'SEARCH_COMPANIES',
        params,
        resultCount: results.length,
        duration: Date.now() - startTime,
        rateLimitRemaining: response.rateLimitRemaining,
      });

      return results;

    } catch (error) {
      console.error('MSCI search failed:', error);
      
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MSCI_SEARCH_ERROR',
        'msci_service',
        {
          params,
          requestId,
          error: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime,
        }
      );

      throw new SFDRError({
        code: 'MSCI_SEARCH_ERROR',
        message: `Failed to search MSCI companies: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { params, requestId },
        timestamp: new Date().toISOString(),
        requestId,
      });
    }
  }

  /**
   * Get PAI indicators for SFDR compliance
   */
  async getPAIIndicators(
    isin: string,
    context: {
      tenantId: string;
      userId: string;
    }
  ): Promise<any> {
    const startTime = Date.now();
    const requestId = uuidv4();

    try {
      await this.ensureValidToken();

      const response = await this.makeAuthenticatedRequest(
        `/v3/esg/pai/${isin}`,
        requestId
      );

      if (!response.success || !response.data) {
        throw new Error(`MSCI PAI API error: ${response.error || 'Unknown error'}`);
      }

      // Log successful PAI fetch
      await this.logMSCIUsage(context.tenantId, context.userId, requestId, {
        isin,
        operation: 'GET_PAI_INDICATORS',
        duration: Date.now() - startTime,
        rateLimitRemaining: response.rateLimitRemaining,
      });

      return response.data;

    } catch (error) {
      console.error('MSCI PAI indicators fetch failed:', error);
      
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MSCI_PAI_ERROR',
        'msci_service',
        {
          isin,
          requestId,
          error: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime,
        }
      );

      throw new SFDRError({
        code: 'MSCI_PAI_ERROR',
        message: `Failed to fetch PAI indicators for ISIN ${isin}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { isin, requestId },
        timestamp: new Date().toISOString(),
        requestId,
      });
    }
  }

  /**
   * Get EU Taxonomy alignment data
   */
  async getTaxonomyAlignment(
    isin: string,
    context: {
      tenantId: string;
      userId: string;
    }
  ): Promise<any> {
    const startTime = Date.now();
    const requestId = uuidv4();

    try {
      await this.ensureValidToken();

      const response = await this.makeAuthenticatedRequest(
        `/v3/esg/taxonomy/${isin}`,
        requestId
      );

      if (!response.success || !response.data) {
        throw new Error(`MSCI Taxonomy API error: ${response.error || 'Unknown error'}`);
      }

      // Log successful taxonomy fetch
      await this.logMSCIUsage(context.tenantId, context.userId, requestId, {
        isin,
        operation: 'GET_TAXONOMY_ALIGNMENT',
        duration: Date.now() - startTime,
        rateLimitRemaining: response.rateLimitRemaining,
      });

      return response.data;

    } catch (error) {
      console.error('MSCI Taxonomy alignment fetch failed:', error);
      
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MSCI_TAXONOMY_ERROR',
        'msci_service',
        {
          isin,
          requestId,
          error: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime,
        }
      );

      throw new SFDRError({
        code: 'MSCI_TAXONOMY_ERROR',
        message: `Failed to fetch taxonomy alignment for ISIN ${isin}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { isin, requestId },
        timestamp: new Date().toISOString(),
        requestId,
      });
    }
  }

  /**
   * Bulk fetch ESG data for multiple ISINs
   */
  async getBulkESGData(
    isins: string[],
    context: {
      tenantId: string;
      userId: string;
    }
  ): Promise<MSCIData[]> {
    const startTime = Date.now();
    const requestId = uuidv4();

    try {
      // Check cache and database for existing data
      const results: MSCIData[] = [];
      const missingIsins: string[] = [];

      for (const isin of isins) {
        const cacheKey = `esg_${isin}_${context.tenantId}`;
        const cached = this.cache.get(cacheKey);
        
        if (cached && cached.expiry > Date.now()) {
          results.push(cached.data);
          continue;
        }

        const existingData = await this.getFromDatabase(isin, context.tenantId);
        if (existingData && this.isDataFresh(existingData.lastUpdated)) {
          this.cache.set(cacheKey, {
            data: existingData,
            expiry: Date.now() + 3600000,
          });
          results.push(existingData);
          continue;
        }

        missingIsins.push(isin);
      }

      // Fetch missing data from API in batches
      if (missingIsins.length > 0) {
        const batchSize = 50; // MSCI API batch limit
        for (let i = 0; i < missingIsins.length; i += batchSize) {
          const batch = missingIsins.slice(i, i + batchSize);
          const batchResults = await this.fetchBulkFromMSCIAPI(batch, requestId);
          results.push(...batchResults);
        }
      }

      // Log successful bulk fetch
      await this.logMSCIUsage(context.tenantId, context.userId, requestId, {
        operation: 'BULK_ESG_DATA',
        isinCount: isins.length,
        missingCount: missingIsins.length,
        duration: Date.now() - startTime,
      });

      return results;

    } catch (error) {
      console.error('MSCI bulk ESG data fetch failed:', error);
      
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'MSCI_BULK_ERROR',
        'msci_service',
        {
          isins,
          requestId,
          error: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime,
        }
      );

      throw new SFDRError({
        code: 'MSCI_BULK_ERROR',
        message: `Failed to fetch bulk ESG data: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { isins, requestId },
        timestamp: new Date().toISOString(),
        requestId,
      });
    }
  }

  /**
   * Private helper methods
   */

  private async ensureValidToken(): Promise<void> {
    if (!this.accessToken || Date.now() >= this.tokenExpiry) {
      await this.authenticate();
    }
  }

  private async authenticate(): Promise<void> {
    try {
      const response = await fetch(`${this.config.apiUrl}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
        }),
        signal: AbortSignal.timeout(this.config.timeout!),
      });

      if (!response.ok) {
        throw new Error(`Authentication failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      this.accessToken = data.access_token;
      this.tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000; // 1 minute buffer

    } catch (error) {
      console.error('MSCI authentication failed:', error);
      throw new Error(`MSCI authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async makeAuthenticatedRequest(
    endpoint: string,
    requestId: string,
    retries: number = 0
  ): Promise<MSCIApiResponse> {
    try {
      const response = await fetch(`${this.config.apiUrl}${endpoint}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'X-Request-ID': requestId,
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(this.config.timeout!),
      });

      const rateLimitRemaining = response.headers.get('X-RateLimit-Remaining');
      const rateLimitReset = response.headers.get('X-RateLimit-Reset');

      if (response.status === 401) {
        // Token expired, re-authenticate and retry
        if (retries < this.config.maxRetries!) {
          await this.authenticate();
          return this.makeAuthenticatedRequest(endpoint, requestId, retries + 1);
        }
        throw new Error('Authentication failed after retries');
      }

      if (response.status === 429) {
        // Rate limited
        const resetTime = rateLimitReset ? parseInt(rateLimitReset) * 1000 : Date.now() + 60000;
        const waitTime = resetTime - Date.now();
        if (waitTime > 0 && retries < this.config.maxRetries!) {
          await new Promise(resolve => setTimeout(resolve, waitTime));
          return this.makeAuthenticatedRequest(endpoint, requestId, retries + 1);
        }
        throw new Error('Rate limit exceeded');
      }

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      return {
        success: true,
        data,
        rateLimitRemaining: rateLimitRemaining ? parseInt(rateLimitRemaining) : undefined,
        rateLimitReset: rateLimitReset ? parseInt(rateLimitReset) : undefined,
      };

    } catch (error) {
      if (retries < this.config.maxRetries! && this.isRetryableError(error)) {
        const delay = Math.pow(2, retries) * 1000; // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.makeAuthenticatedRequest(endpoint, requestId, retries + 1);
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private async fetchFromMSCIAPI(isin: string, requestId: string): Promise<MSCIApiResponse> {
    await this.ensureValidToken();
    return this.makeAuthenticatedRequest(`/v3/esg/${isin}`, requestId);
  }

  private async fetchBulkFromMSCIAPI(isins: string[], requestId: string): Promise<MSCIData[]> {
    await this.ensureValidToken();
    
    const isinParam = isins.join(',');
    const response = await this.makeAuthenticatedRequest(
      `/v3/esg/bulk?isins=${isinParam}`,
      requestId
    );

    if (!response.success || !response.data) {
      throw new Error(`MSCI bulk API error: ${response.error || 'Unknown error'}`);
    }

    return Array.isArray(response.data) 
      ? response.data.map(item => this.transformAPIResponse(item, item.isin || ''))
      : [];
  }

  private transformAPIResponse(apiData: any, isin: string): MSCIData {
    return {
      isin,
      esgScore: apiData.esg_score || 0,
      esgRating: apiData.esg_rating || 'N/A',
      esgCategory: apiData.esg_category || 'N/A',
      climateScore: apiData.climate_score || null,
      climateRating: apiData.climate_rating || null,
      governanceScore: apiData.governance_score || null,
      governanceRating: apiData.governance_rating || null,
      socialScore: apiData.social_score || null,
      socialRating: apiData.social_rating || null,
      controversyScore: apiData.controversy_score || null,
      controversyRating: apiData.controversy_rating || null,
      lastUpdated: new Date().toISOString(),
      dataSource: 'MSCI',
    };
  }

  private async getFromDatabase(isin: string, tenantId: string): Promise<MSCIData | null> {
    const { data, error } = await supabaseAdmin
      .from('msci_data')
      .select('*')
      .eq('isin', isin)
      .eq('tenant_id', tenantId)
      .single();

    if (error || !data) {
      return null;
    }

    return {
      isin: data.isin,
      esgScore: data.esg_score,
      esgRating: data.esg_rating,
      esgCategory: data.esg_category,
      climateScore: data.climate_score,
      climateRating: data.climate_rating,
      governanceScore: data.governance_score,
      governanceRating: data.governance_rating,
      socialScore: data.social_score,
      socialRating: data.social_rating,
      controversyScore: data.controversy_score,
      controversyRating: data.controversy_rating,
      lastUpdated: data.last_updated,
      dataSource: 'MSCI',
    };
  }

  private async storeInDatabase(data: MSCIData, tenantId: string): Promise<void> {
    const { error } = await supabaseAdmin
      .from('msci_data')
      .upsert({
        isin: data.isin,
        esg_score: data.esgScore,
        esg_rating: data.esgRating,
        esg_category: data.esgCategory,
        climate_score: data.climateScore,
        climate_rating: data.climateRating,
        governance_score: data.governanceScore,
        governance_rating: data.governanceRating,
        social_score: data.socialScore,
        social_rating: data.socialRating,
        controversy_score: data.controversyScore,
        controversy_rating: data.controversyRating,
        last_updated: data.lastUpdated,
        tenant_id: tenantId,
      });

    if (error) {
      console.error('Failed to store MSCI data in database:', error);
      throw new Error(`Database storage failed: ${error.message}`);
    }
  }

  private isDataFresh(lastUpdated: string): boolean {
    const lastUpdate = new Date(lastUpdated);
    const now = new Date();
    const hoursDiff = (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60);
    return hoursDiff < 24; // Consider data fresh if less than 24 hours old
  }

  private isRetryableError(error: any): boolean {
    if (error instanceof Error) {
      const message = error.message.toLowerCase();
      return message.includes('timeout') || 
             message.includes('network') || 
             message.includes('connection') ||
             message.includes('rate limit');
    }
    return false;
  }

  private async logMSCIUsage(
    tenantId: string,
    userId: string,
    requestId: string,
    details: any
  ): Promise<void> {
    await auditLogger.log(
      tenantId,
      userId,
      'MSCI_API_USAGE',
      'msci_service',
      {
        requestId,
        ...details,
        timestamp: new Date().toISOString(),
      }
    );
  }

  private generateCacheKey(prompt: string, evidence?: any[]): string {
    const evidenceHash = evidence ? JSON.stringify(evidence) : '';
    return `${prompt}_${evidenceHash}`;
  }
}

// Export singleton instance
export const msciService = new MSCIService({
  clientId: process.env.MSCI_CLIENT_ID!,
  clientSecret: process.env.MSCI_CLIENT_SECRET!,
  apiUrl: process.env.MSCI_API_URL || 'https://api.msci.com',
});

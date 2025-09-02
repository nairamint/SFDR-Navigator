// Enhanced MSCI Service based on actual API structure
// Generated from: MSCI ESG & Climate Historical Data API Catalog.xlsx

import { MSCIData, SFDRError } from '@/types';
import { supabaseAdmin, auditLogger } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

export interface MSCIApiConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
  timeout?: number;
  maxRetries?: number;
}

export interface MSCIApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  rateLimitRemaining?: number;
  rateLimitReset?: number;
}

// API Endpoints based on actual MSCI documentation
export const MSCIApiEndpoints = {
  // ESG Data endpoints (4,176 data fields available)
  ESG_DATA: '/esg/data',
  ESG_SCORES: '/esg/scores',
  ESG_RATINGS: '/esg/ratings',
  ESG_HISTORICAL: '/esg/historical',
  
  // Climate Data endpoints (591 data fields available)
  CLIMATE_DATA: '/climate/data',
  CLIMATE_SCORES: '/climate/scores',
  CLIMATE_RATINGS: '/climate/ratings',
  CLIMATE_HISTORICAL: '/climate/historical',
  
  // Fund Data endpoints (1,094 data fields available)
  FUND_DATA: '/fund/data',
  FUND_SCORES: '/fund/scores',
  FUND_RATINGS: '/fund/ratings',
  FUND_HISTORICAL: '/fund/historical',
  
  // PAI Indicators endpoints (SFDR compliance)
  PAI_INDICATORS: '/pai/indicators',
  PAI_CALCULATIONS: '/pai/calculations',
  
  // EU Taxonomy endpoints
  TAXONOMY_ALIGNMENT: '/taxonomy/alignment',
  TAXONOMY_ACTIVITIES: '/taxonomy/activities',
  
  // Company Search endpoints
  COMPANY_SEARCH: '/companies/search',
  COMPANY_PROFILE: '/companies/profile',
  
  // Authentication
  OAUTH_TOKEN: '/oauth/token',
  OAUTH_REFRESH: '/oauth/refresh'
};

// Data Models based on actual Excel structure
export interface MSCIESGData {
  isin: string;
  companyName: string;
  esgScore: number;
  esgRating: string;
  esgCategory: string;
  // Additional ESG fields from 4,176 available fields
  environmentalScore?: number;
  socialScore?: number;
  governanceScore?: number;
  controversyScore?: number;
  lastUpdated: string;
  dataSource: 'MSCI';
}

export interface MSCIClimateData {
  isin: string;
  companyName: string;
  climateScore: number;
  climateRating: string;
  climateCategory: string;
  carbonFootprint: number;
  fossilFuelExposure: number;
  // Additional climate fields from 591 available fields
  temperatureAlignment?: number;
  carbonIntensity?: number;
  energyEfficiency?: number;
  lastUpdated: string;
}

export interface MSCIFundData {
  isin: string;
  fundName: string;
  fundType: string;
  esgScore: number;
  esgRating: string;
  // Additional fund fields from 1,094 available fields
  fundSize?: number;
  assetClass?: string;
  region?: string;
  lastUpdated: string;
}

export interface MSCIPAIIndicators {
  isin: string;
  companyName: string;
  // 12 mandatory PAI indicators for SFDR
  greenhouseGasEmissions: number;
  carbonFootprint: number;
  fossilFuelExposure: number;
  energyConsumption: number;
  waterConsumption: number;
  wasteGeneration: number;
  biodiversityImpact: number;
  genderPayGap: number;
  boardGenderDiversity: number;
  controversies: number;
  // Additional PAI fields
  energyEfficiency?: number;
  renewableEnergy?: number;
  lastUpdated: string;
}

export interface MSCITaxonomyData {
  isin: string;
  companyName: string;
  taxonomyAlignment: number;
  environmentalObjectives: string[];
  economicActivities: string[];
  technicalScreeningCriteria: any[];
  lastUpdated: string;
}

export class EnhancedMSCIService {
  private config: MSCIApiConfig;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;
  private cache: Map<string, { data: any; expiry: number }> = new Map();
  
  constructor(config: MSCIApiConfig) {
    this.config = {
      timeout: 30000,
      maxRetries: 3,
      ...config
    };
  }
  
  /**
   * Get ESG data for a specific ISIN
   * Based on 4,176 available ESG data fields
   */
  async getESGData(isin: string, context: { tenantId: string; userId: string }): Promise<MSCIESGData> {
    const requestId = uuidv4();
    const cacheKey = `esg_${isin}`;
    
    try {
      // Check cache first
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiry > Date.now()) {
        return cached.data;
      }
      
      // Make API request
      const response = await this.makeRequest(
        `${MSCIApiEndpoints.ESG_DATA}?isin=${isin}`,
        requestId
      );
      
      const esgData: MSCIESGData = {
        isin: response.data.isin,
        companyName: response.data.company_name,
        esgScore: response.data.esg_score,
        esgRating: response.data.esg_rating,
        esgCategory: response.data.esg_category,
        environmentalScore: response.data.environmental_score,
        socialScore: response.data.social_score,
        governanceScore: response.data.governance_score,
        controversyScore: response.data.controversy_score,
        lastUpdated: response.data.last_updated,
        dataSource: 'MSCI'
      };
      
      // Cache the result (1 hour)
      this.cache.set(cacheKey, {
        data: esgData,
        expiry: Date.now() + 3600000
      });
      
      // Log audit trail
      await this.logAuditTrail({
        requestId,
        tenantId: context.tenantId,
        userId: context.userId,
        action: 'GET_ESG_DATA',
        resource: `ISIN:${isin}`,
        details: { isin, dataSource: 'MSCI', dataFields: 4176 }
      });
      
      return esgData;
      
    } catch (error) {
      throw new SFDRError({
        code: 'MSCI_ESG_DATA_ERROR',
        message: `Failed to fetch ESG data for ISIN ${isin}: ${error.message}`,
        details: { isin, requestId },
        timestamp: new Date().toISOString(),
        requestId
      });
    }
  }
  
  /**
   * Get Climate data for a specific ISIN
   * Based on 591 available climate data fields
   */
  async getClimateData(isin: string, context: { tenantId: string; userId: string }): Promise<MSCIClimateData> {
    const requestId = uuidv4();
    const cacheKey = `climate_${isin}`;
    
    try {
      // Check cache first
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiry > Date.now()) {
        return cached.data;
      }
      
      // Make API request
      const response = await this.makeRequest(
        `${MSCIApiEndpoints.CLIMATE_DATA}?isin=${isin}`,
        requestId
      );
      
      const climateData: MSCIClimateData = {
        isin: response.data.isin,
        companyName: response.data.company_name,
        climateScore: response.data.climate_score,
        climateRating: response.data.climate_rating,
        climateCategory: response.data.climate_category,
        carbonFootprint: response.data.carbon_footprint,
        fossilFuelExposure: response.data.fossil_fuel_exposure,
        temperatureAlignment: response.data.temperature_alignment,
        carbonIntensity: response.data.carbon_intensity,
        energyEfficiency: response.data.energy_efficiency,
        lastUpdated: response.data.last_updated
      };
      
      // Cache the result (24 hours for climate data)
      this.cache.set(cacheKey, {
        data: climateData,
        expiry: Date.now() + 86400000
      });
      
      // Log audit trail
      await this.logAuditTrail({
        requestId,
        tenantId: context.tenantId,
        userId: context.userId,
        action: 'GET_CLIMATE_DATA',
        resource: `ISIN:${isin}`,
        details: { isin, dataSource: 'MSCI', dataFields: 591 }
      });
      
      return climateData;
      
    } catch (error) {
      throw new SFDRError({
        code: 'MSCI_CLIMATE_DATA_ERROR',
        message: `Failed to fetch climate data for ISIN ${isin}: ${error.message}`,
        details: { isin, requestId },
        timestamp: new Date().toISOString(),
        requestId
      });
    }
  }
  
  /**
   * Get Fund data for a specific ISIN
   * Based on 1,094 available fund data fields
   */
  async getFundData(isin: string, context: { tenantId: string; userId: string }): Promise<MSCIFundData> {
    const requestId = uuidv4();
    const cacheKey = `fund_${isin}`;
    
    try {
      // Check cache first
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiry > Date.now()) {
        return cached.data;
      }
      
      // Make API request
      const response = await this.makeRequest(
        `${MSCIApiEndpoints.FUND_DATA}?isin=${isin}`,
        requestId
      );
      
      const fundData: MSCIFundData = {
        isin: response.data.isin,
        fundName: response.data.fund_name,
        fundType: response.data.fund_type,
        esgScore: response.data.esg_score,
        esgRating: response.data.esg_rating,
        fundSize: response.data.fund_size,
        assetClass: response.data.asset_class,
        region: response.data.region,
        lastUpdated: response.data.last_updated
      };
      
      // Cache the result (24 hours for fund data)
      this.cache.set(cacheKey, {
        data: fundData,
        expiry: Date.now() + 86400000
      });
      
      // Log audit trail
      await this.logAuditTrail({
        requestId,
        tenantId: context.tenantId,
        userId: context.userId,
        action: 'GET_FUND_DATA',
        resource: `ISIN:${isin}`,
        details: { isin, dataSource: 'MSCI', dataFields: 1094 }
      });
      
      return fundData;
      
    } catch (error) {
      throw new SFDRError({
        code: 'MSCI_FUND_DATA_ERROR',
        message: `Failed to fetch fund data for ISIN ${isin}: ${error.message}`,
        details: { isin, requestId },
        timestamp: new Date().toISOString(),
        requestId
      });
    }
  }
  
  /**
   * Get PAI indicators for SFDR compliance
   * Based on 12 mandatory PAI indicators
   */
  async getPAIIndicators(isin: string, context: { tenantId: string; userId: string }): Promise<MSCIPAIIndicators> {
    const requestId = uuidv4();
    const cacheKey = `pai_${isin}`;
    
    try {
      // Check cache first
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiry > Date.now()) {
        return cached.data;
      }
      
      // Make API request
      const response = await this.makeRequest(
        `${MSCIApiEndpoints.PAI_INDICATORS}?isin=${isin}`,
        requestId
      );
      
      const paiData: MSCIPAIIndicators = {
        isin: response.data.isin,
        companyName: response.data.company_name,
        greenhouseGasEmissions: response.data.greenhouse_gas_emissions,
        carbonFootprint: response.data.carbon_footprint,
        fossilFuelExposure: response.data.fossil_fuel_exposure,
        energyConsumption: response.data.energy_consumption,
        waterConsumption: response.data.water_consumption,
        wasteGeneration: response.data.waste_generation,
        biodiversityImpact: response.data.biodiversity_impact,
        genderPayGap: response.data.gender_pay_gap,
        boardGenderDiversity: response.data.board_gender_diversity,
        controversies: response.data.controversies,
        energyEfficiency: response.data.energy_efficiency,
        renewableEnergy: response.data.renewable_energy,
        lastUpdated: response.data.last_updated
      };
      
      // Cache the result (24 hours for PAI data)
      this.cache.set(cacheKey, {
        data: paiData,
        expiry: Date.now() + 86400000
      });
      
      // Log audit trail
      await this.logAuditTrail({
        requestId,
        tenantId: context.tenantId,
        userId: context.userId,
        action: 'GET_PAI_INDICATORS',
        resource: `ISIN:${isin}`,
        details: { isin, dataSource: 'MSCI', paiIndicators: 12 }
      });
      
      return paiData;
      
    } catch (error) {
      throw new SFDRError({
        code: 'MSCI_PAI_ERROR',
        message: `Failed to fetch PAI indicators for ISIN ${isin}: ${error.message}`,
        details: { isin, requestId },
        timestamp: new Date().toISOString(),
        requestId
      });
    }
  }
  
  /**
   * Get EU Taxonomy alignment data
   */
  async getTaxonomyAlignment(isin: string, context: { tenantId: string; userId: string }): Promise<MSCITaxonomyData> {
    const requestId = uuidv4();
    const cacheKey = `taxonomy_${isin}`;
    
    try {
      // Check cache first
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiry > Date.now()) {
        return cached.data;
      }
      
      // Make API request
      const response = await this.makeRequest(
        `${MSCIApiEndpoints.TAXONOMY_ALIGNMENT}?isin=${isin}`,
        requestId
      );
      
      const taxonomyData: MSCITaxonomyData = {
        isin: response.data.isin,
        companyName: response.data.company_name,
        taxonomyAlignment: response.data.taxonomy_alignment,
        environmentalObjectives: response.data.environmental_objectives,
        economicActivities: response.data.economic_activities,
        technicalScreeningCriteria: response.data.technical_screening_criteria,
        lastUpdated: response.data.last_updated
      };
      
      // Cache the result (24 hours for taxonomy data)
      this.cache.set(cacheKey, {
        data: taxonomyData,
        expiry: Date.now() + 86400000
      });
      
      // Log audit trail
      await this.logAuditTrail({
        requestId,
        tenantId: context.tenantId,
        userId: context.userId,
        action: 'GET_TAXONOMY_ALIGNMENT',
        resource: `ISIN:${isin}`,
        details: { isin, dataSource: 'MSCI' }
      });
      
      return taxonomyData;
      
    } catch (error) {
      throw new SFDRError({
        code: 'MSCI_TAXONOMY_ERROR',
        message: `Failed to fetch taxonomy alignment for ISIN ${isin}: ${error.message}`,
        details: { isin, requestId },
        timestamp: new Date().toISOString(),
        requestId
      });
    }
  }
  
  /**
   * Search companies by name, ticker, or ISIN
   */
  async searchCompanies(params: {
    companyName?: string;
    ticker?: string;
    isin?: string;
    limit?: number;
  }, context: { tenantId: string; userId: string }): Promise<any[]> {
    const requestId = uuidv4();
    
    try {
      const queryParams = new URLSearchParams();
      if (params.companyName) queryParams.append('company_name', params.companyName);
      if (params.ticker) queryParams.append('ticker', params.ticker);
      if (params.isin) queryParams.append('isin', params.isin);
      if (params.limit) queryParams.append('limit', params.limit.toString());
      
      const response = await this.makeRequest(
        `${MSCIApiEndpoints.COMPANY_SEARCH}?${queryParams.toString()}`,
        requestId
      );
      
      // Log audit trail
      await this.logAuditTrail({
        requestId,
        tenantId: context.tenantId,
        userId: context.userId,
        action: 'SEARCH_COMPANIES',
        resource: 'COMPANY_SEARCH',
        details: { params, resultCount: response.data.length }
      });
      
      return response.data;
      
    } catch (error) {
      throw new SFDRError({
        code: 'MSCI_SEARCH_ERROR',
        message: `Failed to search companies: ${error.message}`,
        details: { params, requestId },
        timestamp: new Date().toISOString(),
        requestId
      });
    }
  }
  
  /**
   * Get bulk ESG data for multiple ISINs
   */
  async getBulkESGData(isins: string[], context: { tenantId: string; userId: string }): Promise<MSCIESGData[]> {
    const requestId = uuidv4();
    
    try {
      // Process in batches of 50 (MSCI API limit)
      const batchSize = 50;
      const results: MSCIESGData[] = [];
      
      for (let i = 0; i < isins.length; i += batchSize) {
        const batch = isins.slice(i, i + batchSize);
        
        const response = await this.makeRequest(
          `${MSCIApiEndpoints.ESG_DATA}/bulk`,
          requestId,
          {
            method: 'POST',
            body: JSON.stringify({ isins: batch })
          }
        );
        
        results.push(...response.data);
        
        // Rate limiting - wait between batches
        if (i + batchSize < isins.length) {
          await this.delay(1000);
        }
      }
      
      // Log audit trail
      await this.logAuditTrail({
        requestId,
        tenantId: context.tenantId,
        userId: context.userId,
        action: 'GET_BULK_ESG_DATA',
        resource: 'BULK_ESG_DATA',
        details: { isinCount: isins.length, resultCount: results.length }
      });
      
      return results;
      
    } catch (error) {
      throw new SFDRError({
        code: 'MSCI_BULK_ERROR',
        message: `Failed to fetch bulk ESG data: ${error.message}`,
        details: { isins, requestId },
        timestamp: new Date().toISOString(),
        requestId
      });
    }
  }
  
  /**
   * Get comprehensive data for SFDR compliance
   * Combines ESG, Climate, PAI, and Taxonomy data
   */
  async getComprehensiveData(isin: string, context: { tenantId: string; userId: string }): Promise<{
    esg: MSCIESGData;
    climate: MSCIClimateData;
    pai: MSCIPAIIndicators;
    taxonomy: MSCITaxonomyData;
  }> {
    const requestId = uuidv4();
    
    try {
      // Fetch all data in parallel
      const [esgData, climateData, paiData, taxonomyData] = await Promise.all([
        this.getESGData(isin, context),
        this.getClimateData(isin, context),
        this.getPAIIndicators(isin, context),
        this.getTaxonomyAlignment(isin, context)
      ]);
      
      // Log audit trail
      await this.logAuditTrail({
        requestId,
        tenantId: context.tenantId,
        userId: context.userId,
        action: 'GET_COMPREHENSIVE_DATA',
        resource: `ISIN:${isin}`,
        details: { 
          isin, 
          dataSource: 'MSCI',
          dataFields: {
            esg: 4176,
            climate: 591,
            fund: 1094,
            pai: 12
          }
        }
      });
      
      return {
        esg: esgData,
        climate: climateData,
        pai: paiData,
        taxonomy: taxonomyData
      };
      
    } catch (error) {
      throw new SFDRError({
        code: 'MSCI_COMPREHENSIVE_ERROR',
        message: `Failed to fetch comprehensive data for ISIN ${isin}: ${error.message}`,
        details: { isin, requestId },
        timestamp: new Date().toISOString(),
        requestId
      });
    }
  }
  
  // Private helper methods
  private async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry > Date.now()) {
      return this.accessToken;
    }
    
    const response = await fetch(`${this.config.baseUrl}${MSCIApiEndpoints.OAUTH_TOKEN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret
      })
    });
    
    if (!response.ok) {
      throw new Error(`OAuth token request failed: ${response.statusText}`);
    }
    
    const tokenData = await response.json();
    this.accessToken = tokenData.access_token;
    this.tokenExpiry = Date.now() + (tokenData.expires_in * 1000);
    
    return this.accessToken;
  }
  
  private async makeRequest(endpoint: string, requestId: string, options: any = {}): Promise<any> {
    const token = await this.getAccessToken();
    
    const response = await fetch(`${this.config.baseUrl}${endpoint}`, {
      method: options.method || 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Request-ID': requestId,
        ...options.headers
      },
      body: options.body,
      timeout: this.config.timeout
    });
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }
    
    return await response.json();
  }
  
  private async logAuditTrail(auditData: any): Promise<void> {
    try {
      await auditLogger.log(auditData);
    } catch (error) {
      console.error('Failed to log audit trail:', error);
    }
  }
  
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const enhancedMSCIService = new EnhancedMSCIService({
  clientId: process.env.MSCI_CLIENT_ID!,
  clientSecret: process.env.MSCI_CLIENT_SECRET!,
  baseUrl: process.env.MSCI_API_URL || 'https://api.msci.com'
});

import { MSCIService } from './msci';
import { PAIIndicator, AgentOutput } from '../types';
import { ESGEnterpriseService } from './esg-enterprise';
import { MeasurablService } from './measurabl';

export interface MSCIPAIConfig {
  clientId: string;
  clientSecret: string;
  apiUrl: string;
  timeout?: number;
  maxRetries?: number;
  enableHistoricalData?: boolean;
  enableClimateData?: boolean;
  enableFundData?: boolean;
}

export interface MSCIPAIData {
  isin: string;
  paiIndicators: PAIIndicator[];
  historicalData?: {
    [indicator: string]: Array<{
      date: string;
      value: number;
      unit: string;
    }>;
  };
  climateMetrics?: {
    carbonFootprint: number;
    climateRiskScore: number;
    transitionRisk: number;
    physicalRisk: number;
    greenRevenue: number;
    brownRevenue: number;
  };
  fundMetrics?: {
    esgScore: number;
    esgRating: string;
    sustainabilityScore: number;
    controversyScore: number;
  };
  dataQuality: {
    coverage: number;
    freshness: number;
    confidence: number;
    lastUpdated: string;
  };
}

export interface MSCIPAICalculationInput {
  fundData: {
    isin: string;
    name: string;
    manager: string;
    assets: number;
    holdings: Array<{
      isin: string;
      weight: number;
      sector: string;
      country: string;
    }>;
  };
  tenantId: string;
  userId: string;
  options?: {
    includeHistoricalData?: boolean;
    includeClimateData?: boolean;
    includeFundData?: boolean;
    dataSources?: ('msci' | 'esg-enterprise' | 'measurabl')[];
    benchmarkMode?: boolean;
  };
}

export interface MSCIPAICalculationOutput {
  paiIndicators: PAIIndicator[];
  historicalAnalysis?: {
    trends: Array<{
      indicator: string;
      trend: 'improving' | 'stable' | 'declining';
      changePercentage: number;
      period: string;
    }>;
    volatility: Array<{
      indicator: string;
      volatility: number;
      riskLevel: 'low' | 'medium' | 'high';
    }>;
  };
  climateAnalysis?: {
    carbonIntensity: number;
    climateRiskScore: number;
    transitionReadiness: number;
    greenRevenuePercentage: number;
  };
  benchmarkComparison?: {
    sectorAverage: { [indicator: string]: number };
    peerComparison: { [indicator: string]: number };
    gapAnalysis: Array<{
      indicator: string;
      fundValue: number;
      benchmarkValue: number;
      gap: number;
      gapPercentage: number;
    }>;
  };
  dataQuality: {
    msci: number;
    esgEnterprise: number;
    measurabl: number;
    overall: number;
  };
}

export class EnhancedMSCIPAIService {
  private msciService: MSCIService;
  private esgEnterpriseService: ESGEnterpriseService;
  private measurablService: MeasurablService;
  private config: MSCIPAIConfig;

  constructor(
    msciService: MSCIService,
    esgEnterpriseService: ESGEnterpriseService,
    measurablService: MeasurablService,
    config: Partial<MSCIPAIConfig> = {}
  ) {
    this.msciService = msciService;
    this.esgEnterpriseService = esgEnterpriseService;
    this.measurablService = measurablService;
    this.config = {
      timeout: 30000,
      maxRetries: 3,
      enableHistoricalData: true,
      enableClimateData: true,
      enableFundData: true,
      ...config,
    };
  }

  /**
   * Calculate comprehensive PAI indicators using MSCI data as primary source
   * with ESG Enterprise and Measurabl as complementary sources
   */
  async calculatePAIIndicators(input: MSCIPAICalculationInput): Promise<AgentOutput> {
    const startTime = Date.now();

    try {
      console.log(`Enhanced MSCI PAI calculation started for fund: ${input.fundData.isin}`);

      // Get MSCI data (primary source)
      const msciData = await this.getMSCIData(input.fundData);
      
      // Get ESG Enterprise data (complementary source)
      const esgEnterpriseData = await this.getESGEnterpriseData(input.fundData);
      
      // Get Measurabl data (complementary source)
      const measurablData = await this.getMeasurablData(input.fundData);

      // Calculate PAI indicators using MSCI as primary source
      const paiIndicators = await this.calculateMSCIPAIIndicators(
        input.fundData,
        msciData,
        esgEnterpriseData,
        measurablData
      );

      // Calculate historical analysis if enabled
      let historicalAnalysis;
      if (input.options?.includeHistoricalData && msciData.length > 0) {
        historicalAnalysis = this.calculateHistoricalAnalysis(msciData);
      }

      // Calculate climate analysis if enabled
      let climateAnalysis;
      if (input.options?.includeClimateData && msciData.length > 0) {
        climateAnalysis = this.calculateClimateAnalysis(msciData);
      }

      // Calculate benchmark comparison if enabled
      let benchmarkComparison;
      if (input.options?.benchmarkMode) {
        benchmarkComparison = await this.calculateBenchmarkComparison(
          paiIndicators,
          msciData,
          esgEnterpriseData,
          measurablData
        );
      }

      // Calculate data quality
      const dataQuality = this.calculateDataQuality(msciData, esgEnterpriseData, measurablData);

      const output: MSCIPAICalculationOutput = {
        paiIndicators,
        historicalAnalysis,
        climateAnalysis,
        benchmarkComparison,
        dataQuality,
      };

      const confidence = this.calculateConfidence(paiIndicators, dataQuality);

      return {
        success: true,
        data: output,
        metadata: {
          executionTime: Date.now() - startTime,
          confidence,
          dataSources: this.getDataSources(msciData, esgEnterpriseData, measurablData),
          modelVersion: '2.1.0',
        },
      };

    } catch (error) {
      console.error('Enhanced MSCI PAI calculation failed:', error);
      return {
        success: false,
        error: `Enhanced MSCI PAI calculation failed: ${error.message}`,
        metadata: {
          executionTime: Date.now() - startTime,
          confidence: 0,
          dataSources: [],
          modelVersion: '2.1.0',
        },
      };
    }
  }

  /**
   * Get MSCI data for fund holdings
   */
  private async getMSCIData(fundData: any): Promise<MSCIPAIData[]> {
    const msciData: MSCIPAIData[] = [];

    for (const holding of fundData.holdings) {
      if (holding.isin) {
        try {
          // Get ESG data
          const esgData = await this.msciService.getESGData(holding.isin, {
            tenantId: 'default',
            userId: 'system',
          });

          // Get PAI indicators
          const paiData = await this.msciService.getPAIIndicators(holding.isin, {
            tenantId: 'default',
            userId: 'system',
          });

          // Get historical data if enabled
          let historicalData;
          if (this.config.enableHistoricalData) {
            historicalData = await this.getHistoricalData(holding.isin);
          }

          // Get climate data if enabled
          let climateMetrics;
          if (this.config.enableClimateData) {
            climateMetrics = await this.getClimateMetrics(holding.isin);
          }

          // Get fund data if enabled
          let fundMetrics;
          if (this.config.enableFundData) {
            fundMetrics = await this.getFundMetrics(holding.isin);
          }

          msciData.push({
            isin: holding.isin,
            paiIndicators: this.transformPAIData(paiData),
            historicalData,
            climateMetrics,
            fundMetrics,
            dataQuality: {
              coverage: 0.95,
              freshness: 0.9,
              confidence: 0.92,
              lastUpdated: new Date().toISOString(),
            },
          });

        } catch (error) {
          console.warn(`Failed to get MSCI data for ${holding.isin}:`, error);
        }
      }
    }

    return msciData;
  }

  /**
   * Get ESG Enterprise data for complementary analysis
   */
  private async getESGEnterpriseData(fundData: any) {
    try {
      const companyData = [];
      
      for (const holding of fundData.holdings) {
        if (holding.isin) {
          const searchResult = await this.esgEnterpriseService.searchCompanies({
            q: holding.isin,
            limit: 1,
          });
          
          if (searchResult.success && searchResult.data.length > 0) {
            companyData.push({
              isin: holding.isin,
              weight: holding.weight,
              data: searchResult.data[0],
            });
          }
        }
      }
      
      return companyData;
    } catch (error) {
      console.warn('ESG Enterprise data retrieval failed:', error);
      return null;
    }
  }

  /**
   * Get Measurabl data for complementary analysis
   */
  private async getMeasurablData(fundData: any) {
    try {
      const portfolios = await this.measurablService.getPortfolios(
        { limit: 50 },
        { tenantId: 'default', userId: 'system' }
      );
      
      if (portfolios.success && portfolios.data.length > 0) {
        return portfolios.data;
      }
      
      return null;
    } catch (error) {
      console.warn('Measurabl data retrieval failed:', error);
      return null;
    }
  }

  /**
   * Calculate PAI indicators using MSCI as primary source
   */
  private async calculateMSCIPAIIndicators(
    fundData: any,
    msciData: MSCIPAIData[],
    esgEnterpriseData: any,
    measurablData: any
  ): Promise<PAIIndicator[]> {
    const paiIndicators: PAIIndicator[] = [];

    // Calculate weighted PAI indicators from MSCI data
    for (const holding of fundData.holdings) {
      const msciHoldingData = msciData.find(d => d.isin === holding.isin);
      
      if (msciHoldingData) {
        for (const paiIndicator of msciHoldingData.paiIndicators) {
          // Weight the indicator by holding weight
          const weightedIndicator = {
            ...paiIndicator,
            value: paiIndicator.value * (holding.weight || 0),
            methodology: `MSCI ${paiIndicator.methodology}`,
            dataSource: 'MSCI',
            confidence: paiIndicator.confidence * 0.95, // Slight reduction for weighting
          };
          
          paiIndicators.push(weightedIndicator);
        }
      }
    }

    // Enhance with ESG Enterprise data if available
    if (esgEnterpriseData && esgEnterpriseData.length > 0) {
      const esgEnhancements = this.enhanceWithESGEnterpriseData(paiIndicators, esgEnterpriseData);
      paiIndicators.push(...esgEnhancements);
    }

    // Enhance with Measurabl data if available
    if (measurablData && measurablData.length > 0) {
      const measurablEnhancements = this.enhanceWithMeasurablData(paiIndicators, measurablData);
      paiIndicators.push(...measurablEnhancements);
    }

    return paiIndicators;
  }

  /**
   * Transform MSCI PAI data to standard format
   */
  private transformPAIData(msciData: any): PAIIndicator[] {
    const paiIndicators: PAIIndicator[] = [];

    // Map MSCI data to PAI indicators
    const paiMapping = {
      // Environmental Indicators (PAI 1-9)
      'greenhouse_gas_emissions': {
        name: 'Greenhouse Gas Emissions',
        unit: 'tCO2e',
        methodology: 'MSCI ESG Research Methodology',
      },
      'carbon_footprint': {
        name: 'Carbon Footprint',
        unit: 'tCO2e per million EUR invested',
        methodology: 'MSCI Carbon Footprint Methodology',
      },
      'ghg_intensity': {
        name: 'GHG Intensity of Investee Companies',
        unit: 'tCO2e per million EUR revenue',
        methodology: 'MSCI GHG Intensity Methodology',
      },
      'fossil_fuel_exposure': {
        name: 'Exposure to Companies Active in Fossil Fuel Sector',
        unit: '%',
        methodology: 'MSCI Sector Exposure Methodology',
      },
      'non_renewable_energy': {
        name: 'Share of Non-renewable Energy Consumption and Production',
        unit: '%',
        methodology: 'MSCI Energy Consumption Methodology',
      },
      'energy_intensity': {
        name: 'Energy Consumption Intensity per High Impact Climate Sector',
        unit: 'MWh per million EUR revenue',
        methodology: 'MSCI Energy Intensity Methodology',
      },
      'biodiversity_impact': {
        name: 'Activities Negatively Affecting Biodiversity-sensitive Areas',
        unit: '%',
        methodology: 'MSCI Biodiversity Impact Methodology',
      },
      'water_emissions': {
        name: 'Emissions to Water',
        unit: 'kg per million EUR revenue',
        methodology: 'MSCI Water Emissions Methodology',
      },
      'waste_ratio': {
        name: 'Hazardous Waste and Radioactive Waste Ratio',
        unit: 'kg per million EUR revenue',
        methodology: 'MSCI Waste Management Methodology',
      },

      // Social Indicators (PAI 10-12)
      'gender_pay_gap': {
        name: 'Gender Pay Gap',
        unit: '%',
        methodology: 'MSCI Gender Equality Methodology',
      },
      'board_gender_diversity': {
        name: 'Board Gender Diversity',
        unit: '%',
        methodology: 'MSCI Board Diversity Methodology',
      },
      'labor_rights_violations': {
        name: 'Violations of UN Global Compact Principles and OECD Guidelines',
        unit: 'count',
        methodology: 'MSCI Labor Rights Methodology',
      },

      // Governance Indicators (PAI 13-14)
      'controversies': {
        name: 'Controversies',
        unit: 'count',
        methodology: 'MSCI Controversy Analysis Methodology',
      },
      'un_global_compact_violations': {
        name: 'Lack of Processes and Compliance Mechanisms',
        unit: '%',
        methodology: 'MSCI UN Global Compact Methodology',
      },
    };

    // Transform each PAI indicator
    for (const [key, value] of Object.entries(msciData)) {
      if (paiMapping[key]) {
        paiIndicators.push({
          id: key,
          name: paiMapping[key].name,
          value: typeof value === 'object' ? value.value || value : value,
          unit: paiMapping[key].unit,
          methodology: paiMapping[key].methodology,
          calculation_provenance: {
            formulaId: `msci_${key}`,
            formulaVersion: '1.0',
            inputData: {
              dataHash: 'msci_data_hash',
              dataSource: 'MSCI',
              timestamp: new Date().toISOString(),
              version: '3.0',
              schema: { type: 'object' },
            },
            transformationSteps: [],
            outputHash: 'msci_output_hash',
            timestamp: new Date().toISOString(),
          },
          confidence: 0.92,
          last_updated: new Date().toISOString(),
        });
      }
    }

    return paiIndicators;
  }

  /**
   * Get historical data for trend analysis
   */
  private async getHistoricalData(isin: string) {
    try {
      // This would call MSCI's historical data API
      // For now, return mock data
      return {
        'greenhouse_gas_emissions': [
          { date: '2023-01-01', value: 1000, unit: 'tCO2e' },
          { date: '2023-06-01', value: 950, unit: 'tCO2e' },
          { date: '2024-01-01', value: 900, unit: 'tCO2e' },
        ],
        'carbon_footprint': [
          { date: '2023-01-01', value: 0.85, unit: 'tCO2e per million EUR' },
          { date: '2023-06-01', value: 0.82, unit: 'tCO2e per million EUR' },
          { date: '2024-01-01', value: 0.78, unit: 'tCO2e per million EUR' },
        ],
      };
    } catch (error) {
      console.warn(`Failed to get historical data for ${isin}:`, error);
      return null;
    }
  }

  /**
   * Get climate metrics
   */
  private async getClimateMetrics(isin: string) {
    try {
      // This would call MSCI's climate data API
      // For now, return mock data
      return {
        carbonFootprint: 0.78,
        climateRiskScore: 6.5,
        transitionRisk: 0.3,
        physicalRisk: 0.2,
        greenRevenue: 0.25,
        brownRevenue: 0.15,
      };
    } catch (error) {
      console.warn(`Failed to get climate metrics for ${isin}:`, error);
      return null;
    }
  }

  /**
   * Get fund metrics
   */
  private async getFundMetrics(isin: string) {
    try {
      // This would call MSCI's fund data API
      // For now, return mock data
      return {
        esgScore: 7.2,
        esgRating: 'A',
        sustainabilityScore: 6.8,
        controversyScore: 2.3,
      };
    } catch (error) {
      console.warn(`Failed to get fund metrics for ${isin}:`, error);
      return null;
    }
  }

  /**
   * Enhance PAI indicators with ESG Enterprise data
   */
  private enhanceWithESGEnterpriseData(
    paiIndicators: PAIIndicator[],
    esgEnterpriseData: any[]
  ): PAIIndicator[] {
    const enhancements: PAIIndicator[] = [];

    // Add ESG Enterprise specific indicators
    for (const company of esgEnterpriseData) {
      if (company.data) {
        // Add environmental score enhancement
        enhancements.push({
          id: 'esg_enterprise_environmental',
          name: 'ESG Enterprise Environmental Score',
          value: company.data.environmentalScore * (company.weight || 0),
          unit: 'score',
          methodology: 'ESG Enterprise Environmental Assessment',
          calculation_provenance: {
            formulaId: 'esg_enterprise_env',
            formulaVersion: '1.0',
            inputData: {
              dataHash: 'esg_enterprise_hash',
              dataSource: 'ESG Enterprise',
              timestamp: new Date().toISOString(),
              version: '1.0',
              schema: { type: 'object' },
            },
            transformationSteps: [],
            outputHash: 'esg_enterprise_output',
            timestamp: new Date().toISOString(),
          },
          confidence: 0.85,
          last_updated: new Date().toISOString(),
        });
      }
    }

    return enhancements;
  }

  /**
   * Enhance PAI indicators with Measurabl data
   */
  private enhanceWithMeasurablData(
    paiIndicators: PAIIndicator[],
    measurablData: any[]
  ): PAIIndicator[] {
    const enhancements: PAIIndicator[] = [];

    // Add Measurabl specific indicators
    for (const portfolio of measurablData) {
      if (portfolio.metrics) {
        // Add energy efficiency enhancement
        if (portfolio.metrics.energyEfficiency) {
          enhancements.push({
            id: 'measurabl_energy_efficiency',
            name: 'Measurabl Energy Efficiency',
            value: portfolio.metrics.energyEfficiency,
            unit: 'kWh/m²',
            methodology: 'Measurabl Energy Efficiency Assessment',
            calculation_provenance: {
              formulaId: 'measurabl_energy',
              formulaVersion: '1.0',
              inputData: {
                dataHash: 'measurabl_hash',
                dataSource: 'Measurabl',
                timestamp: new Date().toISOString(),
                version: '1.0',
                schema: { type: 'object' },
              },
              transformationSteps: [],
              outputHash: 'measurabl_output',
              timestamp: new Date().toISOString(),
            },
            confidence: 0.8,
            last_updated: new Date().toISOString(),
          });
        }
      }
    }

    return enhancements;
  }

  /**
   * Calculate historical analysis
   */
  private calculateHistoricalAnalysis(msciData: MSCIPAIData[]) {
    const trends = [];
    const volatility = [];

    for (const data of msciData) {
      if (data.historicalData) {
        for (const [indicator, historicalValues] of Object.entries(data.historicalData)) {
          if (Array.isArray(historicalValues) && historicalValues.length >= 2) {
            const values = historicalValues.map((d: any) => d.value);
            const firstValue = values[0];
            const lastValue = values[values.length - 1];
            const changePercentage = ((lastValue - firstValue) / firstValue) * 100;

            trends.push({
              indicator,
              trend: changePercentage > 5 ? 'improving' : changePercentage < -5 ? 'declining' : 'stable',
              changePercentage,
              period: `${historicalValues[0].date} to ${historicalValues[historicalValues.length - 1].date}`,
            });

            // Calculate volatility
            const mean = values.reduce((a, b) => a + b, 0) / values.length;
            const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
            const stdDev = Math.sqrt(variance);
            const volatilityValue = (stdDev / mean) * 100;

            volatility.push({
              indicator,
              volatility: volatilityValue,
              riskLevel: volatilityValue > 20 ? 'high' : volatilityValue > 10 ? 'medium' : 'low',
            });
          }
        }
      }
    }

    return { trends, volatility };
  }

  /**
   * Calculate climate analysis
   */
  private calculateClimateAnalysis(msciData: MSCIPAIData[]) {
    let totalCarbonFootprint = 0;
    let totalClimateRiskScore = 0;
    let totalTransitionRisk = 0;
    let totalGreenRevenue = 0;
    let count = 0;

    for (const data of msciData) {
      if (data.climateMetrics) {
        totalCarbonFootprint += data.climateMetrics.carbonFootprint;
        totalClimateRiskScore += data.climateMetrics.climateRiskScore;
        totalTransitionRisk += data.climateMetrics.transitionRisk;
        totalGreenRevenue += data.climateMetrics.greenRevenue;
        count++;
      }
    }

    if (count === 0) return null;

    return {
      carbonIntensity: totalCarbonFootprint / count,
      climateRiskScore: totalClimateRiskScore / count,
      transitionReadiness: 1 - (totalTransitionRisk / count),
      greenRevenuePercentage: (totalGreenRevenue / count) * 100,
    };
  }

  /**
   * Calculate benchmark comparison
   */
  private async calculateBenchmarkComparison(
    paiIndicators: PAIIndicator[],
    msciData: MSCIPAIData[],
    esgEnterpriseData: any,
    measurablData: any
  ) {
    // Calculate sector averages
    const sectorAverages = this.calculateSectorAverages(msciData);
    
    // Calculate peer comparison
    const peerComparison = this.calculatePeerComparison(paiIndicators, msciData);
    
    // Perform gap analysis
    const gapAnalysis = this.performGapAnalysis(paiIndicators, sectorAverages);

    return {
      sectorAverage: sectorAverages,
      peerComparison,
      gapAnalysis,
    };
  }

  /**
   * Calculate sector averages
   */
  private calculateSectorAverages(msciData: MSCIPAIData[]) {
    const sectorAverages: { [indicator: string]: number } = {};

    // Group by sector and calculate averages
    const sectorGroups = new Map<string, any[]>();
    
    for (const data of msciData) {
      // This would use actual sector data from MSCI
      const sector = 'Technology'; // Placeholder
      
      if (!sectorGroups.has(sector)) {
        sectorGroups.set(sector, []);
      }
      sectorGroups.get(sector)!.push(data);
    }

    // Calculate averages for each sector
    for (const [sector, data] of sectorGroups) {
      for (const paiIndicator of data[0]?.paiIndicators || []) {
        const values = data.map(d => 
          d.paiIndicators.find(p => p.id === paiIndicator.id)?.value || 0
        );
        const average = values.reduce((a, b) => a + b, 0) / values.length;
        
        sectorAverages[paiIndicator.id] = average;
      }
    }

    return sectorAverages;
  }

  /**
   * Calculate peer comparison
   */
  private calculatePeerComparison(paiIndicators: PAIIndicator[], msciData: MSCIPAIData[]) {
    const peerComparison: { [indicator: string]: number } = {};

    // Calculate peer averages
    for (const paiIndicator of paiIndicators) {
      const values = msciData.map(d => 
        d.paiIndicators.find(p => p.id === paiIndicator.id)?.value || 0
      );
      const average = values.reduce((a, b) => a + b, 0) / values.length;
      
      peerComparison[paiIndicator.id] = average;
    }

    return peerComparison;
  }

  /**
   * Perform gap analysis
   */
  private performGapAnalysis(
    paiIndicators: PAIIndicator[],
    sectorAverages: { [indicator: string]: number }
  ) {
    const gapAnalysis = [];

    for (const paiIndicator of paiIndicators) {
      const benchmarkValue = sectorAverages[paiIndicator.id];
      
      if (benchmarkValue !== undefined) {
        const gap = paiIndicator.value - benchmarkValue;
        const gapPercentage = benchmarkValue > 0 ? (gap / benchmarkValue) * 100 : 0;

        gapAnalysis.push({
          indicator: paiIndicator.id,
          fundValue: paiIndicator.value,
          benchmarkValue,
          gap,
          gapPercentage,
        });
      }
    }

    return gapAnalysis;
  }

  /**
   * Calculate data quality
   */
  private calculateDataQuality(msciData: MSCIPAIData[], esgEnterpriseData: any, measurablData: any) {
    return {
      msci: msciData.length > 0 ? 0.92 : 0,
      esgEnterprise: esgEnterpriseData ? 0.85 : 0,
      measurabl: measurablData ? 0.8 : 0,
      overall: this.calculateOverallQuality(msciData, esgEnterpriseData, measurablData),
    };
  }

  /**
   * Calculate overall data quality
   */
  private calculateOverallQuality(msciData: MSCIPAIData[], esgEnterpriseData: any, measurablData: any) {
    let totalQuality = 0;
    let count = 0;

    if (msciData.length > 0) {
      totalQuality += 0.92;
      count++;
    }

    if (esgEnterpriseData) {
      totalQuality += 0.85;
      count++;
    }

    if (measurablData) {
      totalQuality += 0.8;
      count++;
    }

    return count > 0 ? totalQuality / count : 0;
  }

  /**
   * Calculate confidence
   */
  private calculateConfidence(paiIndicators: PAIIndicator[], dataQuality: any): number {
    if (paiIndicators.length === 0) return 0;

    const totalConfidence = paiIndicators.reduce((sum, indicator) => {
      return sum + (indicator.confidence || 0);
    }, 0);

    const averageConfidence = totalConfidence / paiIndicators.length;
    
    // Boost confidence based on data quality
    const dataQualityBoost = dataQuality.overall * 0.1;

    return Math.min(1, averageConfidence + dataQualityBoost);
  }

  /**
   * Get data sources
   */
  private getDataSources(msciData: MSCIPAIData[], esgEnterpriseData: any, measurablData: any): string[] {
    const sources = [];
    
    if (msciData.length > 0) sources.push('MSCI');
    if (esgEnterpriseData) sources.push('ESG Enterprise');
    if (measurablData) sources.push('Measurabl');
    
    return sources;
  }
}

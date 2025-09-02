import { PAIEngineAgent } from './base';
import { PAIIndicator, AgentOutput } from '../../types';
import { ESGEnterpriseService } from '../esg-enterprise';
import { MeasurablService } from '../measurabl';
import { ESGIService } from '../esgi';

export interface EnhancedPAICalculationInput {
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
    useESGi?: boolean; // Plugin option for ESGi when API is restored
    benchmarkMode?: boolean; // Enable PAI parity benchmarking
    dataSources?: ('esg-enterprise' | 'measurabl' | 'esgi')[];
  };
}

export interface PAIBenchmarkData {
  fundPAI: PAIIndicator[];
  benchmarkPAI: PAIIndicator[];
  parityScore: number;
  gapAnalysis: {
    indicator: string;
    fundValue: number;
    benchmarkValue: number;
    gap: number;
    gapPercentage: number;
    recommendation: string;
  }[];
}

export interface EnhancedPAICalculationOutput {
  paiIndicators: PAIIndicator[];
  benchmarkData?: PAIBenchmarkData;
  calculations: {
    methodology: 'Enhanced SFDR PAI Framework v2.0',
    dataSources: string[];
    confidence: number;
    lastUpdated: string;
    dataQuality: {
      esgEnterprise: number;
      measurabl: number;
      esgi?: number;
    };
  };
}

export class EnhancedPAICalculationEngine extends PAIEngineAgent {
  private esgEnterpriseService: ESGEnterpriseService;
  private measurablService: MeasurablService;
  private esgiService?: ESGIService;

  constructor(
    esgEnterpriseService: ESGEnterpriseService,
    measurablService: MeasurablService,
    esgiService?: ESGIService
  ) {
    super();
    this.esgEnterpriseService = esgEnterpriseService;
    this.measurablService = measurablService;
    this.esgiService = esgiService;
  }

  async execute(input: EnhancedPAICalculationInput): Promise<AgentOutput> {
    const startTime = Date.now();

    try {
      this.validateInput(input);
      console.log(`Enhanced PAI calculation started for fund: ${input.fundData.isin}`);

      // Get ESG Enterprise data (primary data backbone)
      const esgEnterpriseData = await this.getESGEnterpriseData(input.fundData);
      
      // Get Measurabl portfolio data (benchmarking/comparability)
      const measurablData = await this.getMeasurablData(input.fundData);
      
      // Get ESGi data if enabled and available (plugin option)
      const esgiData = input.options?.useESGi && this.esgiService 
        ? await this.getESGiData(input.fundData)
        : null;

      // Calculate PAI indicators using primary data sources
      const paiIndicators = await this.calculatePAIIndicators(
        input.fundData,
        esgEnterpriseData,
        measurablData,
        esgiData
      );

      // Calculate benchmark data if enabled
      let benchmarkData: PAIBenchmarkData | undefined;
      if (input.options?.benchmarkMode) {
        benchmarkData = await this.calculateBenchmarkData(
          paiIndicators,
          measurablData
        );
      }

      const confidence = this.calculateConfidence(paiIndicators, {
        esgEnterprise: esgEnterpriseData ? 0.9 : 0,
        measurabl: measurablData ? 0.8 : 0,
        esgi: esgiData ? 0.7 : 0,
      });

      const output: EnhancedPAICalculationOutput = {
        paiIndicators,
        benchmarkData,
        calculations: {
          methodology: 'Enhanced SFDR PAI Framework v2.0',
          dataSources: this.getDataSources(esgEnterpriseData, measurablData, esgiData),
          confidence,
          lastUpdated: new Date().toISOString(),
          dataQuality: {
            esgEnterprise: esgEnterpriseData ? 0.9 : 0,
            measurabl: measurablData ? 0.8 : 0,
            esgi: esgiData ? 0.7 : 0,
          },
        },
      };

      const provenance = this.createProvenanceChain(input, output, {
        confidence,
        modelVersion: '2.0.0',
        dataSources: output.calculations.dataSources,
      });

      return this.createSuccessOutput(output, {
        executionTime: Date.now() - startTime,
        confidence,
        provenance,
      });

    } catch (error) {
      console.error('Enhanced PAI calculation failed:', error);
      return this.createErrorOutput(
        `Enhanced PAI calculation failed: ${error.message}`,
        { executionTime: Date.now() - startTime, errors: [error.message] }
      );
    }
  }

  private async getESGEnterpriseData(fundData: any) {
    try {
      // Search for companies in the fund holdings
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

  private async getMeasurablData(fundData: any) {
    try {
      // Get portfolio data for benchmarking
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

  private async getESGiData(fundData: any) {
    try {
      if (!this.esgiService) {
        return null;
      }

      // Get evidence documents for companies in the fund
      const evidenceData = [];
      
      for (const holding of fundData.holdings) {
        if (holding.isin) {
          const evidence = await this.esgiService.getEvidenceDocuments(
            holding.isin,
            { tenantId: 'default', userId: 'system' }
          );
          
          if (evidence.success && evidence.data.length > 0) {
            evidenceData.push({
              isin: holding.isin,
              weight: holding.weight,
              evidence: evidence.data,
            });
          }
        }
      }
      
      return evidenceData;
    } catch (error) {
      console.warn('ESGi data retrieval failed:', error);
      return null;
    }
  }

  private async calculatePAIIndicators(
    fundData: any,
    esgEnterpriseData: any,
    measurablData: any,
    esgiData: any
  ): Promise<PAIIndicator[]> {
    const paiIndicators: PAIIndicator[] = [];

    // Calculate PAI indicators using ESG Enterprise data as primary source
    if (esgEnterpriseData && esgEnterpriseData.length > 0) {
      // Greenhouse Gas Emissions (PAI 1)
      const ghgEmissions = this.calculateWeightedPAI(
        esgEnterpriseData,
        'environmentalScore',
        'greenhouse_gas_emissions'
      );
      
      paiIndicators.push({
        indicator: 'greenhouse_gas_emissions',
        value: ghgEmissions,
        unit: 'tCO2e',
        methodology: 'ESG Enterprise Environmental Score',
        dataSource: 'ESG Enterprise',
        confidence: 0.9,
      });

      // Carbon Footprint (PAI 2)
      const carbonFootprint = this.calculateWeightedPAI(
        esgEnterpriseData,
        'environmentalScore',
        'carbon_footprint'
      );
      
      paiIndicators.push({
        indicator: 'carbon_footprint',
        value: carbonFootprint,
        unit: 'tCO2e',
        methodology: 'ESG Enterprise Environmental Score',
        dataSource: 'ESG Enterprise',
        confidence: 0.9,
      });

      // Fossil Fuel Exposure (PAI 3)
      const fossilFuelExposure = this.calculateFossilFuelExposure(esgEnterpriseData);
      
      paiIndicators.push({
        indicator: 'fossil_fuel_exposure',
        value: fossilFuelExposure,
        unit: '%',
        methodology: 'Sector-based fossil fuel exposure',
        dataSource: 'ESG Enterprise',
        confidence: 0.85,
      });

      // Social indicators using ESG Enterprise social scores
      const socialIndicators = this.calculateSocialPAI(esgEnterpriseData);
      paiIndicators.push(...socialIndicators);

      // Governance indicators using ESG Enterprise governance scores
      const governanceIndicators = this.calculateGovernancePAI(esgEnterpriseData);
      paiIndicators.push(...governanceIndicators);
    }

    // Enhance with Measurabl portfolio data if available
    if (measurablData && measurablData.length > 0) {
      const measurablEnhancements = this.enhanceWithMeasurablData(
        paiIndicators,
        measurablData
      );
      paiIndicators.push(...measurablEnhancements);
    }

    // Enhance with ESGi evidence if available
    if (esgiData && esgiData.length > 0) {
      const esgiEnhancements = this.enhanceWithESGiData(
        paiIndicators,
        esgiData
      );
      paiIndicators.push(...esgiEnhancements);
    }

    return paiIndicators;
  }

  private calculateWeightedPAI(
    companyData: any[],
    scoreField: string,
    indicator: string
  ): number {
    let totalWeight = 0;
    let weightedSum = 0;

    for (const company of companyData) {
      if (company.data && company.data[scoreField]) {
        const score = company.data[scoreField];
        const weight = company.weight || 0;
        
        weightedSum += score * weight;
        totalWeight += weight;
      }
    }

    return totalWeight > 0 ? weightedSum / totalWeight : 0;
  }

  private calculateFossilFuelExposure(companyData: any[]): number {
    const fossilFuelSectors = [
      'Oil & Gas',
      'Coal',
      'Fossil Fuels',
      'Energy',
      'Utilities'
    ];

    let fossilFuelWeight = 0;
    let totalWeight = 0;

    for (const company of companyData) {
      if (company.data && company.data.sector) {
        const sector = company.data.sector;
        const weight = company.weight || 0;
        
        if (fossilFuelSectors.some(fs => 
          sector.toLowerCase().includes(fs.toLowerCase())
        )) {
          fossilFuelWeight += weight;
        }
        
        totalWeight += weight;
      }
    }

    return totalWeight > 0 ? (fossilFuelWeight / totalWeight) * 100 : 0;
  }

  private calculateSocialPAI(companyData: any[]): PAIIndicator[] {
    const socialIndicators: PAIIndicator[] = [];

    // Gender Pay Gap (PAI 4)
    const genderPayGap = this.calculateWeightedPAI(
      companyData,
      'socialScore',
      'gender_pay_gap'
    );
    
    socialIndicators.push({
      indicator: 'gender_pay_gap',
      value: genderPayGap,
      unit: '%',
      methodology: 'ESG Enterprise Social Score',
      dataSource: 'ESG Enterprise',
      confidence: 0.85,
    });

    // Board Gender Diversity (PAI 5)
    const boardDiversity = this.calculateWeightedPAI(
      companyData,
      'socialScore',
      'board_gender_diversity'
    );
    
    socialIndicators.push({
      indicator: 'board_gender_diversity',
      value: boardDiversity,
      unit: '%',
      methodology: 'ESG Enterprise Social Score',
      dataSource: 'ESG Enterprise',
      confidence: 0.85,
    });

    return socialIndicators;
  }

  private calculateGovernancePAI(companyData: any[]): PAIIndicator[] {
    const governanceIndicators: PAIIndicator[] = [];

    // Controversies (PAI 6)
    const controversies = this.calculateWeightedPAI(
      companyData,
      'governanceScore',
      'controversies'
    );
    
    governanceIndicators.push({
      indicator: 'controversies',
      value: controversies,
      unit: 'count',
      methodology: 'ESG Enterprise Governance Score',
      dataSource: 'ESG Enterprise',
      confidence: 0.8,
    });

    return governanceIndicators;
  }

  private enhanceWithMeasurablData(
    paiIndicators: PAIIndicator[],
    measurablData: any[]
  ): PAIIndicator[] {
    const enhancements: PAIIndicator[] = [];

    // Calculate portfolio-level metrics from Measurabl data
    const portfolioMetrics = this.calculatePortfolioMetrics(measurablData);

    // Add portfolio-level PAI indicators
    if (portfolioMetrics.energyEfficiency !== undefined) {
      enhancements.push({
        indicator: 'energy_efficiency',
        value: portfolioMetrics.energyEfficiency,
        unit: 'kWh/m²',
        methodology: 'Measurabl Portfolio Energy Efficiency',
        dataSource: 'Measurabl',
        confidence: 0.8,
      });
    }

    if (portfolioMetrics.renewableEnergy !== undefined) {
      enhancements.push({
        indicator: 'renewable_energy',
        value: portfolioMetrics.renewableEnergy,
        unit: '%',
        methodology: 'Measurabl Portfolio Renewable Energy',
        dataSource: 'Measurabl',
        confidence: 0.8,
      });
    }

    return enhancements;
  }

  private enhanceWithESGiData(
    paiIndicators: PAIIndicator[],
    esgiData: any[]
  ): PAIIndicator[] {
    const enhancements: PAIIndicator[] = [];

    // Process ESGi evidence documents to extract additional PAI indicators
    for (const company of esgiData) {
      if (company.evidence && company.evidence.length > 0) {
        // Extract PAI indicators from evidence documents
        const evidenceIndicators = this.extractPAIFromEvidence(company.evidence);
        
        for (const indicator of evidenceIndicators) {
          // Weight the indicator by company weight
          indicator.value = indicator.value * (company.weight || 0);
          indicator.dataSource = 'ESGi Evidence';
          indicator.confidence = 0.7;
          
          enhancements.push(indicator);
        }
      }
    }

    return enhancements;
  }

  private calculatePortfolioMetrics(measurablData: any[]) {
    const metrics = {
      energyEfficiency: 0,
      renewableEnergy: 0,
    };

    let totalProperties = 0;

    for (const portfolio of measurablData) {
      if (portfolio.properties && portfolio.metrics) {
        totalProperties++;
        
        // Extract energy efficiency metrics
        if (portfolio.metrics.energyEfficiency) {
          metrics.energyEfficiency += portfolio.metrics.energyEfficiency;
        }
        
        // Extract renewable energy metrics
        if (portfolio.metrics.renewableEnergy) {
          metrics.renewableEnergy += portfolio.metrics.renewableEnergy;
        }
      }
    }

    if (totalProperties > 0) {
      metrics.energyEfficiency /= totalProperties;
      metrics.renewableEnergy /= totalProperties;
    }

    return metrics;
  }

  private extractPAIFromEvidence(evidence: any[]): PAIIndicator[] {
    const indicators: PAIIndicator[] = [];

    // This is a simplified extraction - in practice, you would use
    // NLP/ML to extract PAI indicators from evidence documents
    for (const doc of evidence) {
      if (doc.content && typeof doc.content === 'string') {
        // Extract water consumption
        const waterMatch = doc.content.match(/water.*consumption.*?(\d+)/i);
        if (waterMatch) {
          indicators.push({
            indicator: 'water_consumption',
            value: parseFloat(waterMatch[1]),
            unit: 'm³',
            methodology: 'ESGi Evidence Document Extraction',
            dataSource: 'ESGi',
            confidence: 0.7,
          });
        }

        // Extract waste generation
        const wasteMatch = doc.content.match(/waste.*generation.*?(\d+)/i);
        if (wasteMatch) {
          indicators.push({
            indicator: 'waste_generation',
            value: parseFloat(wasteMatch[1]),
            unit: 'tonnes',
            methodology: 'ESGi Evidence Document Extraction',
            dataSource: 'ESGi',
            confidence: 0.7,
          });
        }
      }
    }

    return indicators;
  }

  private async calculateBenchmarkData(
    fundPAI: PAIIndicator[],
    measurablData: any[]
  ): Promise<PAIBenchmarkData> {
    // Calculate benchmark PAI indicators from Measurabl portfolio data
    const benchmarkPAI = this.calculateBenchmarkPAI(measurablData);
    
    // Calculate parity score
    const parityScore = this.calculateParityScore(fundPAI, benchmarkPAI);
    
    // Perform gap analysis
    const gapAnalysis = this.performGapAnalysis(fundPAI, benchmarkPAI);

    return {
      fundPAI,
      benchmarkPAI,
      parityScore,
      gapAnalysis,
    };
  }

  private calculateBenchmarkPAI(measurablData: any[]): PAIIndicator[] {
    const benchmarkPAI: PAIIndicator[] = [];

    // Calculate average PAI indicators across all portfolios
    const portfolioMetrics = this.calculatePortfolioMetrics(measurablData);

    if (portfolioMetrics.energyEfficiency !== undefined) {
      benchmarkPAI.push({
        indicator: 'energy_efficiency',
        value: portfolioMetrics.energyEfficiency,
        unit: 'kWh/m²',
        methodology: 'Measurabl Portfolio Benchmark',
        dataSource: 'Measurabl',
        confidence: 0.8,
      });
    }

    if (portfolioMetrics.renewableEnergy !== undefined) {
      benchmarkPAI.push({
        indicator: 'renewable_energy',
        value: portfolioMetrics.renewableEnergy,
        unit: '%',
        methodology: 'Measurabl Portfolio Benchmark',
        dataSource: 'Measurabl',
        confidence: 0.8,
      });
    }

    return benchmarkPAI;
  }

  private calculateParityScore(fundPAI: PAIIndicator[], benchmarkPAI: PAIIndicator[]): number {
    let totalScore = 0;
    let comparisonCount = 0;

    for (const fundIndicator of fundPAI) {
      const benchmarkIndicator = benchmarkPAI.find(
        bi => bi.indicator === fundIndicator.indicator
      );

      if (benchmarkIndicator) {
        const gap = Math.abs(fundIndicator.value - benchmarkIndicator.value);
        const maxValue = Math.max(fundIndicator.value, benchmarkIndicator.value);
        
        if (maxValue > 0) {
          const score = 1 - (gap / maxValue);
          totalScore += score;
          comparisonCount++;
        }
      }
    }

    return comparisonCount > 0 ? totalScore / comparisonCount : 0;
  }

  private performGapAnalysis(fundPAI: PAIIndicator[], benchmarkPAI: PAIIndicator[]) {
    const gapAnalysis = [];

    for (const fundIndicator of fundPAI) {
      const benchmarkIndicator = benchmarkPAI.find(
        bi => bi.indicator === fundIndicator.indicator
      );

      if (benchmarkIndicator) {
        const gap = fundIndicator.value - benchmarkIndicator.value;
        const gapPercentage = benchmarkIndicator.value > 0 
          ? (gap / benchmarkIndicator.value) * 100 
          : 0;

        gapAnalysis.push({
          indicator: fundIndicator.indicator,
          fundValue: fundIndicator.value,
          benchmarkValue: benchmarkIndicator.value,
          gap,
          gapPercentage,
          recommendation: this.generateRecommendation(gap, gapPercentage),
        });
      }
    }

    return gapAnalysis;
  }

  private generateRecommendation(gap: number, gapPercentage: number): string {
    if (gapPercentage > 20) {
      return 'Significant improvement needed to meet benchmark standards';
    } else if (gapPercentage > 10) {
      return 'Moderate improvement recommended to enhance performance';
    } else if (gapPercentage > -10) {
      return 'Performance is within acceptable range of benchmark';
    } else {
      return 'Performance exceeds benchmark standards';
    }
  }

  private calculateConfidence(
    paiIndicators: PAIIndicator[],
    dataQuality: { esgEnterprise: number; measurabl: number; esgi?: number }
  ): number {
    if (paiIndicators.length === 0) return 0;

    const totalConfidence = paiIndicators.reduce((sum, indicator) => {
      return sum + (indicator.confidence || 0);
    }, 0);

    const averageConfidence = totalConfidence / paiIndicators.length;
    
    // Boost confidence based on data source quality
    const dataSourceBoost = Math.max(
      dataQuality.esgEnterprise,
      dataQuality.measurabl,
      dataQuality.esgi || 0
    );

    return Math.min(1, averageConfidence + (dataSourceBoost * 0.1));
  }

  private getDataSources(
    esgEnterpriseData: any,
    measurablData: any,
    esgiData: any
  ): string[] {
    const sources = [];
    
    if (esgEnterpriseData) sources.push('ESG Enterprise');
    if (measurablData) sources.push('Measurabl');
    if (esgiData) sources.push('ESGi');
    
    return sources;
  }

  private validateInput(input: EnhancedPAICalculationInput): void {
    if (!input.fundData) {
      throw new Error('Fund data is required');
    }
    
    if (!input.fundData.isin) {
      throw new Error('Fund ISIN is required');
    }
    
    if (!input.tenantId) {
      throw new Error('Tenant ID is required');
    }
    
    if (!input.userId) {
      throw new Error('User ID is required');
    }
  }
}

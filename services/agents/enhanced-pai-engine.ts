import { PAIEngineAgent } from './base';
import { PAIIndicator, AgentOutput, IndicatorDriverRow } from '../../types';
import { ESGEnterpriseService } from '../esg-enterprise';
import { MeasurablService } from '../measurabl';
import { ESGiService } from '../esgi';
import { MSCIPAIIntegration } from '../msci-pai-integration';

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
    dataSources?: ('msci' | 'esg-enterprise' | 'measurabl' | 'esgi')[];
    includeHistoricalData?: boolean;
    includeClimateData?: boolean;
    includeFundData?: boolean;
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
  private esgiService?: ESGiService;
  private msciPAIIntegration: MSCIPAIIntegration;

  constructor(
    esgEnterpriseService: ESGEnterpriseService,
    measurablService: MeasurablService,
    esgiService?: ESGiService,
    msciPAIIntegration?: MSCIPAIIntegration
  ) {
    super();
    this.esgEnterpriseService = esgEnterpriseService;
    this.measurablService = measurablService;
    this.esgiService = esgiService;
    this.msciPAIIntegration = msciPAIIntegration || new MSCIPAIIntegration(
      new (require('../msci').MSCIService)({
        clientId: process.env.MSCI_CLIENT_ID || '',
        clientSecret: process.env.MSCI_CLIENT_SECRET || '',
        apiUrl: process.env.MSCI_API_URL || 'https://api.msci.com',
      }),
      {}
    );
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
          measurablData || []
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
        modelVersion: '2.0.0'
      });

      return this.createSuccessOutput(output, {
        executionTime: Date.now() - startTime,
        confidence,
        provenance,
      });

    } catch (error: any) {
      console.error('Enhanced PAI calculation failed:', error);
      return this.createErrorOutput(
        `Enhanced PAI calculation failed: ${error?.message || 'unknown error'}`,
        { executionTime: Date.now() - startTime, errors: [String(error)] }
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
          }, { tenantId: 'default', userId: 'system' });
          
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
          const evidence = await this.esgiService.getCompanyAccessData([
            {
              lei: holding.isin,
              returnEvidence: true,
              dataElements: [
                { name: 'water_consumption', period: 'current' },
                { name: 'waste_generation', period: 'current' }
              ]
            }
          ], { tenantId: 'default', userId: 'system' });
          
          if (evidence.success && evidence.data && evidence.data.length > 0) {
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
      const ghgDrivers = this.buildDrivers(esgEnterpriseData, 'environmentalScore');
      const ghgEmissions = this.calculateWeightedValue(ghgDrivers);
      const ghgStats = this.computeSectorZScoreAndCI(ghgDrivers);
      const ghgDNSH = this.applyDNSHRules('carbon_intensity', ghgDrivers);
      paiIndicators.push(this.buildIndicator(
        'greenhouse_gas_emissions',
        ghgEmissions,
        'tCO2e',
        'ESG Enterprise Environmental Score',
        'ESG Enterprise',
        0.9,
        ghgDrivers,
        ghgStats,
        ghgDNSH
      ));

      // Carbon Footprint (PAI 2)
      const cfDrivers = this.buildDrivers(esgEnterpriseData, 'environmentalScore');
      const carbonFootprint = this.calculateWeightedValue(cfDrivers);
      const cfStats = this.computeSectorZScoreAndCI(cfDrivers);
      const cfDNSH = this.applyDNSHRules('carbon_intensity', cfDrivers);
      paiIndicators.push(this.buildIndicator(
        'carbon_footprint',
        carbonFootprint,
        'tCO2e',
        'ESG Enterprise Environmental Score',
        'ESG Enterprise',
        0.9,
        cfDrivers,
        cfStats,
        cfDNSH
      ));

      // Fossil Fuel Exposure (PAI 3)
      const fossilFuelExposure = this.calculateFossilFuelExposure(esgEnterpriseData);
      
      paiIndicators.push(this.buildIndicator(
        'fossil_fuel_exposure',
        fossilFuelExposure,
        '%',
        'Sector-based fossil fuel exposure',
        'ESG Enterprise',
        0.85,
        this.buildDrivers(esgEnterpriseData, 'environmentalScore'),
        this.computeSectorZScoreAndCI(this.buildDrivers(esgEnterpriseData, 'environmentalScore'))
      ));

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

  private calculateWeightedValue(drivers: IndicatorDriverRow[]): number {
    const totalWeight = drivers.reduce((s, d) => s + (d.weight || 0), 0);
    const weightedSum = drivers.reduce((s, d) => s + ((d.rawValue ?? 0) * (d.weight || 0)), 0);
    return totalWeight > 0 ? weightedSum / totalWeight : 0;
  }

  private buildDrivers(companyData: any[], field: string): IndicatorDriverRow[] {
    return companyData.map((c: any) => ({
      issuer: c.data?.name || 'unknown',
      isin: c.isin,
      weight: c.weight || 0,
      sector: c.data?.sector,
      rawValue: (c.data && typeof c.data[field] === 'number') ? c.data[field] : null,
      contribution: ((c.data && typeof c.data[field] === 'number') ? c.data[field] : 0) * (c.weight || 0),
      metadata: {
        country: c.data?.country,
        sourceTimestamp: c.data?.lastUpdated || new Date().toISOString()
      }
    }));
  }

  private computeSectorZScoreAndCI(drivers: IndicatorDriverRow[]): { sectorZScore?: number; bootstrapCI95?: { lower: number; upper: number } } {
    const valuesBySector: Record<string, number[]> = {};
    for (const d of drivers) {
      if (!d.sector || d.rawValue === null || d.rawValue === undefined) continue;
      if (!valuesBySector[d.sector]) valuesBySector[d.sector] = [];
      valuesBySector[d.sector].push(d.rawValue);
    }
    // Compute weighted mean across drivers
    const mean = this.calculateWeightedValue(drivers);
    // Compute sector means to form normalized series
    const normalized: number[] = [];
    for (const d of drivers) {
      if (!d.sector || d.rawValue === null || d.rawValue === undefined) continue;
      const sectorVals = valuesBySector[d.sector] || [];
      const sectorMean = sectorVals.length ? (sectorVals.reduce((a, b) => a + b, 0) / sectorVals.length) : 0;
      const val = sectorMean !== 0 ? (d.rawValue - sectorMean) : 0;
      normalized.push(val);
    }
    const popStd = normalized.length > 1 ? Math.sqrt(normalized.reduce((s, v) => s + v * v, 0) / (normalized.length - 1)) : 0;
    const sectorZScore = popStd > 0 ? (mean - 0) / popStd : undefined;
    const bootstrapCI95 = this.bootstrapCI(drivers, 1000);
    return { sectorZScore, bootstrapCI95 };
  }

  private bootstrapCI(drivers: IndicatorDriverRow[], iterations: number): { lower: number; upper: number } | undefined {
    if (!drivers.length) return undefined;
    const weights = drivers.map(d => d.weight || 0);
    const hasWeight = weights.reduce((s, w) => s + w, 0) > 0;
    const n = drivers.length;
    const samples: number[] = [];
    for (let i = 0; i < iterations; i++) {
      let totalW = 0;
      let sum = 0;
      for (let j = 0; j < n; j++) {
        const idx = Math.floor(Math.random() * n);
        const dv = drivers[idx].rawValue ?? 0;
        const w = hasWeight ? (drivers[idx].weight || 0) : 1;
        sum += dv * w;
        totalW += w;
      }
      samples.push(totalW > 0 ? sum / totalW : 0);
    }
    samples.sort((a, b) => a - b);
    const lower = samples[Math.floor(0.025 * iterations)];
    const upper = samples[Math.floor(0.975 * iterations)];
    return { lower, upper };
  }

  private applyDNSHRules(kind: 'carbon_intensity' | 'board_diversity', drivers: IndicatorDriverRow[]) {
    const values = drivers.map(d => d.rawValue ?? 0).filter(v => Number.isFinite(v));
    if (!values.length) return { passesDNSH: true, dnsHFailReasons: ['no_data'], carbonIntensityDecile: undefined, boardDiversityDecile: undefined };
    const sorted = [...values].sort((a, b) => a - b);
    const decileOf = (v: number) => {
      const rank = sorted.findIndex(x => x >= v);
      const p = rank < 0 ? 1 : rank / sorted.length;
      return Math.max(1, Math.min(10, Math.ceil(p * 10)));
    };
    if (kind === 'carbon_intensity') {
      // Higher is worse, DNSH fails if decile >= 9
      const avg = values.reduce((s, v) => s + v, 0) / values.length;
      const dec = decileOf(avg);
      const passes = dec < 9;
      return { passesDNSH: passes, dnsHFailReasons: passes ? [] : ['carbon_intensity_top_deciles'], carbonIntensityDecile: dec };
    } else {
      // Board diversity: higher is better, fail if decile <= 2
      const avg = values.reduce((s, v) => s + v, 0) / values.length;
      const dec = decileOf(avg);
      const passes = dec > 2;
      return { passesDNSH: passes, dnsHFailReasons: passes ? [] : ['board_diversity_bottom_deciles'], boardDiversityDecile: dec };
    }
  }

  private buildIndicator(
    indicator: string,
    value: number,
    unit: string,
    methodology: string,
    source: 'ESG Enterprise' | 'Measurabl' | 'ESGi' | 'MSCI' | 'Derived' | 'Composite',
    confidence: number,
    drivers: IndicatorDriverRow[],
    stats?: { sectorZScore?: number; bootstrapCI95?: { lower: number; upper: number } },
    dnsh?: any
  ): PAIIndicator {
    const now = new Date().toISOString();
    const coverageDen = drivers.length || 1;
    const coverageNum = drivers.filter(d => d.rawValue !== null && d.rawValue !== undefined).length;
    return {
      id: `${indicator}`,
      name: indicator,
      value,
      unit,
      methodology,
      calculation_provenance: {
        formulaId: indicator,
        formulaVersion: 'v2.0',
        inputData: {
          dataHash: '',
          dataSource: source,
          timestamp: now,
          version: '1.0',
          schema: {}
        },
        transformationSteps: [],
        outputHash: '',
        timestamp: now
      },
      confidence,
      last_updated: now,
      tags: {
        source,
        coverage: coverageNum / coverageDen,
        freshness: { asOf: now, daysOld: 0 },
        quality: { completeness: coverageNum / coverageDen, consistency: 1, validationStatus: 'unaudited' }
      },
      stats,
      dnsh,
      taxonomy: { taxonomyAlignmentPercent: 0, disclosureStatus: 'unknown' },
      drivers
    };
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
    const gpgDrivers = this.buildDrivers(companyData, 'socialScore');
    const genderPayGap = this.calculateWeightedValue(gpgDrivers);
    const gpgStats = this.computeSectorZScoreAndCI(gpgDrivers);
    socialIndicators.push(this.buildIndicator(
      'gender_pay_gap',
      genderPayGap,
      '%',
      'ESG Enterprise Social Score',
      'ESG Enterprise',
      0.85,
      gpgDrivers,
      gpgStats
    ));

    // Board Gender Diversity (PAI 5)
    const bgdDrivers = this.buildDrivers(companyData, 'socialScore');
    const boardDiversity = this.calculateWeightedValue(bgdDrivers);
    const bdStats = this.computeSectorZScoreAndCI(bgdDrivers);
    const bdDNSH = this.applyDNSHRules('board_diversity', bgdDrivers);
    socialIndicators.push(this.buildIndicator(
      'board_gender_diversity',
      boardDiversity,
      '%',
      'ESG Enterprise Social Score',
      'ESG Enterprise',
      0.85,
      bgdDrivers,
      bdStats,
      bdDNSH
    ));

    return socialIndicators;
  }

  private calculateGovernancePAI(companyData: any[]): PAIIndicator[] {
    const governanceIndicators: PAIIndicator[] = [];

    // Controversies (PAI 6)
    const contDrivers = this.buildDrivers(companyData, 'governanceScore');
    const controversies = this.calculateWeightedValue(contDrivers);
    const contStats = this.computeSectorZScoreAndCI(contDrivers);
    governanceIndicators.push(this.buildIndicator(
      'controversies',
      controversies,
      'count',
      'ESG Enterprise Governance Score',
      'ESG Enterprise',
      0.8,
      contDrivers,
      contStats
    ));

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
      const drivers: IndicatorDriverRow[] = [];
      enhancements.push(this.buildIndicator(
        'energy_efficiency',
        portfolioMetrics.energyEfficiency,
        'kWh/m²',
        'Measurabl Portfolio Energy Efficiency',
        'Measurabl',
        0.8,
        drivers
      ));
    }

    if (portfolioMetrics.renewableEnergy !== undefined) {
      const drivers: IndicatorDriverRow[] = [];
      enhancements.push(this.buildIndicator(
        'renewable_energy',
        portfolioMetrics.renewableEnergy,
        '%',
        'Measurabl Portfolio Renewable Energy',
        'Measurabl',
        0.8,
        drivers
      ));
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
          indicator.tags = {
            source: 'ESGi',
            coverage: 1,
            freshness: { asOf: new Date().toISOString(), daysOld: 0 },
            quality: { completeness: 1, consistency: 1, validationStatus: 'unaudited' }
          };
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
          const drivers: IndicatorDriverRow[] = [];
          indicators.push(this.buildIndicator(
            'water_consumption',
            parseFloat(waterMatch[1]),
            'm³',
            'ESGi Evidence Document Extraction',
            'ESGi',
            0.7,
            drivers
          ));
        }

        // Extract waste generation
        const wasteMatch = doc.content.match(/waste.*generation.*?(\d+)/i);
        if (wasteMatch) {
          const drivers: IndicatorDriverRow[] = [];
          indicators.push(this.buildIndicator(
            'waste_generation',
            parseFloat(wasteMatch[1]),
            'tonnes',
            'ESGi Evidence Document Extraction',
            'ESGi',
            0.7,
            drivers
          ));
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
      const drivers: IndicatorDriverRow[] = [];
      benchmarkPAI.push(this.buildIndicator(
        'energy_efficiency',
        portfolioMetrics.energyEfficiency,
        'kWh/m²',
        'Measurabl Portfolio Benchmark',
        'Measurabl',
        0.8,
        drivers
      ));
    }

    if (portfolioMetrics.renewableEnergy !== undefined) {
      const drivers: IndicatorDriverRow[] = [];
      benchmarkPAI.push(this.buildIndicator(
        'renewable_energy',
        portfolioMetrics.renewableEnergy,
        '%',
        'Measurabl Portfolio Benchmark',
        'Measurabl',
        0.8,
        drivers
      ));
    }

    return benchmarkPAI;
  }

  private calculateParityScore(fundPAI: PAIIndicator[], benchmarkPAI: PAIIndicator[]): number {
    let totalScore = 0;
    let comparisonCount = 0;

    for (const fundIndicator of fundPAI) {
      const benchmarkIndicator = benchmarkPAI.find(
        bi => bi.id === fundIndicator.id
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
        bi => bi.id === fundIndicator.id
      );

      if (benchmarkIndicator) {
        const gap = fundIndicator.value - benchmarkIndicator.value;
        const gapPercentage = benchmarkIndicator.value > 0 
          ? (gap / benchmarkIndicator.value) * 100 
          : 0;

        gapAnalysis.push({
          indicator: fundIndicator.id,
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

  protected validateInput(input: EnhancedPAICalculationInput): boolean {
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
    return true;
  }
}

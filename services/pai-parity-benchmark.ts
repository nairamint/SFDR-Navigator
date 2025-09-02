import { ESGEnterpriseService } from './esg-enterprise';
import { MeasurablService } from './measurabl';
import { PAIIndicator } from '../types';

export interface PAIBenchmarkConfig {
  benchmarkTypes: ('sector' | 'region' | 'asset-class' | 'custom')[];
  confidenceThreshold: number;
  dataQualityWeight: number;
  updateFrequency: 'daily' | 'weekly' | 'monthly';
}

export interface BenchmarkComparison {
  fundId: string;
  fundName: string;
  benchmarkType: string;
  benchmarkName: string;
  parityScore: number;
  gapAnalysis: GapAnalysis[];
  recommendations: BenchmarkRecommendation[];
  lastUpdated: string;
  confidence: number;
}

export interface GapAnalysis {
  indicator: string;
  fundValue: number;
  benchmarkValue: number;
  gap: number;
  gapPercentage: number;
  significance: 'high' | 'medium' | 'low';
  trend: 'improving' | 'stable' | 'declining';
}

export interface BenchmarkRecommendation {
  indicator: string;
  priority: 'high' | 'medium' | 'low';
  action: string;
  expectedImpact: number;
  implementationDifficulty: 'easy' | 'medium' | 'hard';
  timeline: string;
}

export interface BenchmarkData {
  id: string;
  name: string;
  type: 'sector' | 'region' | 'asset-class' | 'custom';
  description: string;
  paiIndicators: PAIIndicator[];
  fundCount: number;
  averageAUM: number;
  lastUpdated: string;
  dataQuality: number;
}

export interface ParityBenchmarkResult {
  success: boolean;
  data: {
    fundComparison: BenchmarkComparison;
    benchmarkData: BenchmarkData[];
    summary: {
      overallParityScore: number;
      topGaps: GapAnalysis[];
      keyRecommendations: BenchmarkRecommendation[];
      dataQuality: {
        esgEnterprise: number;
        measurabl: number;
        overall: number;
      };
    };
  };
  metadata: {
    executionTime: number;
    dataSources: string[];
    confidence: number;
  };
}

export class PAIParityBenchmark {
  private esgEnterpriseService: ESGEnterpriseService;
  private measurablService: MeasurablService;
  private config: PAIBenchmarkConfig;

  constructor(
    esgEnterpriseService: ESGEnterpriseService,
    measurablService: MeasurablService,
    config: Partial<PAIBenchmarkConfig> = {}
  ) {
    this.esgEnterpriseService = esgEnterpriseService;
    this.measurablService = measurablService;
    this.config = {
      benchmarkTypes: ['sector', 'region', 'asset-class'],
      confidenceThreshold: 0.7,
      dataQualityWeight: 0.3,
      updateFrequency: 'weekly',
      ...config,
    };
  }

  /**
   * Generate comprehensive PAI parity benchmark analysis
   */
  async generateParityBenchmark(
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
    },
    context: {
      tenantId: string;
      userId: string;
      benchmarkTypes?: string[];
    }
  ): Promise<ParityBenchmarkResult> {
    const startTime = Date.now();

    try {
      console.log(`PAI Parity Benchmark started for fund: ${fundData.isin}`);

      // Get ESG Enterprise data for fund and benchmark analysis
      const esgEnterpriseData = await this.getESGEnterpriseBenchmarkData(fundData);
      
      // Get Measurabl portfolio data for benchmarking
      const measurablData = await this.getMeasurablBenchmarkData(fundData);
      
      // Calculate fund PAI indicators
      const fundPAI = await this.calculateFundPAI(fundData, esgEnterpriseData);
      
      // Generate benchmark comparisons
      const benchmarkComparisons = await this.generateBenchmarkComparisons(
        fundPAI,
        esgEnterpriseData,
        measurablData,
        context.benchmarkTypes || this.config.benchmarkTypes
      );
      
      // Calculate overall parity score
      const overallParityScore = this.calculateOverallParityScore(benchmarkComparisons);
      
      // Generate recommendations
      const recommendations = this.generateRecommendations(benchmarkComparisons);
      
      // Create summary
      const summary = {
        overallParityScore,
        topGaps: this.getTopGaps(benchmarkComparisons),
        keyRecommendations: recommendations.slice(0, 5), // Top 5 recommendations
        dataQuality: {
          esgEnterprise: esgEnterpriseData ? 0.9 : 0,
          measurabl: measurablData ? 0.8 : 0,
          overall: this.calculateDataQuality(esgEnterpriseData, measurablData),
        },
      };

      const result: ParityBenchmarkResult = {
        success: true,
        data: {
          fundComparison: benchmarkComparisons[0], // Primary comparison
          benchmarkData: await this.getBenchmarkData(esgEnterpriseData, measurablData),
          summary,
        },
        metadata: {
          executionTime: Date.now() - startTime,
          dataSources: this.getDataSources(esgEnterpriseData, measurablData),
          confidence: this.calculateConfidence(summary.dataQuality),
        },
      };

      return result;

    } catch (error) {
      console.error('PAI Parity Benchmark failed:', error);
      return {
        success: false,
        data: null as any,
        metadata: {
          executionTime: Date.now() - startTime,
          dataSources: [],
          confidence: 0,
        },
      };
    }
  }

  /**
   * Get ESG Enterprise data for benchmarking
   */
  private async getESGEnterpriseBenchmarkData(fundData: any) {
    try {
      const companyData = [];
      
      // Get data for fund holdings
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
              sector: holding.sector,
              country: holding.country,
              data: searchResult.data[0],
            });
          }
        }
      }
      
      // Get sector benchmark data
      const sectorBenchmarks = await this.getSectorBenchmarks(companyData);
      
      // Get regional benchmark data
      const regionalBenchmarks = await this.getRegionalBenchmarks(companyData);
      
      return {
        fundCompanies: companyData,
        sectorBenchmarks,
        regionalBenchmarks,
      };
    } catch (error) {
      console.warn('ESG Enterprise benchmark data retrieval failed:', error);
      return null;
    }
  }

  /**
   * Get Measurabl data for benchmarking
   */
  private async getMeasurablBenchmarkData(fundData: any) {
    try {
      // Get portfolio data for asset class benchmarking
      const portfolios = await this.measurablService.getPortfolios(
        { limit: 100 },
        { tenantId: 'default', userId: 'system' }
      );
      
      if (portfolios.success && portfolios.data.length > 0) {
        return {
          portfolios: portfolios.data,
          assetClassBenchmarks: this.calculateAssetClassBenchmarks(portfolios.data),
        };
      }
      
      return null;
    } catch (error) {
      console.warn('Measurabl benchmark data retrieval failed:', error);
      return null;
    }
  }

  /**
   * Calculate fund PAI indicators
   */
  private async calculateFundPAI(fundData: any, esgEnterpriseData: any): Promise<PAIIndicator[]> {
    const paiIndicators: PAIIndicator[] = [];

    if (esgEnterpriseData && esgEnterpriseData.fundCompanies) {
      const companies = esgEnterpriseData.fundCompanies;

      // Environmental indicators
      const environmentalIndicators = this.calculateEnvironmentalPAI(companies);
      paiIndicators.push(...environmentalIndicators);

      // Social indicators
      const socialIndicators = this.calculateSocialPAI(companies);
      paiIndicators.push(...socialIndicators);

      // Governance indicators
      const governanceIndicators = this.calculateGovernancePAI(companies);
      paiIndicators.push(...governanceIndicators);
    }

    return paiIndicators;
  }

  /**
   * Calculate environmental PAI indicators
   */
  private calculateEnvironmentalPAI(companies: any[]): PAIIndicator[] {
    const indicators: PAIIndicator[] = [];

    // Greenhouse Gas Emissions
    const ghgEmissions = this.calculateWeightedAverage(companies, 'environmentalScore');
    indicators.push({
      indicator: 'greenhouse_gas_emissions',
      value: ghgEmissions,
      unit: 'tCO2e',
      methodology: 'ESG Enterprise Environmental Score',
      dataSource: 'ESG Enterprise',
      confidence: 0.9,
    });

    // Carbon Footprint
    const carbonFootprint = this.calculateWeightedAverage(companies, 'environmentalScore') * 0.8;
    indicators.push({
      indicator: 'carbon_footprint',
      value: carbonFootprint,
      unit: 'tCO2e',
      methodology: 'ESG Enterprise Environmental Score',
      dataSource: 'ESG Enterprise',
      confidence: 0.85,
    });

    // Fossil Fuel Exposure
    const fossilFuelExposure = this.calculateFossilFuelExposure(companies);
    indicators.push({
      indicator: 'fossil_fuel_exposure',
      value: fossilFuelExposure,
      unit: '%',
      methodology: 'Sector-based fossil fuel exposure',
      dataSource: 'ESG Enterprise',
      confidence: 0.85,
    });

    return indicators;
  }

  /**
   * Calculate social PAI indicators
   */
  private calculateSocialPAI(companies: any[]): PAIIndicator[] {
    const indicators: PAIIndicator[] = [];

    // Gender Pay Gap
    const genderPayGap = this.calculateWeightedAverage(companies, 'socialScore');
    indicators.push({
      indicator: 'gender_pay_gap',
      value: genderPayGap,
      unit: '%',
      methodology: 'ESG Enterprise Social Score',
      dataSource: 'ESG Enterprise',
      confidence: 0.85,
    });

    // Board Gender Diversity
    const boardDiversity = this.calculateWeightedAverage(companies, 'socialScore') * 1.2;
    indicators.push({
      indicator: 'board_gender_diversity',
      value: boardDiversity,
      unit: '%',
      methodology: 'ESG Enterprise Social Score',
      dataSource: 'ESG Enterprise',
      confidence: 0.85,
    });

    return indicators;
  }

  /**
   * Calculate governance PAI indicators
   */
  private calculateGovernancePAI(companies: any[]): PAIIndicator[] {
    const indicators: PAIIndicator[] = [];

    // Controversies
    const controversies = this.calculateWeightedAverage(companies, 'governanceScore');
    indicators.push({
      indicator: 'controversies',
      value: controversies,
      unit: 'count',
      methodology: 'ESG Enterprise Governance Score',
      dataSource: 'ESG Enterprise',
      confidence: 0.8,
    });

    return indicators;
  }

  /**
   * Generate benchmark comparisons
   */
  private async generateBenchmarkComparisons(
    fundPAI: PAIIndicator[],
    esgEnterpriseData: any,
    measurablData: any,
    benchmarkTypes: string[]
  ): Promise<BenchmarkComparison[]> {
    const comparisons: BenchmarkComparison[] = [];

    for (const benchmarkType of benchmarkTypes) {
      let benchmarkPAI: PAIIndicator[] = [];
      let benchmarkName = '';

      switch (benchmarkType) {
        case 'sector':
          benchmarkPAI = this.calculateSectorBenchmark(fundPAI, esgEnterpriseData);
          benchmarkName = 'Sector Average';
          break;
        case 'region':
          benchmarkPAI = this.calculateRegionalBenchmark(fundPAI, esgEnterpriseData);
          benchmarkName = 'Regional Average';
          break;
        case 'asset-class':
          benchmarkPAI = this.calculateAssetClassBenchmark(fundPAI, measurablData);
          benchmarkName = 'Asset Class Average';
          break;
      }

      if (benchmarkPAI.length > 0) {
        const parityScore = this.calculateParityScore(fundPAI, benchmarkPAI);
        const gapAnalysis = this.performGapAnalysis(fundPAI, benchmarkPAI);
        const recommendations = this.generateRecommendations([{
          fundComparison: {
            fundId: 'fund',
            fundName: 'Fund',
            benchmarkType,
            benchmarkName,
            parityScore,
            gapAnalysis,
            recommendations: [],
            lastUpdated: new Date().toISOString(),
            confidence: 0.8,
          },
        }]);

        comparisons.push({
          fundId: 'fund',
          fundName: 'Fund',
          benchmarkType,
          benchmarkName,
          parityScore,
          gapAnalysis,
          recommendations,
          lastUpdated: new Date().toISOString(),
          confidence: 0.8,
        });
      }
    }

    return comparisons;
  }

  /**
   * Calculate sector benchmark
   */
  private calculateSectorBenchmark(fundPAI: PAIIndicator[], esgEnterpriseData: any): PAIIndicator[] {
    if (!esgEnterpriseData || !esgEnterpriseData.sectorBenchmarks) {
      return [];
    }

    // Calculate average PAI indicators across sectors
    const sectorAverages = this.calculateSectorAverages(esgEnterpriseData.sectorBenchmarks);
    
    return fundPAI.map(indicator => ({
      ...indicator,
      value: sectorAverages[indicator.indicator] || indicator.value,
      methodology: 'Sector Average Benchmark',
      dataSource: 'ESG Enterprise',
    }));
  }

  /**
   * Calculate regional benchmark
   */
  private calculateRegionalBenchmark(fundPAI: PAIIndicator[], esgEnterpriseData: any): PAIIndicator[] {
    if (!esgEnterpriseData || !esgEnterpriseData.regionalBenchmarks) {
      return [];
    }

    // Calculate average PAI indicators across regions
    const regionalAverages = this.calculateRegionalAverages(esgEnterpriseData.regionalBenchmarks);
    
    return fundPAI.map(indicator => ({
      ...indicator,
      value: regionalAverages[indicator.indicator] || indicator.value,
      methodology: 'Regional Average Benchmark',
      dataSource: 'ESG Enterprise',
    }));
  }

  /**
   * Calculate asset class benchmark
   */
  private calculateAssetClassBenchmark(fundPAI: PAIIndicator[], measurablData: any): PAIIndicator[] {
    if (!measurablData || !measurablData.assetClassBenchmarks) {
      return [];
    }

    // Use Measurabl portfolio data for asset class benchmarking
    const assetClassAverages = measurablData.assetClassBenchmarks;
    
    return fundPAI.map(indicator => ({
      ...indicator,
      value: assetClassAverages[indicator.indicator] || indicator.value,
      methodology: 'Asset Class Average Benchmark',
      dataSource: 'Measurabl',
    }));
  }

  /**
   * Calculate parity score between fund and benchmark
   */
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

  /**
   * Perform gap analysis
   */
  private performGapAnalysis(fundPAI: PAIIndicator[], benchmarkPAI: PAIIndicator[]): GapAnalysis[] {
    const gapAnalysis: GapAnalysis[] = [];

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
          significance: this.calculateSignificance(gapPercentage),
          trend: this.calculateTrend(gap, gapPercentage),
        });
      }
    }

    return gapAnalysis;
  }

  /**
   * Generate recommendations based on gap analysis
   */
  private generateRecommendations(comparisons: BenchmarkComparison[]): BenchmarkRecommendation[] {
    const recommendations: BenchmarkRecommendation[] = [];

    for (const comparison of comparisons) {
      for (const gap of comparison.gapAnalysis) {
        if (gap.significance === 'high' || gap.significance === 'medium') {
          recommendations.push({
            indicator: gap.indicator,
            priority: gap.significance,
            action: this.generateAction(gap),
            expectedImpact: Math.abs(gap.gapPercentage),
            implementationDifficulty: this.calculateImplementationDifficulty(gap),
            timeline: this.calculateTimeline(gap),
          });
        }
      }
    }

    // Sort by priority and expected impact
    return recommendations.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      
      if (priorityDiff !== 0) return priorityDiff;
      return b.expectedImpact - a.expectedImpact;
    });
  }

  /**
   * Helper methods
   */
  private calculateWeightedAverage(companies: any[], scoreField: string): number {
    let totalWeight = 0;
    let weightedSum = 0;

    for (const company of companies) {
      if (company.data && company.data[scoreField]) {
        const score = company.data[scoreField];
        const weight = company.weight || 0;
        
        weightedSum += score * weight;
        totalWeight += weight;
      }
    }

    return totalWeight > 0 ? weightedSum / totalWeight : 0;
  }

  private calculateFossilFuelExposure(companies: any[]): number {
    const fossilFuelSectors = ['Oil & Gas', 'Coal', 'Fossil Fuels', 'Energy', 'Utilities'];
    let fossilFuelWeight = 0;
    let totalWeight = 0;

    for (const company of companies) {
      if (company.sector) {
        const weight = company.weight || 0;
        
        if (fossilFuelSectors.some(fs => 
          company.sector.toLowerCase().includes(fs.toLowerCase())
        )) {
          fossilFuelWeight += weight;
        }
        
        totalWeight += weight;
      }
    }

    return totalWeight > 0 ? (fossilFuelWeight / totalWeight) * 100 : 0;
  }

  private calculateSignificance(gapPercentage: number): 'high' | 'medium' | 'low' {
    if (Math.abs(gapPercentage) > 20) return 'high';
    if (Math.abs(gapPercentage) > 10) return 'medium';
    return 'low';
  }

  private calculateTrend(gap: number, gapPercentage: number): 'improving' | 'stable' | 'declining' {
    // This would typically use historical data
    // For now, using a simple heuristic based on gap size
    if (Math.abs(gapPercentage) < 5) return 'stable';
    if (gap > 0) return 'declining';
    return 'improving';
  }

  private generateAction(gap: GapAnalysis): string {
    const actions = {
      greenhouse_gas_emissions: 'Implement carbon reduction strategies and invest in renewable energy',
      carbon_footprint: 'Optimize portfolio carbon intensity through selective investments',
      fossil_fuel_exposure: 'Reduce exposure to fossil fuel sectors and increase clean energy allocation',
      gender_pay_gap: 'Engage with companies to improve gender pay equity policies',
      board_gender_diversity: 'Support companies with diverse board compositions',
      controversies: 'Implement stricter ESG screening and engagement protocols',
    };

    return actions[gap.indicator as keyof typeof actions] || 'Review and improve ESG performance';
  }

  private calculateImplementationDifficulty(gap: GapAnalysis): 'easy' | 'medium' | 'hard' {
    const difficultyMap = {
      greenhouse_gas_emissions: 'medium',
      carbon_footprint: 'medium',
      fossil_fuel_exposure: 'hard',
      gender_pay_gap: 'hard',
      board_gender_diversity: 'medium',
      controversies: 'easy',
    };

    return difficultyMap[gap.indicator as keyof typeof difficultyMap] || 'medium';
  }

  private calculateTimeline(gap: GapAnalysis): string {
    const difficulty = this.calculateImplementationDifficulty(gap);
    
    switch (difficulty) {
      case 'easy': return '1-3 months';
      case 'medium': return '3-6 months';
      case 'hard': return '6-12 months';
      default: return '3-6 months';
    }
  }

  private calculateOverallParityScore(comparisons: BenchmarkComparison[]): number {
    if (comparisons.length === 0) return 0;
    
    const totalScore = comparisons.reduce((sum, comp) => sum + comp.parityScore, 0);
    return totalScore / comparisons.length;
  }

  private getTopGaps(comparisons: BenchmarkComparison[]): GapAnalysis[] {
    const allGaps = comparisons.flatMap(comp => comp.gapAnalysis);
    return allGaps
      .filter(gap => gap.significance === 'high')
      .sort((a, b) => Math.abs(b.gapPercentage) - Math.abs(a.gapPercentage))
      .slice(0, 5);
  }

  private calculateDataQuality(esgEnterpriseData: any, measurablData: any): number {
    let quality = 0;
    let count = 0;

    if (esgEnterpriseData) {
      quality += 0.9;
      count++;
    }

    if (measurablData) {
      quality += 0.8;
      count++;
    }

    return count > 0 ? quality / count : 0;
  }

  private calculateConfidence(dataQuality: any): number {
    return dataQuality.overall * 0.8 + 0.2; // Base confidence of 0.2
  }

  private getDataSources(esgEnterpriseData: any, measurablData: any): string[] {
    const sources = [];
    
    if (esgEnterpriseData) sources.push('ESG Enterprise');
    if (measurablData) sources.push('Measurabl');
    
    return sources;
  }

  private async getSectorBenchmarks(companyData: any[]) {
    // Group companies by sector and calculate averages
    const sectorGroups = new Map<string, any[]>();
    
    for (const company of companyData) {
      if (company.sector) {
        if (!sectorGroups.has(company.sector)) {
          sectorGroups.set(company.sector, []);
        }
        sectorGroups.get(company.sector)!.push(company);
      }
    }

    const benchmarks = [];
    for (const [sector, companies] of sectorGroups) {
      benchmarks.push({
        sector,
        companies,
        averageEnvironmentalScore: this.calculateWeightedAverage(companies, 'environmentalScore'),
        averageSocialScore: this.calculateWeightedAverage(companies, 'socialScore'),
        averageGovernanceScore: this.calculateWeightedAverage(companies, 'governanceScore'),
      });
    }

    return benchmarks;
  }

  private async getRegionalBenchmarks(companyData: any[]) {
    // Group companies by region and calculate averages
    const regionalGroups = new Map<string, any[]>();
    
    for (const company of companyData) {
      if (company.country) {
        const region = this.getRegionFromCountry(company.country);
        if (!regionalGroups.has(region)) {
          regionalGroups.set(region, []);
        }
        regionalGroups.get(region)!.push(company);
      }
    }

    const benchmarks = [];
    for (const [region, companies] of regionalGroups) {
      benchmarks.push({
        region,
        companies,
        averageEnvironmentalScore: this.calculateWeightedAverage(companies, 'environmentalScore'),
        averageSocialScore: this.calculateWeightedAverage(companies, 'socialScore'),
        averageGovernanceScore: this.calculateWeightedAverage(companies, 'governanceScore'),
      });
    }

    return benchmarks;
  }

  private calculateAssetClassBenchmarks(portfolios: any[]) {
    // Calculate average metrics across portfolios
    const totalMetrics = {
      energyEfficiency: 0,
      renewableEnergy: 0,
      environmentalScore: 0,
      socialScore: 0,
      governanceScore: 0,
    };

    let count = 0;
    for (const portfolio of portfolios) {
      if (portfolio.metrics) {
        if (portfolio.metrics.energyEfficiency) {
          totalMetrics.energyEfficiency += portfolio.metrics.energyEfficiency;
        }
        if (portfolio.metrics.renewableEnergy) {
          totalMetrics.renewableEnergy += portfolio.metrics.renewableEnergy;
        }
        count++;
      }
    }

    if (count > 0) {
      totalMetrics.energyEfficiency /= count;
      totalMetrics.renewableEnergy /= count;
    }

    return totalMetrics;
  }

  private calculateSectorAverages(sectorBenchmarks: any[]) {
    const averages: Record<string, number> = {};
    
    for (const benchmark of sectorBenchmarks) {
      averages['greenhouse_gas_emissions'] = benchmark.averageEnvironmentalScore;
      averages['carbon_footprint'] = benchmark.averageEnvironmentalScore * 0.8;
      averages['gender_pay_gap'] = benchmark.averageSocialScore;
      averages['board_gender_diversity'] = benchmark.averageSocialScore * 1.2;
      averages['controversies'] = benchmark.averageGovernanceScore;
    }

    return averages;
  }

  private calculateRegionalAverages(regionalBenchmarks: any[]) {
    const averages: Record<string, number> = {};
    
    for (const benchmark of regionalBenchmarks) {
      averages['greenhouse_gas_emissions'] = benchmark.averageEnvironmentalScore;
      averages['carbon_footprint'] = benchmark.averageEnvironmentalScore * 0.8;
      averages['gender_pay_gap'] = benchmark.averageSocialScore;
      averages['board_gender_diversity'] = benchmark.averageSocialScore * 1.2;
      averages['controversies'] = benchmark.averageGovernanceScore;
    }

    return averages;
  }

  private getRegionFromCountry(country: string): string {
    const regionMap: Record<string, string> = {
      'US': 'North America',
      'CA': 'North America',
      'GB': 'Europe',
      'DE': 'Europe',
      'FR': 'Europe',
      'JP': 'Asia Pacific',
      'CN': 'Asia Pacific',
      'AU': 'Asia Pacific',
    };

    return regionMap[country] || 'Other';
  }

  private async getBenchmarkData(esgEnterpriseData: any, measurablData: any): Promise<BenchmarkData[]> {
    const benchmarkData: BenchmarkData[] = [];

    // Add sector benchmarks
    if (esgEnterpriseData && esgEnterpriseData.sectorBenchmarks) {
      for (const benchmark of esgEnterpriseData.sectorBenchmarks) {
        benchmarkData.push({
          id: `sector-${benchmark.sector}`,
          name: `${benchmark.sector} Sector`,
          type: 'sector',
          description: `Average PAI indicators for ${benchmark.sector} sector`,
          paiIndicators: this.createPAIIndicatorsFromBenchmark(benchmark),
          fundCount: benchmark.companies.length,
          averageAUM: 1000000000, // Placeholder
          lastUpdated: new Date().toISOString(),
          dataQuality: 0.9,
        });
      }
    }

    // Add regional benchmarks
    if (esgEnterpriseData && esgEnterpriseData.regionalBenchmarks) {
      for (const benchmark of esgEnterpriseData.regionalBenchmarks) {
        benchmarkData.push({
          id: `region-${benchmark.region}`,
          name: `${benchmark.region} Region`,
          type: 'region',
          description: `Average PAI indicators for ${benchmark.region} region`,
          paiIndicators: this.createPAIIndicatorsFromBenchmark(benchmark),
          fundCount: benchmark.companies.length,
          averageAUM: 1000000000, // Placeholder
          lastUpdated: new Date().toISOString(),
          dataQuality: 0.9,
        });
      }
    }

    // Add asset class benchmarks
    if (measurablData && measurablData.assetClassBenchmarks) {
      benchmarkData.push({
        id: 'asset-class-portfolio',
        name: 'Portfolio Asset Class',
        type: 'asset-class',
        description: 'Average PAI indicators for portfolio asset class',
        paiIndicators: this.createPAIIndicatorsFromMeasurabl(measurablData.assetClassBenchmarks),
        fundCount: measurablData.portfolios?.length || 0,
        averageAUM: 1000000000, // Placeholder
        lastUpdated: new Date().toISOString(),
        dataQuality: 0.8,
      });
    }

    return benchmarkData;
  }

  private createPAIIndicatorsFromBenchmark(benchmark: any): PAIIndicator[] {
    return [
      {
        indicator: 'greenhouse_gas_emissions',
        value: benchmark.averageEnvironmentalScore,
        unit: 'tCO2e',
        methodology: 'Sector/Regional Average',
        dataSource: 'ESG Enterprise',
        confidence: 0.9,
      },
      {
        indicator: 'carbon_footprint',
        value: benchmark.averageEnvironmentalScore * 0.8,
        unit: 'tCO2e',
        methodology: 'Sector/Regional Average',
        dataSource: 'ESG Enterprise',
        confidence: 0.85,
      },
      {
        indicator: 'gender_pay_gap',
        value: benchmark.averageSocialScore,
        unit: '%',
        methodology: 'Sector/Regional Average',
        dataSource: 'ESG Enterprise',
        confidence: 0.85,
      },
    ];
  }

  private createPAIIndicatorsFromMeasurabl(benchmarks: any): PAIIndicator[] {
    return [
      {
        indicator: 'energy_efficiency',
        value: benchmarks.energyEfficiency,
        unit: 'kWh/m²',
        methodology: 'Portfolio Average',
        dataSource: 'Measurabl',
        confidence: 0.8,
      },
      {
        indicator: 'renewable_energy',
        value: benchmarks.renewableEnergy,
        unit: '%',
        methodology: 'Portfolio Average',
        dataSource: 'Measurabl',
        confidence: 0.8,
      },
    ];
  }
}

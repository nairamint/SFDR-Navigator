import { NextApiRequest, NextApiResponse } from 'next';
import { MSCIPAIIntegration } from '../../services/msci-pai-integration';
import { MSCIService } from '../../services/msci';
import { ESGEnterpriseService } from '../../services/esg-enterprise';
import { MeasurablService } from '../../services/measurabl';
import { auditLogger } from '../../lib/supabase';

// Initialize services
const msciService = new MSCIService({
  clientId: process.env.MSCI_CLIENT_ID || '',
  clientSecret: process.env.MSCI_CLIENT_SECRET || '',
  apiUrl: process.env.MSCI_API_URL || 'https://api.msci.com',
});

const msciPAIIntegration = new MSCIPAIIntegration(msciService, {
  enableHistoricalData: true,
  enableClimateData: true,
  enableFundData: true,
});

const esgEnterpriseService = new ESGEnterpriseService();
const measurablService = new MeasurablService();

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed. Use POST.',
    });
  }

  try {
    const {
      fundData,
      tenantId,
      userId,
      options = {},
    } = req.body;

    // Validate required fields
    if (!fundData || !fundData.isin) {
      return res.status(400).json({
        success: false,
        error: 'Fund data with ISIN is required',
      });
    }

    if (!tenantId) {
      return res.status(400).json({
        success: false,
        error: 'Tenant ID is required',
      });
    }

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
    }

    console.log(`MSCI PAI Integration started for fund: ${fundData.isin}`);

    // Get MSCI PAI data (primary source)
    const msciData = await msciPAIIntegration.getMSCIPAIData(fundData);
    
    // Get ESG Enterprise data (complementary source)
    const esgEnterpriseData = await getESGEnterpriseData(fundData);
    
    // Get Measurabl data (complementary source)
    const measurablData = await getMeasurablData(fundData);

    // Calculate weighted PAI indicators using MSCI as primary source
    const weightedPAIIndicators = msciPAIIntegration.calculateWeightedPAIIndicators(
      msciData,
      fundData.holdings
    );

    // Enhance with ESG Enterprise data if available
    let enhancedIndicators = [...weightedPAIIndicators];
    if (esgEnterpriseData && esgEnterpriseData.length > 0) {
      const esgEnhancements = enhanceWithESGEnterpriseData(weightedPAIIndicators, esgEnterpriseData);
      enhancedIndicators.push(...esgEnhancements);
    }

    // Enhance with Measurabl data if available
    if (measurablData && measurablData.length > 0) {
      const measurablEnhancements = enhanceWithMeasurablData(enhancedIndicators, measurablData);
      enhancedIndicators.push(...measurablEnhancements);
    }

    // Calculate data quality
    const dataQuality = msciPAIIntegration.getDataQuality(msciData);
    const overallDataQuality = calculateOverallDataQuality(msciData, esgEnterpriseData, measurablData);

    // Calculate confidence
    const confidence = calculateConfidence(enhancedIndicators, overallDataQuality);

    // Generate historical analysis if enabled
    let historicalAnalysis;
    if (options.includeHistoricalData) {
      historicalAnalysis = generateHistoricalAnalysis(msciData);
    }

    // Generate climate analysis if enabled
    let climateAnalysis;
    if (options.includeClimateData) {
      climateAnalysis = generateClimateAnalysis(msciData);
    }

    // Generate benchmark comparison if enabled
    let benchmarkComparison;
    if (options.benchmarkMode) {
      benchmarkComparison = await generateBenchmarkComparison(
        enhancedIndicators,
        msciData,
        esgEnterpriseData,
        measurablData
      );
    }

    // Create audit trail
    const auditTrail = {
      requestId: req.headers['x-request-id'] as string,
      timestamp: new Date().toISOString(),
      fundIsin: fundData.isin,
      tenantId,
      userId,
      dataSources: getDataSources(msciData, esgEnterpriseData, measurablData),
      confidence,
      executionTime: Date.now(),
    };

    // Log audit trail
    await auditLogger.log('msci_pai_integration', auditTrail);

    // Return successful response
    return res.status(200).json({
      success: true,
      data: {
        paiIndicators: enhancedIndicators,
        historicalAnalysis,
        climateAnalysis,
        benchmarkComparison,
        dataQuality: {
          msci: dataQuality,
          esgEnterprise: esgEnterpriseData ? 0.85 : 0,
          measurabl: measurablData ? 0.8 : 0,
          overall: overallDataQuality,
        },
        auditTrail,
      },
      metadata: {
        executionTime: Date.now(),
        dataSources: getDataSources(msciData, esgEnterpriseData, measurablData),
        confidence,
        modelVersion: '2.1.0',
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('MSCI PAI Integration API error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Get ESG Enterprise data for complementary analysis
 */
async function getESGEnterpriseData(fundData: any) {
  try {
    const companyData = [];
    
    for (const holding of fundData.holdings) {
      if (holding.isin) {
        const searchResult = await esgEnterpriseService.searchCompanies({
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
async function getMeasurablData(fundData: any) {
  try {
    const portfolios = await measurablService.getPortfolios(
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
 * Enhance PAI indicators with ESG Enterprise data
 */
function enhanceWithESGEnterpriseData(
  paiIndicators: any[],
  esgEnterpriseData: any[]
): any[] {
  const enhancements = [];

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
function enhanceWithMeasurablData(
  paiIndicators: any[],
  measurablData: any[]
): any[] {
  const enhancements = [];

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
 * Generate historical analysis
 */
function generateHistoricalAnalysis(msciData: any[]) {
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
 * Generate climate analysis
 */
function generateClimateAnalysis(msciData: any[]) {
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
 * Generate benchmark comparison
 */
async function generateBenchmarkComparison(
  paiIndicators: any[],
  msciData: any[],
  esgEnterpriseData: any,
  measurablData: any
) {
  // Calculate sector averages
  const sectorAverages = calculateSectorAverages(msciData);
  
  // Calculate peer comparison
  const peerComparison = calculatePeerComparison(paiIndicators, msciData);
  
  // Perform gap analysis
  const gapAnalysis = performGapAnalysis(paiIndicators, sectorAverages);

  return {
    sectorAverage: sectorAverages,
    peerComparison,
    gapAnalysis,
  };
}

/**
 * Calculate sector averages
 */
function calculateSectorAverages(msciData: any[]) {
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
      const values = data.map((d: any) => 
        d.paiIndicators.find((p: any) => p.id === paiIndicator.id)?.value || 0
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
function calculatePeerComparison(paiIndicators: any[], msciData: any[]) {
  const peerComparison: { [indicator: string]: number } = {};

  // Calculate peer averages
  for (const paiIndicator of paiIndicators) {
    const values = msciData.map((d: any) => 
      d.paiIndicators.find((p: any) => p.id === paiIndicator.id)?.value || 0
    );
    const average = values.reduce((a, b) => a + b, 0) / values.length;
    
    peerComparison[paiIndicator.id] = average;
  }

  return peerComparison;
}

/**
 * Perform gap analysis
 */
function performGapAnalysis(
  paiIndicators: any[],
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
 * Calculate overall data quality
 */
function calculateOverallDataQuality(msciData: any[], esgEnterpriseData: any, measurablData: any) {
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
function calculateConfidence(paiIndicators: any[], dataQuality: number): number {
  if (paiIndicators.length === 0) return 0;

  const totalConfidence = paiIndicators.reduce((sum, indicator) => {
    return sum + (indicator.confidence || 0);
  }, 0);

  const averageConfidence = totalConfidence / paiIndicators.length;
  
  // Boost confidence based on data quality
  const dataQualityBoost = dataQuality * 0.1;

  return Math.min(1, averageConfidence + dataQualityBoost);
}

/**
 * Get data sources
 */
function getDataSources(msciData: any[], esgEnterpriseData: any, measurablData: any): string[] {
  const sources = [];
  
  if (msciData.length > 0) sources.push('MSCI');
  if (esgEnterpriseData) sources.push('ESG Enterprise');
  if (measurablData) sources.push('Measurabl');
  
  return sources;
}

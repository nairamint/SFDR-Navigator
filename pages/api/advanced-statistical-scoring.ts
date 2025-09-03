/**
 * Advanced Statistical Scoring API
 * 
 * Industry-leading statistical scoring models for SFDR compliance
 * Based on Big 4, RegTech, and Big Tech audit standards
 */

import { NextApiRequest, NextApiResponse } from 'next';
import { AdvancedStatisticalScoringEngine, StatisticalScoringConfig, ScoringInput } from '../../services/statistical-scoring-engine';
import { DNSHQuantitativeFramework, DNSHAssessmentConfig, DNSHInput } from '../../services/dnsh-quantitative-framework';
import { DataLineageTrackingFramework, DataLineageConfig, DataLineageInput } from '../../services/data-lineage-tracking';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { 
      operationType, 
      fundData, 
      esgData, 
      marketData, 
      regulatoryContext,
      config 
    } = req.body;

    // Validate input
    if (!fundData || !esgData || !marketData || !regulatoryContext) {
      return res.status(400).json({ 
        error: 'Missing required parameters: fundData, esgData, marketData, regulatoryContext' 
      });
    }

    // Initialize frameworks with configuration
    const statisticalConfig: StatisticalScoringConfig = {
      modelType: config?.statistical?.modelType || 'bayesian_hierarchical',
      uncertaintyQuantification: config?.statistical?.uncertaintyQuantification ?? true,
      confidenceLevel: config?.statistical?.confidenceLevel || 0.95,
      biasCorrection: config?.statistical?.biasCorrection ?? true,
      validationFramework: config?.statistical?.validationFramework || 'cross_validation',
      regulatoryCompliance: {
        esma: config?.regulatory?.esma ?? true,
        sfdr: config?.regulatory?.sfdr ?? true,
        gdpr: config?.regulatory?.gdpr ?? true,
        iso27001: config?.regulatory?.iso27001 ?? true
      }
    };

    const dnshConfig: DNSHAssessmentConfig = {
      significanceLevel: config?.dnsh?.significanceLevel || 0.05,
      harmThresholds: {
        environmental: config?.dnsh?.harmThresholds?.environmental || 0.7,
        social: config?.dnsh?.harmThresholds?.social || 0.7,
        governance: config?.dnsh?.harmThresholds?.governance || 0.8,
        overall: config?.dnsh?.harmThresholds?.overall || 0.75
      },
      statisticalMethods: {
        hypothesisTesting: config?.dnsh?.statisticalMethods?.hypothesisTesting ?? true,
        effectSizeCalculation: config?.dnsh?.statisticalMethods?.effectSizeCalculation ?? true,
        powerAnalysis: config?.dnsh?.statisticalMethods?.powerAnalysis ?? true,
        multipleTestingCorrection: config?.dnsh?.statisticalMethods?.multipleTestingCorrection ?? true
      },
      regulatoryCompliance: {
        sfdr: config?.regulatory?.sfdr ?? true,
        euTaxonomy: config?.regulatory?.euTaxonomy ?? true,
        esma: config?.regulatory?.esma ?? true,
        iso14001: config?.regulatory?.iso14001 ?? true
      }
    };

    const lineageConfig: DataLineageConfig = {
      blockchainEnabled: config?.lineage?.blockchainEnabled ?? true,
      cryptographicSigning: config?.lineage?.cryptographicSigning ?? true,
      regulatoryCompliance: {
        esma: config?.regulatory?.esma ?? true,
        sfdr: config?.regulatory?.sfdr ?? true,
        gdpr: config?.regulatory?.gdpr ?? true,
        iso27001: config?.regulatory?.iso27001 ?? true
      },
      retentionPeriod: config?.lineage?.retentionPeriod || 2555, // 7 years
      auditLevel: config?.lineage?.auditLevel || 'enterprise'
    };

    // Initialize frameworks
    const statisticalEngine = new AdvancedStatisticalScoringEngine(statisticalConfig);
    const dnshFramework = new DNSHQuantitativeFramework(dnshConfig);
    const lineageFramework = new DataLineageTrackingFramework(lineageConfig);

    // Prepare input data
    const scoringInput: ScoringInput = {
      fundData,
      esgData,
      marketData,
      regulatoryContext
    };

    const dnshInput: DNSHInput = {
      fundData,
      environmentalData: esgData.environmental,
      socialData: esgData.social,
      governanceData: esgData.governance,
      benchmarkData: marketData.benchmarkData || {
        sectorAverage: {},
        peerGroup: {},
        regulatoryThresholds: {}
      }
    };

    // Execute statistical scoring
    console.log('🔄 Executing advanced statistical scoring...');
    const statisticalScore = await statisticalEngine.calculateStatisticalScore(scoringInput);

    // Execute DNSH assessment
    console.log('🔄 Executing DNSH quantitative assessment...');
    const dnshAssessment = await dnshFramework.assessDNSH(dnshInput);

    // Create data lineage
    console.log('🔄 Creating data lineage...');
    const lineageInput: DataLineageInput = {
      operationId: `STATISTICAL_SCORING_${Date.now()}`,
      operationType: 'data_analysis',
      dataSource: 'SFDR_Navigator_Statistical_Engine',
      dataVersion: '2.0.0',
      inputData: {
        hash: await generateHash(JSON.stringify(scoringInput)),
        size: JSON.stringify(scoringInput).length,
        format: 'JSON',
        schema: { type: 'object', properties: {} }
      },
      transformationSteps: [
        {
          stepId: 'STATISTICAL_SCORING',
          stepName: 'Advanced Statistical Scoring',
          stepType: 'calculate',
          inputHash: await generateHash(JSON.stringify(scoringInput)),
          outputHash: await generateHash(JSON.stringify(statisticalScore)),
          parameters: statisticalConfig,
          executionTime: Date.now(),
          status: 'success'
        },
        {
          stepId: 'DNSH_ASSESSMENT',
          stepName: 'DNSH Quantitative Assessment',
          stepType: 'calculate',
          inputHash: await generateHash(JSON.stringify(dnshInput)),
          outputHash: await generateHash(JSON.stringify(dnshAssessment)),
          parameters: dnshConfig,
          executionTime: Date.now(),
          status: 'success'
        }
      ],
      outputData: {
        hash: await generateHash(JSON.stringify({ statisticalScore, dnshAssessment })),
        size: JSON.stringify({ statisticalScore, dnshAssessment }).length,
        format: 'JSON',
        schema: { type: 'object', properties: {} }
      },
      metadata: {
        timestamp: new Date().toISOString(),
        userId: req.headers['x-user-id'] as string || 'system',
        tenantId: req.headers['x-tenant-id'] as string || 'default',
        environment: process.env.NODE_ENV || 'development'
      }
    };

    const dataLineage = await lineageFramework.createDataLineage(lineageInput);

    // Prepare comprehensive response
    const response = {
      success: true,
      timestamp: new Date().toISOString(),
      operationId: lineageInput.operationId,
      results: {
        statisticalScoring: {
          overallScore: statisticalScore.overallScore,
          confidenceInterval: statisticalScore.confidenceInterval,
          componentScores: {
            environmental: {
              score: statisticalScore.componentScores.environmental.score,
              confidenceInterval: statisticalScore.componentScores.environmental.confidenceInterval,
              significance: statisticalScore.componentScores.environmental.significance,
              trend: statisticalScore.componentScores.environmental.trend
            },
            social: {
              score: statisticalScore.componentScores.social.score,
              confidenceInterval: statisticalScore.componentScores.social.confidenceInterval,
              significance: statisticalScore.componentScores.social.significance,
              trend: statisticalScore.componentScores.social.trend
            },
            governance: {
              score: statisticalScore.componentScores.governance.score,
              confidenceInterval: statisticalScore.componentScores.governance.confidenceInterval,
              significance: statisticalScore.componentScores.governance.significance,
              trend: statisticalScore.componentScores.governance.trend
            }
          },
          uncertaintyMetrics: statisticalScore.uncertaintyMetrics,
          biasAssessment: statisticalScore.biasAssessment,
          statisticalValidation: statisticalScore.statisticalValidation
        },
        dnshAssessment: {
          overallAssessment: {
            status: dnshAssessment.overallAssessment.status,
            confidenceLevel: dnshAssessment.overallAssessment.confidenceLevel,
            statisticalSignificance: dnshAssessment.overallAssessment.statisticalSignificance,
            effectSize: dnshAssessment.overallAssessment.effectSize
          },
          dimensionalAssessments: {
            environmental: {
              status: dnshAssessment.dimensionalAssessments.environmental.status,
              score: dnshAssessment.dimensionalAssessments.environmental.score,
              statisticalSignificance: dnshAssessment.dimensionalAssessments.environmental.statisticalSignificance,
              effectSize: dnshAssessment.dimensionalAssessments.environmental.effectSize
            },
            social: {
              status: dnshAssessment.dimensionalAssessments.social.status,
              score: dnshAssessment.dimensionalAssessments.social.score,
              statisticalSignificance: dnshAssessment.dimensionalAssessments.social.statisticalSignificance,
              effectSize: dnshAssessment.dimensionalAssessments.social.effectSize
            },
            governance: {
              status: dnshAssessment.dimensionalAssessments.governance.status,
              score: dnshAssessment.dimensionalAssessments.governance.score,
              statisticalSignificance: dnshAssessment.dimensionalAssessments.governance.statisticalSignificance,
              effectSize: dnshAssessment.dimensionalAssessments.governance.effectSize
            }
          },
          harmQuantification: dnshAssessment.harmQuantification,
          regulatoryCompliance: {
            sfdrCompliance: dnshAssessment.regulatoryCompliance.sfdrCompliance,
            taxonomyAlignment: dnshAssessment.regulatoryCompliance.taxonomyAlignment,
            esmaCompliance: dnshAssessment.regulatoryCompliance.esmaCompliance
          }
        }
      },
      dataLineage: {
        lineageId: dataLineage.lineageId,
        blockchainHash: dataLineage.blockchainHash,
        cryptographicSignature: dataLineage.cryptographicSignature,
        complianceStatus: dataLineage.complianceStatus.overallStatus,
        auditScore: dataLineage.complianceStatus.auditScore
      },
      metadata: {
        modelVersion: '2.0.0',
        frameworkVersion: '2.0.0',
        executionTime: Date.now(),
        dataSources: ['MSCI', 'ESG Enterprise', 'Measurabl'],
        regulatoryFrameworks: ['SFDR', 'EU Taxonomy', 'ESMA Guidelines'],
        statisticalMethods: ['Bayesian Hierarchical Models', 'Uncertainty Quantification', 'Bias Detection'],
        auditStandards: ['Big 4', 'RegTech', 'Big Tech']
      }
    };

    console.log('✅ Advanced statistical scoring completed successfully');
    return res.status(200).json(response);

  } catch (error) {
    console.error('❌ Error in advanced statistical scoring:', error);
    return res.status(500).json({
      success: false,
      error: 'Advanced statistical scoring failed',
      details: error.message,
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Generate hash for data integrity
 */
async function generateHash(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

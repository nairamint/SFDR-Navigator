/**
 * Cross-Source Validation API
 * 
 * Enterprise-grade API for cross-source ESG data validation across:
 * - Bloomberg ESG Data
 * - Sustainalytics ESG Risk Ratings  
 * - Refinitiv ESG Scores
 * - MSCI PAI Indicators
 * - ESG Enterprise Data
 * - Measurabl Portfolio Data
 * 
 * Features:
 * - Confidence interval calculations (Bootstrap, Parametric, Bayesian)
 * - Taxonomy alignment assessment (EU Taxonomy 2023)
 * - Explainability framework (SHAP, LIME, Integrated Gradients)
 * - Multi-source data reconciliation
 * - Statistical validation methods
 * - Quality metrics and audit trails
 * 
 * Priority: Enterprise-grade validation for SFDR compliance
 */

import { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { CrossSourceValidationFramework, ValidationResult, ConfidenceIntervalConfig, TaxonomyAlignmentConfig, ExplainabilityConfig } from '../../services/validation/cross-source-validation-framework';
import { LLMService } from '../../services/llm';
import { SHAPExplainer } from '../../services/xai/shap-explainer';

// ============================================================================
// REQUEST SCHEMAS
// ============================================================================

const ValidationRequestSchema = z.object({
  entityId: z.string().min(1, 'Entity ID is required'),
  entityType: z.enum(['company', 'fund', 'portfolio']).default('company'),
  metric: z.string().min(1, 'Metric is required'),
  sources: z.array(z.enum(['bloomberg_esg', 'sustainalytics_esg', 'refinitiv_esg', 'msci_pai', 'esg_enterprise', 'measurabl_portfolio'])).min(1, 'At least one source is required'),
  confidenceInterval: z.object({
    method: z.enum(['bootstrap', 'parametric', 'bayesian']).default('bootstrap'),
    confidenceLevel: z.number().min(0.8).max(0.99).default(0.95),
    sampleSize: z.number().min(1).optional(),
    bootstrapIterations: z.number().min(1000).max(50000).default(10000),
    priorDistribution: z.enum(['normal', 'uniform', 'beta']).optional()
  }).optional(),
  taxonomyAlignment: z.object({
    euTaxonomyVersion: z.string().default('2023'),
    environmentalObjectives: z.array(z.string()).default(['climate_mitigation', 'climate_adaptation', 'water', 'biodiversity']),
    socialObjectives: z.array(z.string()).default(['decent_work', 'adequate_housing']),
    governanceObjectives: z.array(z.string()).default(['business_ethics', 'corporate_governance']),
    minimumAlignmentThreshold: z.number().min(0).max(1).default(0.1),
    weightingScheme: z.enum(['equal', 'market_cap', 'revenue', 'custom']).default('market_cap')
  }).optional(),
  explainability: z.object({
    method: z.enum(['shap', 'lime', 'integrated_gradients', 'feature_importance']).default('shap'),
    maxFeatures: z.number().min(1).max(50).default(10),
    includeInteractions: z.boolean().default(true),
    confidenceThreshold: z.number().min(0.5).max(1).default(0.8),
    evidenceRequirements: z.array(z.string()).default(['regulatory_compliance', 'data_quality', 'methodology'])
  }).optional()
});

const BatchValidationRequestSchema = z.object({
  validations: z.array(ValidationRequestSchema).min(1).max(100),
  batchConfig: z.object({
    parallelProcessing: z.boolean().default(true),
    maxConcurrent: z.number().min(1).max(20).default(10),
    timeoutSeconds: z.number().min(30).max(300).default(120)
  }).optional()
});

// ============================================================================
// API HANDLER
// ============================================================================

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    // Validate environment variables
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({
        error: 'Configuration error',
        message: 'Required environment variables are not configured',
        timestamp: new Date().toISOString()
      });
    }

    // Initialize services
    const llmService = new LLMService({});
    const shapExplainer = new SHAPExplainer();
    const framework = new CrossSourceValidationFramework(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      llmService,
      shapExplainer
    );

    // Handle different HTTP methods
    switch (req.method) {
      case 'POST':
        return await handleValidationRequest(req, res, framework);
      
      case 'GET':
        return await handleValidationQuery(req, res, framework);
      
      default:
        return res.status(405).json({
          error: 'Method not allowed',
          message: 'Only POST and GET methods are supported',
          timestamp: new Date().toISOString()
        });
    }

  } catch (error) {
    console.error('Cross-source validation API error:', error);
    
    return res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString(),
      requestId: generateRequestId()
    });
  }
}

// ============================================================================
// REQUEST HANDLERS
// ============================================================================

async function handleValidationRequest(
  req: NextApiRequest,
  res: NextApiResponse,
  framework: CrossSourceValidationFramework
): Promise<void> {
  try {
    const body = req.body;

    // Check if this is a batch validation request
    if (body.validations && Array.isArray(body.validations)) {
      const batchRequest = BatchValidationRequestSchema.parse(body);
      const results = await processBatchValidation(batchRequest, framework);
      
      res.status(200).json({
        success: true,
        message: 'Batch validation completed successfully',
        results,
        metadata: {
          totalValidations: results.length,
          successfulValidations: results.filter(r => r.success).length,
          failedValidations: results.filter(r => !r.success).length,
          processingTime: results.reduce((sum, r) => sum + (r.processingTime || 0), 0)
        },
        timestamp: new Date().toISOString(),
        requestId: generateRequestId()
      });
    } else {
      // Single validation request
      const validationRequest = ValidationRequestSchema.parse(body);
      const result = await processSingleValidation(validationRequest, framework);
      
      res.status(200).json({
        success: true,
        message: 'Validation completed successfully',
        result,
        timestamp: new Date().toISOString(),
        requestId: generateRequestId()
      });
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Invalid request parameters',
        details: error.errors,
        timestamp: new Date().toISOString(),
        requestId: generateRequestId()
      });
    }

    throw error;
  }
}

async function handleValidationQuery(
  req: NextApiRequest,
  res: NextApiResponse,
  framework: CrossSourceValidationFramework
): Promise<void> {
  try {
    const { entityId, metric, source, limit = 10, offset = 0 } = req.query;

    if (!entityId || !metric) {
      return res.status(400).json({
        error: 'Missing required parameters',
        message: 'entityId and metric are required for validation queries',
        timestamp: new Date().toISOString(),
        requestId: generateRequestId()
      });
    }

    // Query validation results from database
    const results = await queryValidationResults(
      entityId as string,
      metric as string,
      source as string,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.status(200).json({
      success: true,
      message: 'Validation results retrieved successfully',
      results,
      metadata: {
        totalResults: results.length,
        entityId: entityId as string,
        metric: metric as string,
        source: source as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      },
      timestamp: new Date().toISOString(),
      requestId: generateRequestId()
    });

  } catch (error) {
    throw error;
  }
}

// ============================================================================
// VALIDATION PROCESSORS
// ============================================================================

async function processSingleValidation(
  request: z.infer<typeof ValidationRequestSchema>,
  framework: CrossSourceValidationFramework
): Promise<ValidationResult> {
  const startTime = Date.now();

  try {
    // Set default configurations if not provided
    const confidenceIntervalConfig: ConfidenceIntervalConfig = {
      method: request.confidenceInterval?.method || 'bootstrap',
      confidenceLevel: request.confidenceInterval?.confidenceLevel || 0.95,
      sampleSize: request.confidenceInterval?.sampleSize || 100,
      bootstrapIterations: request.confidenceInterval?.bootstrapIterations || 10000,
      priorDistribution: request.confidenceInterval?.priorDistribution
    };

    const taxonomyAlignmentConfig: TaxonomyAlignmentConfig = {
      euTaxonomyVersion: request.taxonomyAlignment?.euTaxonomyVersion || '2023',
      environmentalObjectives: request.taxonomyAlignment?.environmentalObjectives || ['climate_mitigation', 'climate_adaptation', 'water', 'biodiversity'],
      socialObjectives: request.taxonomyAlignment?.socialObjectives || ['decent_work', 'adequate_housing'],
      governanceObjectives: request.taxonomyAlignment?.governanceObjectives || ['business_ethics', 'corporate_governance'],
      minimumAlignmentThreshold: request.taxonomyAlignment?.minimumAlignmentThreshold || 0.1,
      weightingScheme: request.taxonomyAlignment?.weightingScheme || 'market_cap'
    };

    const explainabilityConfig: ExplainabilityConfig = {
      method: request.explainability?.method || 'shap',
      maxFeatures: request.explainability?.maxFeatures || 10,
      includeInteractions: request.explainability?.includeInteractions ?? true,
      confidenceThreshold: request.explainability?.confidenceThreshold || 0.8,
      evidenceRequirements: request.explainability?.evidenceRequirements || ['regulatory_compliance', 'data_quality', 'methodology']
    };

    // Perform cross-source validation
    const result = await framework.performCrossSourceValidation(
      request.entityId,
      request.metric,
      request.sources
    );

    // Add processing metadata
    const processingTime = Date.now() - startTime;
    result.auditTrail.push(`Processing completed in ${processingTime}ms`);

    return result;

  } catch (error) {
    console.error('Single validation processing error:', error);
    throw error;
  }
}

async function processBatchValidation(
  request: z.infer<typeof BatchValidationRequestSchema>,
  framework: CrossSourceValidationFramework
): Promise<Array<{ success: boolean; result?: ValidationResult; error?: string; processingTime?: number }>> {
  const { validations, batchConfig } = request;
  const { parallelProcessing = true, maxConcurrent = 10, timeoutSeconds = 120 } = batchConfig || {};

  if (parallelProcessing) {
    // Process validations in parallel with concurrency limit
    return await processValidationsParallel(validations, framework, maxConcurrent, timeoutSeconds);
  } else {
    // Process validations sequentially
    return await processValidationsSequential(validations, framework, timeoutSeconds);
  }
}

async function processValidationsParallel(
  validations: z.infer<typeof ValidationRequestSchema>[],
  framework: CrossSourceValidationFramework,
  maxConcurrent: number,
  timeoutSeconds: number
): Promise<Array<{ success: boolean; result?: ValidationResult; error?: string; processingTime?: number }>> {
  const results: Array<{ success: boolean; result?: ValidationResult; error?: string; processingTime?: number }> = [];
  
  // Process in batches to respect concurrency limit
  for (let i = 0; i < validations.length; i += maxConcurrent) {
    const batch = validations.slice(i, i + maxConcurrent);
    
    const batchPromises = batch.map(async (validation) => {
      const startTime = Date.now();
      
      try {
        const result = await Promise.race([
          processSingleValidation(validation, framework),
          new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Validation timeout')), timeoutSeconds * 1000)
          )
        ]);
        
        return {
          success: true,
          result,
          processingTime: Date.now() - startTime
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          processingTime: Date.now() - startTime
        };
      }
    });
    
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
  }
  
  return results;
}

async function processValidationsSequential(
  validations: z.infer<typeof ValidationRequestSchema>[],
  framework: CrossSourceValidationFramework,
  timeoutSeconds: number
): Promise<Array<{ success: boolean; result?: ValidationResult; error?: string; processingTime?: number }>> {
  const results: Array<{ success: boolean; result?: ValidationResult; error?: string; processingTime?: number }> = [];
  
  for (const validation of validations) {
    const startTime = Date.now();
    
    try {
      const result = await Promise.race([
        processSingleValidation(validation, framework),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Validation timeout')), timeoutSeconds * 1000)
        )
      ]);
      
      results.push({
        success: true,
        result,
        processingTime: Date.now() - startTime
      });
    } catch (error) {
      results.push({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        processingTime: Date.now() - startTime
      });
    }
  }
  
  return results;
}

// ============================================================================
// DATABASE QUERIES
// ============================================================================

async function queryValidationResults(
  entityId: string,
  metric: string,
  source?: string,
  limit: number = 10,
  offset: number = 0
): Promise<ValidationResult[]> {
  // This would query the actual database
  // For now, return mock data
  return [];
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// ============================================================================
// API DOCUMENTATION
// ============================================================================

/**
 * Cross-Source Validation API Documentation
 * 
 * POST /api/cross-source-validation
 * 
 * Single Validation Request:
 * {
 *   "entityId": "string",
 *   "entityType": "company|fund|portfolio",
 *   "metric": "string",
 *   "sources": ["bloomberg_esg", "sustainalytics_esg", "refinitiv_esg"],
 *   "confidenceInterval": {
 *     "method": "bootstrap|parametric|bayesian",
 *     "confidenceLevel": 0.95,
 *     "bootstrapIterations": 10000
 *   },
 *   "taxonomyAlignment": {
 *     "euTaxonomyVersion": "2023",
 *     "environmentalObjectives": ["climate_mitigation", "biodiversity"],
 *     "minimumAlignmentThreshold": 0.1
 *   },
 *   "explainability": {
 *     "method": "shap|lime|integrated_gradients",
 *     "maxFeatures": 10,
 *     "confidenceThreshold": 0.8
 *   }
 * }
 * 
 * Batch Validation Request:
 * {
 *   "validations": [...],
 *   "batchConfig": {
 *     "parallelProcessing": true,
 *     "maxConcurrent": 10,
 *     "timeoutSeconds": 120
 *   }
 * }
 * 
 * GET /api/cross-source-validation?entityId=string&metric=string&source=string&limit=10&offset=0
 * 
 * Response Format:
 * {
 *   "success": true,
 *   "message": "string",
 *   "result": ValidationResult,
 *   "timestamp": "ISO string",
 *   "requestId": "string"
 * }
 * 
 * ValidationResult:
 * {
 *   "id": "string",
 *   "entityId": "string",
 *   "entityType": "company|fund|portfolio",
 *   "dataSource": "string",
 *   "metric": "string",
 *   "value": number,
 *   "confidence": number,
 *   "confidenceInterval": {
 *     "lower": number,
 *     "upper": number,
 *     "level": number
 *   },
 *   "taxonomyAlignment": {
 *     "score": number,
 *     "alignment": ["string"],
 *     "confidence": number
 *   },
 *   "explainability": {
 *     "factors": [{
 *       "factor": "string",
 *       "weight": number,
 *       "impact": "positive|negative|neutral",
 *       "evidence": "string"
 *     }],
 *     "methodology": "string",
 *     "confidence": number
 *   },
 *   "crossSourceValidation": {
 *     "sources": ["string"],
 *     "agreement": number,
 *     "discrepancies": [{
 *       "source": "string",
 *       "value": number,
 *       "difference": number,
 *       "explanation": "string"
 *     }],
 *     "consensus": number
 *   },
 *   "qualityMetrics": {
 *     "dataFreshness": number,
 *     "coverage": number,
 *     "methodology": "string",
 *     "regulatoryCompliance": ["string"]
 *   },
 *   "timestamp": "ISO string",
 *   "auditTrail": ["string"]
 * }
 */

/**
 * MVP Training Pipeline API
 * 
 * Executes SFDR training pipeline with Article 9 funds dataset
 * Priority: MVP - Week 1 implementation
 */

import { NextApiRequest, NextApiResponse } from 'next';
import { MVPTrainingOrchestrator, TrainingOrchestrationConfig } from '../../services/training/mvp-training-orchestrator';
import { ModelRegistry } from '../../services/registry/model-registry';
import { LLMService, defaultLLMConfig } from '../../services/llm';
import { PAICalculationEngine } from '../../services/agents/pai-engine';
import { ESGEmbeddingsService } from '../../services/embeddings/esg-embeddings';
import { AdversarialDetector } from '../../services/safety/adversarial-detector';
import { SHAPExplainer } from '../../services/xai/shap-explainer';

// Initialize services
const modelRegistry = new ModelRegistry();
const llmService = new LLMService(defaultLLMConfig);
const paiEngine = new PAICalculationEngine();
const embeddingsService = new ESGEmbeddingsService();
const adversarialDetector = new AdversarialDetector();
const shapExplainer = new SHAPExplainer();

// Training configuration
const trainingConfig: TrainingOrchestrationConfig = {
  datasetPath: 'doc/knowledge/article9_funds_comprehensive_1500_dataset.csv',
  modelRegistryUrl: process.env.MLFLOW_TRACKING_URI || 'http://localhost:5000',
  trainingEnvironment: 'local',
  validationThresholds: {
    dataQuality: 95.0,
    modelAccuracy: 90.0,
    hallucinationRate: 0.02,
    complianceScore: 95.0
  },
  deploymentConfig: {
    autoDeploy: true,
    canaryDeployment: false,
    rollbackThreshold: 0.8
  }
};

// Initialize orchestrator
const trainingOrchestrator = new MVPTrainingOrchestrator(
  trainingConfig,
  modelRegistry,
  llmService,
  paiEngine,
  embeddingsService,
  adversarialDetector,
  shapExplainer
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { action, ...params } = req.body;

    switch (action) {
      case 'execute_pipeline':
        return await handleExecutePipeline(res);
      
      case 'get_status':
        return await handleGetStatus(res);
      
      case 'quick_validation':
        return await handleQuickValidation(res);
      
      case 'generate_report':
        return await handleGenerateReport(res, params);
      
      case 'cleanup':
        return await handleCleanup(res);
      
      default:
        return res.status(400).json({ error: 'Invalid action' });
    }
  } catch (error) {
    console.error('Training pipeline API error:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: error.message 
    });
  }
}

/**
 * Execute the complete training pipeline
 */
async function handleExecutePipeline(res: NextApiResponse) {
  console.log('🚀 Starting MVP Training Pipeline execution...');
  
  try {
    // Run quick validation first
    const validation = await trainingOrchestrator.runQuickValidation();
    
    if (!validation.datasetAvailable) {
      return res.status(400).json({ 
        error: 'Dataset not available',
        validation 
      });
    }
    
    if (!validation.modelRegistryAccessible) {
      return res.status(400).json({ 
        error: 'Model registry not accessible',
        validation 
      });
    }
    
    // Execute training pipeline
    const result = await trainingOrchestrator.executeTrainingPipeline();
    
    if (result.success) {
      console.log('✅ Training pipeline completed successfully');
      return res.status(200).json({
        success: true,
        message: 'Training pipeline completed successfully',
        result
      });
    } else {
      console.error('❌ Training pipeline failed');
      return res.status(500).json({
        success: false,
        message: 'Training pipeline failed',
        result
      });
    }
    
  } catch (error) {
    console.error('❌ Training pipeline execution error:', error);
    return res.status(500).json({
      success: false,
      error: 'Training pipeline execution failed',
      details: error.message
    });
  }
}

/**
 * Get current training pipeline status
 */
async function handleGetStatus(res: NextApiResponse) {
  try {
    const status = trainingOrchestrator.getStatus();
    
    return res.status(200).json({
      success: true,
      status
    });
    
  } catch (error) {
    console.error('❌ Get status error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to get status',
      details: error.message
    });
  }
}

/**
 * Run quick validation test
 */
async function handleQuickValidation(res: NextApiResponse) {
  try {
    const validation = await trainingOrchestrator.runQuickValidation();
    
    return res.status(200).json({
      success: true,
      validation
    });
    
  } catch (error) {
    console.error('❌ Quick validation error:', error);
    return res.status(500).json({
      success: false,
      error: 'Quick validation failed',
      details: error.message
    });
  }
}

/**
 * Generate training report
 */
async function handleGenerateReport(res: NextApiResponse, params: any) {
  try {
    const report = await trainingOrchestrator.generateTrainingReport(params.trainingResult);
    
    return res.status(200).json({
      success: true,
      report
    });
    
  } catch (error) {
    console.error('❌ Generate report error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to generate report',
      details: error.message
    });
  }
}

/**
 * Clean up training resources
 */
async function handleCleanup(res: NextApiResponse) {
  try {
    await trainingOrchestrator.cleanup();
    
    return res.status(200).json({
      success: true,
      message: 'Training resources cleaned up successfully'
    });
    
  } catch (error) {
    console.error('❌ Cleanup error:', error);
    return res.status(500).json({
      success: false,
      error: 'Cleanup failed',
      details: error.message
    });
  }
}

import { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { KnowledgeExtractionPipeline, PipelineConfig } from '../../services/knowledge-extraction/knowledge-extraction-pipeline';
import { RegulatoryAPIClient } from '../../services/knowledge-extraction/regulatory-api-client';

// Request schemas
const InitializeRequestSchema = z.object({
  sources: z.array(z.string()).default(['EUR_LEX', 'ESMA', 'ECB', 'EBA']),
  updateFrequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']).default('WEEKLY'),
  autoUpdate: z.boolean().default(true),
  notificationEmail: z.string().email().optional(),
  tenantId: z.string(),
  userId: z.string(),
});

const RunExtractionRequestSchema = z.object({
  tenantId: z.string(),
  userId: z.string(),
  forceRun: z.boolean().default(false),
});

const GetStatusRequestSchema = z.object({
  tenantId: z.string(),
  userId: z.string(),
});

const GetSourcesRequestSchema = z.object({
  tenantId: z.string(),
  userId: z.string(),
});

const CheckUpdatesRequestSchema = z.object({
  tenantId: z.string(),
  userId: z.string(),
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const startTime = Date.now();
  const requestId = `ke_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  try {
    console.log(`Knowledge extraction request started: ${requestId}`);

    // Validate request body
    const { operation, ...data } = req.body;

    if (!operation) {
      return res.status(400).json({ error: 'Operation is required' });
    }

    // Route to appropriate handler based on operation
    switch (operation) {
      case 'initialize':
        return await handleInitialize(data, res);
      case 'runExtraction':
        return await handleRunExtraction(data, res);
      case 'getStatus':
        return await handleGetStatus(data, res);
      case 'getSources':
        return await handleGetSources(data, res);
      case 'checkUpdates':
        return await handleCheckUpdates(data, res);
      case 'updateConfig':
        return await handleUpdateConfig(data, res);
      default:
        return res.status(400).json({ error: `Unknown operation: ${operation}` });
    }
  } catch (error) {
    console.error(`Knowledge extraction error: ${error}`);
    return res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
      requestId,
      duration: Date.now() - startTime,
    });
  }
}

/**
 * Initialize the knowledge extraction pipeline
 */
async function handleInitialize(data: any, res: NextApiResponse) {
  try {
    const validatedData = InitializeRequestSchema.parse(data);
    const { tenantId, userId, ...config } = validatedData;

    console.log(`Initializing knowledge extraction pipeline for tenant: ${tenantId}`);

    // Create pipeline configuration
    const pipelineConfig: PipelineConfig = {
      sources: config.sources,
      processingOptions: {
        extractEntities: true,
        extractRelationships: true,
        extractKeywords: true,
        extractReferences: true,
        language: 'en',
        confidenceThreshold: 0.7,
      },
      updateFrequency: config.updateFrequency,
      autoUpdate: config.autoUpdate,
      notificationEmail: config.notificationEmail,
    };

    // Initialize pipeline
    const pipeline = new KnowledgeExtractionPipeline(pipelineConfig);
    await pipeline.initialize();

    // Store pipeline instance (in production, use a proper state management system)
    // For now, we'll create a new instance each time

    const result = {
      success: true,
      message: 'Knowledge extraction pipeline initialized successfully',
      config: pipeline.getConfig(),
      status: pipeline.getStatus(),
      timestamp: new Date().toISOString(),
    };

    console.log(`Pipeline initialized successfully for tenant: ${tenantId}`);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Error initializing pipeline:', error);
    return res.status(400).json({
      error: 'Failed to initialize pipeline',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Run the knowledge extraction process
 */
async function handleRunExtraction(data: any, res: NextApiResponse) {
  try {
    const validatedData = RunExtractionRequestSchema.parse(data);
    const { tenantId, userId, forceRun } = validatedData;

    console.log(`Running knowledge extraction for tenant: ${tenantId}`);

    // Create pipeline with default configuration
    const pipelineConfig: PipelineConfig = {
      sources: ['EUR_LEX', 'ESMA', 'ECB', 'EBA'],
      processingOptions: {
        extractEntities: true,
        extractRelationships: true,
        extractKeywords: true,
        extractReferences: true,
        language: 'en',
        confidenceThreshold: 0.7,
      },
      updateFrequency: 'WEEKLY',
      autoUpdate: true,
    };

    const pipeline = new KnowledgeExtractionPipeline(pipelineConfig);
    await pipeline.initialize();

    // Check if pipeline is already running
    const status = pipeline.getStatus();
    if (status.isRunning && !forceRun) {
      return res.status(409).json({
        error: 'Pipeline is already running',
        status,
      });
    }

    // Run extraction
    const metrics = await pipeline.runExtraction();

    const result = {
      success: true,
      message: 'Knowledge extraction completed successfully',
      metrics,
      status: pipeline.getStatus(),
      timestamp: new Date().toISOString(),
    };

    console.log(`Extraction completed for tenant: ${tenantId}`, metrics);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Error running extraction:', error);
    return res.status(500).json({
      error: 'Failed to run extraction',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Get pipeline status
 */
async function handleGetStatus(data: any, res: NextApiResponse) {
  try {
    const validatedData = GetStatusRequestSchema.parse(data);
    const { tenantId, userId } = validatedData;

    console.log(`Getting pipeline status for tenant: ${tenantId}`);

    // Create pipeline to get status
    const pipelineConfig: PipelineConfig = {
      sources: ['EUR_LEX', 'ESMA', 'ECB', 'EBA'],
      processingOptions: {
        extractEntities: true,
        extractRelationships: true,
        extractKeywords: true,
        extractReferences: true,
        language: 'en',
        confidenceThreshold: 0.7,
      },
      updateFrequency: 'WEEKLY',
      autoUpdate: true,
    };

    const pipeline = new KnowledgeExtractionPipeline(pipelineConfig);

    const result = {
      success: true,
      status: pipeline.getStatus(),
      config: pipeline.getConfig(),
      timestamp: new Date().toISOString(),
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error getting status:', error);
    return res.status(500).json({
      error: 'Failed to get status',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Get available regulatory sources
 */
async function handleGetSources(data: any, res: NextApiResponse) {
  try {
    const validatedData = GetSourcesRequestSchema.parse(data);
    const { tenantId, userId } = validatedData;

    console.log(`Getting regulatory sources for tenant: ${tenantId}`);

    const apiClient = new RegulatoryAPIClient();
    const sources = apiClient.getSources();

    const result = {
      success: true,
      sources,
      timestamp: new Date().toISOString(),
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error getting sources:', error);
    return res.status(500).json({
      error: 'Failed to get sources',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Check for updates from regulatory sources
 */
async function handleCheckUpdates(data: any, res: NextApiResponse) {
  try {
    const validatedData = CheckUpdatesRequestSchema.parse(data);
    const { tenantId, userId } = validatedData;

    console.log(`Checking for updates for tenant: ${tenantId}`);

    const apiClient = new RegulatoryAPIClient();
    const updates = await apiClient.checkForUpdates();

    const result = {
      success: true,
      updates,
      hasUpdates: updates.some(update => update.hasUpdates),
      timestamp: new Date().toISOString(),
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error checking updates:', error);
    return res.status(500).json({
      error: 'Failed to check updates',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Update pipeline configuration
 */
async function handleUpdateConfig(data: any, res: NextApiResponse) {
  try {
    const { tenantId, userId, config } = data;

    if (!config) {
      return res.status(400).json({ error: 'Configuration is required' });
    }

    console.log(`Updating pipeline configuration for tenant: ${tenantId}`);

    // Create pipeline with updated configuration
    const pipelineConfig: PipelineConfig = {
      sources: config.sources || ['EUR_LEX', 'ESMA', 'ECB', 'EBA'],
      processingOptions: {
        extractEntities: true,
        extractRelationships: true,
        extractKeywords: true,
        extractReferences: true,
        language: 'en',
        confidenceThreshold: 0.7,
        ...config.processingOptions,
      },
      updateFrequency: config.updateFrequency || 'WEEKLY',
      autoUpdate: config.autoUpdate !== undefined ? config.autoUpdate : true,
      notificationEmail: config.notificationEmail,
    };

    const pipeline = new KnowledgeExtractionPipeline(pipelineConfig);
    pipeline.updateConfig(config);

    const result = {
      success: true,
      message: 'Pipeline configuration updated successfully',
      config: pipeline.getConfig(),
      timestamp: new Date().toISOString(),
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error updating configuration:', error);
    return res.status(500).json({
      error: 'Failed to update configuration',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

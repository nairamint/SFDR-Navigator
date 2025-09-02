import { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { MCPOrchestrator, PipelineDefinition } from '../../services/orchestrator';
import { APIResponse } from '../../types';

// Request schemas
const ExecutePipelineSchema = z.object({
  operation: z.literal('executePipeline'),
  pipeline: z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    nodes: z.array(z.object({
      id: z.string(),
      agentId: z.string(),
      name: z.string(),
      dependencies: z.array(z.string()),
      inputMapping: z.record(z.string()),
      outputMapping: z.record(z.string()),
      config: z.record(z.any()),
      timeout: z.number().optional(),
      retries: z.number().optional(),
    })),
    version: z.string(),
    createdBy: z.string(),
    createdAt: z.string(),
  }),
  input: z.record(z.any()),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const GetStatusSchema = z.object({
  operation: z.literal('getStatus'),
  executionId: z.string(),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const ListExecutionsSchema = z.object({
  operation: z.literal('listExecutions'),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
  status: z.enum(['RUNNING', 'COMPLETED', 'FAILED']).optional(),
  limit: z.number().min(1).max(100).default(20),
});

// Global orchestrator instance (in production, this would be properly managed)
let orchestrator: MCPOrchestrator | null = null;

function getOrchestrator(): MCPOrchestrator {
  if (!orchestrator) {
    orchestrator = new MCPOrchestrator({
      maxConcurrentExecutions: 10,
      maxRetries: 3,
      retryDelay: 1000,
      executionTimeout: 300000,
      auditEnabled: true,
    });
  }
  return orchestrator;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const startTime = Date.now();
  const requestId = uuidv4();

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ 
      error: 'Method not allowed',
      code: 'METHOD_NOT_ALLOWED',
      requestId 
    });
  }

  try {
    const { operation, ...requestData } = req.body;

    if (!operation) {
      return res.status(400).json({
        error: 'Operation is required',
        code: 'MISSING_OPERATION',
        requestId,
      });
    }

    let result: any;

    switch (operation) {
      case 'executePipeline': {
        const validatedData = ExecutePipelineSchema.parse(requestData);
        const { pipeline, input, tenantId, userId } = validatedData;

        console.log(`Pipeline execution started: ${pipeline.name} (${pipeline.id}) for tenant ${tenantId}`);

        result = await getOrchestrator().executePipeline(
          pipeline as PipelineDefinition,
          input,
          {
            tenantId,
            userId,
            requestId,
          }
        );
        break;
      }

      case 'getStatus': {
        const validatedData = GetStatusSchema.parse(requestData);
        const { executionId, tenantId, userId } = validatedData;

        const execution = await getOrchestrator().getExecutionStatus(executionId);
        
        if (!execution) {
          return res.status(404).json({
            error: 'Execution not found',
            code: 'EXECUTION_NOT_FOUND',
            requestId,
            executionId,
          });
        }

        result = {
          success: true,
          data: execution,
          metadata: {
            requestId,
            timestamp: new Date().toISOString(),
            executionTime: Date.now() - startTime,
          },
        };
        break;
      }

      case 'listExecutions': {
        const validatedData = ListExecutionsSchema.parse(requestData);
        const { tenantId, userId, status, limit } = validatedData;

        // Note: In a real implementation, you'd filter by tenantId
        // For now, we'll return all active executions
        const activeExecutions = getOrchestrator().getActiveExecutions();
        
        let filteredExecutions = activeExecutions;
        if (status) {
          filteredExecutions = activeExecutions.filter(exec => exec.status === status);
        }

        result = {
          success: true,
          data: {
            executions: filteredExecutions.slice(0, limit),
            total: filteredExecutions.length,
            limit,
          },
          metadata: {
            requestId,
            timestamp: new Date().toISOString(),
            executionTime: Date.now() - startTime,
          },
        };
        break;
      }

      default:
        return res.status(400).json({
          error: `Unsupported operation: ${operation}`,
          code: 'UNSUPPORTED_OPERATION',
          requestId,
          supportedOperations: [
            'executePipeline',
            'getStatus',
            'listExecutions',
          ],
        });
    }

    // Log successful response
    console.log(`Orchestrator operation completed: ${operation} in ${Date.now() - startTime}ms`);

    return res.status(200).json(result);

  } catch (error) {
    console.error('Orchestrator API error:', error);

    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid request data',
        code: 'VALIDATION_ERROR',
        details: error.errors,
        requestId,
      });
    }

    return res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
      requestId,
      timestamp: new Date().toISOString(),
    });
  }
}

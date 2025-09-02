import { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { measurablService } from '@/services/measurabl';
import { auditLogger } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

// Request validation schemas
const GetPortfoliosSchema = z.object({
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
  filters: z.record(z.any()).optional(),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const GetPortfolioSchema = z.object({
  portfolioId: z.string().min(1, 'Portfolio ID is required'),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const HealthCheckSchema = z.object({
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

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

    // Log the incoming request
    await auditLogger.log(
      requestData.tenantId || 'unknown',
      requestData.userId || 'unknown',
      'MEASURABL_API_REQUEST',
      'api_measurabl',
      {
        operation,
        requestId,
        timestamp: new Date().toISOString(),
      }
    );

    let result: any;

    switch (operation) {
      case 'getPortfolios': {
        const validatedData = GetPortfoliosSchema.parse(requestData);
        result = await measurablService.getPortfolios(
          {
            limit: validatedData.limit,
            offset: validatedData.offset,
            filters: validatedData.filters,
          },
          {
            tenantId: validatedData.tenantId,
            userId: validatedData.userId,
          }
        );
        break;
      }

      case 'getPortfolio': {
        const validatedData = GetPortfolioSchema.parse(requestData);
        result = await measurablService.getPortfolio(
          validatedData.portfolioId,
          {
            tenantId: validatedData.tenantId,
            userId: validatedData.userId,
          }
        );
        break;
      }

      case 'healthCheck': {
        const validatedData = HealthCheckSchema.parse(requestData);
        result = await measurablService.healthCheck({
          tenantId: validatedData.tenantId,
          userId: validatedData.userId,
        });
        break;
      }

      default:
        return res.status(400).json({
          error: `Unknown operation: ${operation}`,
          code: 'UNKNOWN_OPERATION',
          requestId,
        });
    }

    const executionTime = Date.now() - startTime;

    return res.status(200).json({
      success: true,
      data: result,
      metadata: {
        requestId,
        operation,
        executionTime,
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error: any) {
    console.error('Measurabl API error:', error);
    
    const executionTime = Date.now() - startTime;

    // Handle validation errors
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
        code: 'VALIDATION_ERROR',
        metadata: {
          requestId,
          operation: req.body.operation,
          executionTime,
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Handle Measurabl service errors
    if (error.success === false) {
      return res.status(500).json({
        success: false,
        error: error.error,
        code: error.code,
        details: error.details,
        metadata: {
          requestId,
          operation: req.body.operation,
          executionTime,
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Handle generic errors
    return res.status(500).json({
      success: false,
      error: error.message || 'Unknown error occurred',
      code: 'INTERNAL_ERROR',
      metadata: {
        requestId,
        operation: req.body.operation,
        executionTime,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

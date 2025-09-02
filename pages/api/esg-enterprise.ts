import { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { esgEnterpriseService } from '@/services/esg-enterprise';
import { auditLogger } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

// Request validation schemas
const SearchCompaniesSchema = z.object({
  q: z.string().min(1, 'Search query is required'),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
  filters: z.record(z.any()).optional(),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const GetCompanyESGDataSchema = z.object({
  companyId: z.string().min(1, 'Company ID is required'),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const GetBulkESGScoresSchema = z.object({
  companyIds: z.array(z.string().min(1)).min(1).max(100, 'Maximum 100 company IDs allowed'),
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
      'ESG_ENTERPRISE_API_REQUEST',
      'api_esg_enterprise',
      {
        operation,
        requestId,
        timestamp: new Date().toISOString(),
      }
    );

    let result: any;

    switch (operation) {
      case 'searchCompanies': {
        const validatedData = SearchCompaniesSchema.parse(requestData);
        result = await esgEnterpriseService.searchCompanies(
          {
            q: validatedData.q,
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

      case 'getCompanyESGData': {
        const validatedData = GetCompanyESGDataSchema.parse(requestData);
        result = await esgEnterpriseService.getCompanyESGData(
          validatedData.companyId,
          {
            tenantId: validatedData.tenantId,
            userId: validatedData.userId,
          }
        );
        break;
      }

      case 'getBulkESGScores': {
        const validatedData = GetBulkESGScoresSchema.parse(requestData);
        result = await esgEnterpriseService.getBulkESGScores(
          validatedData.companyIds,
          {
            tenantId: validatedData.tenantId,
            userId: validatedData.userId,
          }
        );
        break;
      }

      case 'healthCheck': {
        const validatedData = HealthCheckSchema.parse(requestData);
        result = await esgEnterpriseService.healthCheck();
        break;
      }

      default:
        return res.status(400).json({
          error: `Unknown operation: ${operation}`,
          code: 'UNKNOWN_OPERATION',
          requestId,
        });
    }

    const responseTime = Date.now() - startTime;

    // Log successful response
    await auditLogger.log(
      requestData.tenantId || 'unknown',
      requestData.userId || 'unknown',
      'ESG_ENTERPRISE_API_SUCCESS',
      'api_esg_enterprise',
      {
        operation,
        requestId,
        responseTime,
        timestamp: new Date().toISOString(),
      }
    );

    return res.status(200).json({
      success: true,
      data: result,
      requestId,
      responseTime,
      timestamp: new Date().toISOString(),
    });

  } catch (error: any) {
    const responseTime = Date.now() - startTime;

    // Log error
    await auditLogger.log(
      req.body?.tenantId || 'unknown',
      req.body?.userId || 'unknown',
      'ESG_ENTERPRISE_API_ERROR',
      'api_esg_enterprise',
      {
        operation: req.body?.operation || 'unknown',
        requestId,
        error: error.message || 'Unknown error',
        responseTime,
        timestamp: new Date().toISOString(),
      }
    );

    if (error.code === 'VALIDATION_ERROR') {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
        code: 'VALIDATION_ERROR',
        requestId,
        responseTime,
        timestamp: new Date().toISOString(),
      });
    }

    if (error.code === 'UNKNOWN_ERROR') {
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        requestId,
        responseTime,
        timestamp: new Date().toISOString(),
      });
    }

    return res.status(500).json({
      success: false,
      error: error.message || 'Unknown error occurred',
      code: error.code || 'UNKNOWN_ERROR',
      requestId,
      responseTime,
      timestamp: new Date().toISOString(),
    });
  }
}

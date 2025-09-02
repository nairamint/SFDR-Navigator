import { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { msciService } from '@/services/msci';
import { auditLogger } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

// Request validation schemas
const GetESGDataSchema = z.object({
  isin: z.string().min(1, 'ISIN is required'),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const SearchCompaniesSchema = z.object({
  isin: z.string().optional(),
  ticker: z.string().optional(),
  companyName: z.string().optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const GetPAIIndicatorsSchema = z.object({
  isin: z.string().min(1, 'ISIN is required'),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const GetTaxonomyAlignmentSchema = z.object({
  isin: z.string().min(1, 'ISIN is required'),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const BulkESGDataSchema = z.object({
  isins: z.array(z.string().min(1)).min(1).max(100, 'Maximum 100 ISINs allowed'),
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
      'MSCI_API_REQUEST',
      'api_msci',
      {
        operation,
        requestId,
        timestamp: new Date().toISOString(),
      }
    );

    let result: any;

    switch (operation) {
      case 'getESGData': {
        const validatedData = GetESGDataSchema.parse(requestData);
        result = await msciService.getESGData(validatedData.isin, {
          tenantId: validatedData.tenantId,
          userId: validatedData.userId,
        });
        break;
      }

      case 'searchCompanies': {
        const validatedData = SearchCompaniesSchema.parse(requestData);
        const { tenantId, userId, ...searchParams } = validatedData;
        result = await msciService.searchCompanies(searchParams, {
          tenantId,
          userId,
        });
        break;
      }

      case 'getPAIIndicators': {
        const validatedData = GetPAIIndicatorsSchema.parse(requestData);
        result = await msciService.getPAIIndicators(validatedData.isin, {
          tenantId: validatedData.tenantId,
          userId: validatedData.userId,
        });
        break;
      }

      case 'getTaxonomyAlignment': {
        const validatedData = GetTaxonomyAlignmentSchema.parse(requestData);
        result = await msciService.getTaxonomyAlignment(validatedData.isin, {
          tenantId: validatedData.tenantId,
          userId: validatedData.userId,
        });
        break;
      }

      case 'getBulkESGData': {
        const validatedData = BulkESGDataSchema.parse(requestData);
        result = await msciService.getBulkESGData(validatedData.isins, {
          tenantId: validatedData.tenantId,
          userId: validatedData.userId,
        });
        break;
      }

      default:
        return res.status(400).json({
          error: `Unsupported operation: ${operation}`,
          code: 'UNSUPPORTED_OPERATION',
          requestId,
          supportedOperations: [
            'getESGData',
            'searchCompanies', 
            'getPAIIndicators',
            'getTaxonomyAlignment',
            'getBulkESGData',
          ],
        });
    }

    // Log successful response
    await auditLogger.log(
      requestData.tenantId || 'unknown',
      requestData.userId || 'unknown',
      'MSCI_API_SUCCESS',
      'api_msci',
      {
        operation,
        requestId,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }
    );

    return res.status(200).json({
      success: true,
      data: result,
      requestId,
      duration: Date.now() - startTime,
    });

  } catch (error) {
    console.error('MSCI API error:', error);

    let statusCode = 500;
    let errorMessage = 'Internal server error';
    let errorCode = 'INTERNAL_ERROR';

    if (error instanceof z.ZodError) {
      statusCode = 400;
      errorMessage = 'Validation error';
      errorCode = 'VALIDATION_ERROR';
    } else if (error && typeof error === 'object' && 'code' in error) {
      // Handle SFDRError
      const sfdrError = error as any;
      errorMessage = sfdrError.message || 'Unknown error';
      errorCode = sfdrError.code || 'UNKNOWN_ERROR';
      
      // Map error codes to appropriate status codes
      if (errorCode.includes('AUTHENTICATION') || errorCode.includes('UNAUTHORIZED')) {
        statusCode = 401;
      } else if (errorCode.includes('RATE_LIMIT') || errorCode.includes('THROTTLED')) {
        statusCode = 429;
      } else if (errorCode.includes('NOT_FOUND')) {
        statusCode = 404;
      } else if (errorCode.includes('VALIDATION')) {
        statusCode = 400;
      }
    }

    // Log error for audit
    await auditLogger.log(
      req.body?.tenantId || 'unknown',
      req.body?.userId || 'unknown',
      'MSCI_API_ERROR',
      'api_msci',
      {
        operation: req.body?.operation || 'unknown',
        requestId,
        error: errorMessage,
        errorCode,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }
    );

    return res.status(statusCode).json({
      success: false,
      error: errorMessage,
      code: errorCode,
      requestId,
      duration: Date.now() - startTime,
      ...(error instanceof z.ZodError && {
        validationErrors: error.errors,
      }),
    });
  }
}

import { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { esgiService } from '@/services/esgi';
import { auditLogger } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

// Request validation schemas
const GetEvidenceSchema = z.object({
  lei: z.string().min(1, 'LEI is required'),
  dataPoint: z.string().min(1, 'Data point is required'),
  year: z.string().min(1, 'Year is required'),
  documentName: z.string().min(1, 'Document name is required'),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const GetEvidenceByUrlSchema = z.object({
  url: z.string().url('Valid URL is required'),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const GetCompanyAvailableDataSchema = z.object({
  leis: z.array(z.string().min(1)).min(1, 'At least one LEI is required'),
  tenantId: z.string().uuid('Valid tenant ID is required'),
  userId: z.string().uuid('Valid user ID is required'),
});

const GetCompanyAccessDataSchema = z.object({
  requests: z.array(z.object({
    lei: z.string().min(1, 'LEI is required'),
    returnEvidence: z.boolean(),
    dataElements: z.array(z.object({
      name: z.string().min(1, 'Data element name is required'),
      period: z.string().min(1, 'Period is required'),
    })).min(1, 'At least one data element is required'),
  })).min(1, 'At least one request is required'),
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
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const startTime = Date.now();
  const requestId = uuidv4();

  try {
    const { operation, ...requestData } = req.body;

    if (!operation) {
      return res.status(400).json({
        error: 'Operation is required',
        code: 'MISSING_OPERATION',
        requestId,
        supportedOperations: [
          'getEvidence',
          'getEvidenceByUrl',
          'getCompanyAvailableData',
          'getCompanyAccessData',
          'healthCheck',
        ],
      });
    }

    // Log the request
    await auditLogger.log(
      requestData.tenantId,
      requestData.userId,
      'ESGI_API_REQUEST',
      'esgi_api',
      {
        operation,
        requestId,
        timestamp: new Date().toISOString(),
      }
    );

    let result: any;

    switch (operation) {
      case 'getEvidence': {
        const validatedData = GetEvidenceSchema.parse(requestData);
        const { tenantId, userId, ...evidenceParams } = validatedData;
        result = await esgiService.getEvidence(evidenceParams, {
          tenantId,
          userId,
        });
        break;
      }

      case 'getEvidenceByUrl': {
        const validatedData = GetEvidenceByUrlSchema.parse(requestData);
        const { tenantId, userId, url } = validatedData;
        result = await esgiService.getEvidenceByUrl(url, {
          tenantId,
          userId,
        });
        break;
      }

      case 'getCompanyAvailableData': {
        const validatedData = GetCompanyAvailableDataSchema.parse(requestData);
        const { tenantId, userId, leis } = validatedData;
        result = await esgiService.getCompanyAvailableData(leis, {
          tenantId,
          userId,
        });
        break;
      }

      case 'getCompanyAccessData': {
        const validatedData = GetCompanyAccessDataSchema.parse(requestData);
        const { tenantId, userId, requests } = validatedData;
        result = await esgiService.getCompanyAccessData(requests, {
          tenantId,
          userId,
        });
        break;
      }

      case 'healthCheck': {
        const validatedData = HealthCheckSchema.parse(requestData);
        const { tenantId, userId } = validatedData;
        result = await esgiService.healthCheck();
        break;
      }

      default:
        return res.status(400).json({
          error: `Unsupported operation: ${operation}`,
          code: 'UNSUPPORTED_OPERATION',
          requestId,
          supportedOperations: [
            'getEvidence',
            'getEvidenceByUrl',
            'getCompanyAvailableData',
            'getCompanyAccessData',
            'healthCheck',
          ],
        });
    }

    // Log successful response
    await auditLogger.log(
      requestData.tenantId,
      requestData.userId,
      'ESGI_API_SUCCESS',
      'esgi_api',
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
      metadata: {
        requestId,
        operation,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('ESGi API error:', error);

    // Log error
    await auditLogger.log(
      req.body?.tenantId || 'unknown',
      req.body?.userId || 'unknown',
      'ESGI_API_ERROR',
      'esgi_api',
      {
        operation: req.body?.operation,
        requestId,
        error: error.message || 'Unknown error',
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }
    );

    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error',
      code: error.code || 'INTERNAL_ERROR',
      requestId,
      metadata: {
        operation: req.body?.operation,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

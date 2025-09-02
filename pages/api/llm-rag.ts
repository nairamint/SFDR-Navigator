import { NextApiRequest, NextApiResponse } from 'next';
import { llmService } from '@/services/llm';
import { vectorDbService } from '@/services/vector-db';
import { supabaseAdmin, auditLogger, performanceMonitor } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';

// Request validation schema
const RAGRequestSchema = z.object({
  query: z.string().min(1).max(10000),
  isin: z.string().optional(),
  documentUrl: z.string().url().optional(),
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  options: z.object({
    maxResults: z.number().min(1).max(50).default(10),
    confidenceThreshold: z.number().min(0).max(1).default(0.7),
    temperature: z.number().min(0).max(2).default(0.1),
    maxTokens: z.number().min(1).max(8000).default(4000),
  }).optional(),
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
  performanceMonitor.startQuery(requestId);

  try {
    // Validate request
    const validatedData = RAGRequestSchema.parse(req.body);
    const { query, isin, documentUrl, tenantId, userId, options } = validatedData;

    // Set default options
    const ragOptions = {
      maxResults: 10,
      confidenceThreshold: 0.7,
      temperature: 0.1,
      maxTokens: 4000,
      ...options,
    };

    console.log(`RAG request started: ${requestId} for tenant ${tenantId}`);

    // Step 1: Document Processing (if document URL provided)
    let documentId: string | undefined;
    if (documentUrl) {
      documentId = await processDocument(documentUrl, isin, tenantId, userId);
    }

    // Step 2: Vector Search (200ms target)
    const searchStartTime = Date.now();
    const searchResults = await vectorDbService.searchDocuments(
      query,
      tenantId,
      {
        limit: ragOptions.maxResults,
        threshold: ragOptions.confidenceThreshold,
        filters: isin ? { isin } : {},
      }
    );
    const searchDuration = Date.now() - searchStartTime;

    // Log search performance
    if (searchDuration > 200) {
      console.warn(`Vector search exceeded 200ms target: ${searchDuration}ms`);
    } else {
      console.log(`Vector search completed in ${searchDuration}ms`);
    }

    // Step 3: Convert search results to MCP evidence format
    const evidence = searchResults.map((result, index) => ({
      tokenSpan: [index * 100, (index + 1) * 100] as [number, number],
      evidencePointer: result.content.substring(0, 200),
      confidence: result.score,
      sourceDocument: result.metadata?.source || 'unknown',
      extractionMethod: 'vector_search',
    }));

    // Step 4: LLM Generation with evidence
    const llmStartTime = Date.now();
    const llmResponse = await llmService.generateResponse(
      query,
      {
        tenantId,
        userId,
        evidence,
        retrievalSnapshotId: requestId,
      },
      {
        temperature: ragOptions.temperature,
        maxTokens: ragOptions.maxTokens,
      }
    );
    const llmDuration = Date.now() - llmStartTime;

    // Step 5: Build comprehensive response
    const response = {
      success: true,
      data: {
        query,
        response: llmResponse.content,
        evidence: evidence,
        searchResults: searchResults.map(result => ({
          id: result.id,
          score: result.score,
          content: result.content.substring(0, 500), // Truncate for response
          metadata: result.metadata,
        })),
        provenance: llmResponse.provenance,
        performance: {
          totalTime: Date.now() - startTime,
          searchTime: searchDuration,
          llmTime: llmDuration,
          requestId,
        },
      },
      metadata: {
        requestId,
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - startTime,
        provenance: llmResponse.provenance,
      },
    };

    // Log successful completion
    const totalDuration = performanceMonitor.endQuery(requestId);
    console.log(`RAG request completed in ${totalDuration}ms`);

    // Audit logging
    await auditLogger.log(
      tenantId,
      userId,
      'RAG_REQUEST_COMPLETED',
      'llm_rag_api',
      {
        requestId,
        query: query.substring(0, 200),
        searchResultsCount: searchResults.length,
        evidenceCount: evidence.length,
        totalDuration,
        searchDuration,
        llmDuration,
      },
      req.headers['x-forwarded-for'] as string || req.socket.remoteAddress,
      req.headers['user-agent']
    );

    return res.status(200).json(response);

  } catch (error) {
    const totalDuration = performanceMonitor.endQuery(requestId);
    console.error('RAG request failed:', error);

    // Log error for audit
    const errorDetails = {
      requestId,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      totalDuration,
    };

    // Try to get tenant/user info from request if available
    let tenantId = 'unknown';
    let userId = 'unknown';
    
    try {
      const body = JSON.parse(req.body || '{}');
      tenantId = body.tenantId || 'unknown';
      userId = body.userId || 'unknown';
    } catch (e) {
      // Ignore parsing errors
    }

    await auditLogger.log(
      tenantId,
      userId,
      'RAG_REQUEST_FAILED',
      'llm_rag_api',
      errorDetails,
      req.headers['x-forwarded-for'] as string || req.socket.remoteAddress,
      req.headers['user-agent']
    );

    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error',
      metadata: {
        requestId,
        timestamp: new Date().toISOString(),
        executionTime: totalDuration,
      },
    });
  }
}

/**
 * Process document and store in vector database
 */
async function processDocument(
  documentUrl: string,
  isin: string | undefined,
  tenantId: string,
  userId: string
): Promise<string> {
  const documentId = uuidv4();
  
  try {
    // Download and extract text from document
    const content = await extractDocumentContent(documentUrl);
    
    // Store in vector database
    await vectorDbService.storeDocument(
      {
        id: documentId,
        content,
        metadata: {
          source: documentUrl,
          type: 'fund_document',
          isin,
          tenantId,
          timestamp: new Date().toISOString(),
          tags: ['sfdr', 'fund', 'document'],
        },
      },
      tenantId
    );

    // Log document processing
    await auditLogger.log(
      tenantId,
      userId,
      'DOCUMENT_PROCESSED',
      'llm_rag_api',
      {
        documentId,
        documentUrl,
        isin,
        contentLength: content.length,
      }
    );

    return documentId;

  } catch (error) {
    console.error('Document processing failed:', error);
    throw new Error(`Failed to process document: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Extract text content from document URL
 */
async function extractDocumentContent(documentUrl: string): Promise<string> {
  try {
    const response = await fetch(documentUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch document: ${response.status} ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type') || '';
    const buffer = await response.arrayBuffer();

    if (contentType.includes('pdf')) {
      return await extractPDFContent(buffer);
    } else if (contentType.includes('word') || contentType.includes('docx')) {
      return await extractWordContent(buffer);
    } else if (contentType.includes('text') || contentType.includes('html')) {
      return await extractTextContent(buffer);
    } else {
      throw new Error(`Unsupported content type: ${contentType}`);
    }

  } catch (error) {
    console.error('Document extraction failed:', error);
    throw error;
  }
}

/**
 * Extract text from PDF buffer
 */
async function extractPDFContent(buffer: ArrayBuffer): Promise<string> {
  const pdfParse = require('pdf-parse');
  const data = new Uint8Array(buffer);
  const result = await pdfParse(data);
  return result.text;
}

/**
 * Extract text from Word document buffer
 */
async function extractWordContent(buffer: ArrayBuffer): Promise<string> {
  const mammoth = require('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

/**
 * Extract text from text/HTML buffer
 */
async function extractTextContent(buffer: ArrayBuffer): Promise<string> {
  const decoder = new TextDecoder('utf-8');
  return decoder.decode(buffer);
}

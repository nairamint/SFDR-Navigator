import { NextApiRequest, NextApiResponse } from 'next';
import { EnhancedMCPOrchestrator } from '../../services/enhanced-orchestrator';
import { auditLogger } from '../../lib/supabase';

// Initialize enhanced orchestrator
const enhancedOrchestrator = new EnhancedMCPOrchestrator(
  {
    maxConcurrentExecutions: 10,
    maxRetries: 3,
    retryDelay: 1000,
    executionTimeout: 300000, // 5 minutes
    auditEnabled: true,
    enableESGi: false, // Disabled by default until API is restored
    defaultBenchmarkTypes: ['sector', 'region', 'asset-class'],
    dataQualityThreshold: 0.7,
  },
  auditLogger
);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed. Use POST.',
    });
  }

  try {
    const {
      fundData,
      tenantId,
      userId,
      options = {},
    } = req.body;

    // Validate required fields
    if (!fundData || !fundData.isin) {
      return res.status(400).json({
        success: false,
        error: 'Fund data with ISIN is required',
      });
    }

    if (!tenantId) {
      return res.status(400).json({
        success: false,
        error: 'Tenant ID is required',
      });
    }

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
    }

    // Execute enhanced PAI calculation
    const result = await enhancedOrchestrator.executeEnhancedPAICalculation(
      fundData,
      {
        tenantId,
        userId,
        requestId: req.headers['x-request-id'] as string,
        options: {
          useESGi: options.useESGi || false,
          benchmarkMode: options.benchmarkMode || false,
          dataSources: options.dataSources || ['esg-enterprise', 'measurabl'],
        },
      }
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: 'Enhanced PAI calculation failed',
        details: result.data,
      });
    }

    // Return successful response
    return res.status(200).json({
      success: true,
      data: {
        paiCalculation: result.data.paiCalculation,
        benchmarkAnalysis: result.data.benchmarkAnalysis,
        dataQuality: result.data.dataQuality,
        recommendations: result.data.recommendations,
        auditTrail: result.data.auditTrail,
      },
      metadata: {
        executionTime: result.metadata.executionTime,
        dataSources: result.metadata.dataSources,
        confidence: result.metadata.confidence,
        modelVersion: result.metadata.modelVersion,
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Enhanced PAI API error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message,
    });
  }
}

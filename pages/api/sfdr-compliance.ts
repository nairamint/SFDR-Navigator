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
      complianceLevel = 'comprehensive', // basic, comprehensive, enterprise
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

    // Validate compliance level
    const validComplianceLevels = ['basic', 'comprehensive', 'enterprise'];
    if (!validComplianceLevels.includes(complianceLevel)) {
      return res.status(400).json({
        success: false,
        error: `Invalid compliance level. Must be one of: ${validComplianceLevels.join(', ')}`,
      });
    }

    // Execute SFDR compliance pipeline
    const result = await enhancedOrchestrator.executeSFDRCompliancePipeline(
      fundData,
      {
        tenantId,
        userId,
        requestId: req.headers['x-request-id'] as string,
        complianceLevel: complianceLevel as 'basic' | 'comprehensive' | 'enterprise',
      }
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: 'SFDR compliance pipeline failed',
        details: result.data,
      });
    }

    // Generate compliance summary
    const complianceSummary = generateComplianceSummary(result, complianceLevel);

    // Return successful response
    return res.status(200).json({
      success: true,
      data: {
        paiCalculation: result.data.paiCalculation,
        benchmarkAnalysis: result.data.benchmarkAnalysis,
        complianceChecks: result.data.complianceChecks,
        regulatoryReport: result.data.regulatoryReport,
        dataQuality: result.data.dataQuality,
        recommendations: result.data.recommendations,
        auditTrail: result.data.auditTrail,
        complianceSummary,
      },
      metadata: {
        executionTime: result.metadata.executionTime,
        dataSources: result.metadata.dataSources,
        confidence: result.metadata.confidence,
        modelVersion: result.metadata.modelVersion,
        complianceLevel,
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('SFDR Compliance API error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message,
    });
  }
}

/**
 * Generate compliance summary based on results and compliance level
 */
function generateComplianceSummary(result: any, complianceLevel: string) {
  const summary = {
    overallCompliance: 'COMPLIANT',
    complianceScore: 0,
    riskLevel: 'LOW',
    keyFindings: [] as string[],
    requiredActions: [] as string[],
    nextReviewDate: '',
  };

  // Calculate compliance score based on PAI indicators
  if (result.data.paiCalculation?.paiIndicators) {
    const paiIndicators = result.data.paiCalculation.paiIndicators;
    const validIndicators = paiIndicators.filter((ind: any) => ind.confidence >= 0.7);
    
    if (validIndicators.length > 0) {
      summary.complianceScore = validIndicators.reduce((sum: number, ind: any) => {
        return sum + (ind.confidence || 0);
      }, 0) / validIndicators.length;
    }
  }

  // Assess risk level based on benchmark analysis
  if (result.data.benchmarkAnalysis?.data?.summary?.overallParityScore) {
    const parityScore = result.data.benchmarkAnalysis.data.summary.overallParityScore;
    
    if (parityScore < 0.6) {
      summary.riskLevel = 'HIGH';
      summary.overallCompliance = 'NON_COMPLIANT';
      summary.keyFindings.push('Significant gaps identified compared to benchmarks');
    } else if (parityScore < 0.8) {
      summary.riskLevel = 'MEDIUM';
      summary.keyFindings.push('Moderate gaps identified compared to benchmarks');
    }
  }

  // Add compliance level specific findings
  switch (complianceLevel) {
    case 'basic':
      summary.keyFindings.push('Basic SFDR compliance assessment completed');
      summary.requiredActions.push('Consider upgrading to comprehensive assessment for detailed analysis');
      break;
      
    case 'comprehensive':
      summary.keyFindings.push('Comprehensive SFDR compliance assessment completed');
      if (result.data.benchmarkAnalysis) {
        summary.keyFindings.push('Benchmark analysis completed with gap identification');
      }
      summary.requiredActions.push('Review and implement recommendations to improve compliance');
      break;
      
    case 'enterprise':
      summary.keyFindings.push('Enterprise-level SFDR compliance assessment completed');
      summary.keyFindings.push('Regulatory reporting generated');
      if (result.data.regulatoryReport) {
        summary.keyFindings.push('Regulatory report ready for submission');
      }
      summary.requiredActions.push('Submit regulatory report and implement improvement plan');
      break;
  }

  // Add data quality findings
  if (result.data.dataQuality?.overall < 0.8) {
    summary.keyFindings.push('Data quality below optimal threshold');
    summary.requiredActions.push('Improve data quality for better compliance assessment');
  }

  // Add recommendations as required actions
  if (result.data.recommendations) {
    const highPriorityRecs = result.data.recommendations
      .filter((rec: any) => rec.priority === 'high')
      .slice(0, 3); // Top 3 high priority recommendations
    
    highPriorityRecs.forEach((rec: any) => {
      summary.requiredActions.push(rec.action);
    });
  }

  // Set next review date (3 months for basic, 6 months for comprehensive, 12 months for enterprise)
  const nextReviewMonths = complianceLevel === 'basic' ? 3 : complianceLevel === 'comprehensive' ? 6 : 12;
  const nextReviewDate = new Date();
  nextReviewDate.setMonth(nextReviewDate.getMonth() + nextReviewMonths);
  summary.nextReviewDate = nextReviewDate.toISOString();

  return summary;
}

/**
 * Critical Success Factors API Endpoint
 * 
 * Provides REST API access to the Critical Success Factors Orchestrator
 * Implements both evidence provenance and quantitative validation workflows
 */

import { NextApiRequest, NextApiResponse } from 'next';
import { CriticalSuccessFactorsOrchestrator, CriticalSuccessFactorsConfig } from '../../services/critical-success-factors-orchestrator';
import { Fund } from '../../types';

// Configuration for the Critical Success Factors services
const config: CriticalSuccessFactorsConfig = {
  evidenceProvenance: {
    blockchainEnabled: process.env.BLOCKCHAIN_ENABLED === 'true',
    cryptographicSigning: true,
    regulatoryCompliance: {
      esma: true,
      sfdr: true,
      gdpr: true,
      iso27001: true
    },
    humanReviewRequired: true,
    auditLevel: 'enterprise',
    retentionPeriod: 2555 // 7 years
  },
  quantitativeValidation: {
    modelType: 'regulatory_compliant',
    uncertaintyQuantification: true,
    confidenceLevel: 0.95,
    biasCorrection: true,
    validationFramework: 'regulatory_benchmark',
    externalDataSources: [
      {
        sourceId: 'MSCI',
        sourceName: 'MSCI ESG Research',
        sourceType: 'MSCI',
        apiEndpoint: process.env.MSCI_API_ENDPOINT || '',
        apiKey: process.env.MSCI_API_KEY || '',
        dataFreshness: 30,
        coverageThreshold: 0.8,
        qualityScore: 0.9,
        lastValidation: new Date().toISOString(),
        validationStatus: 'VALIDATED'
      },
      {
        sourceId: 'ESG_ENTERPRISE',
        sourceName: 'ESG Enterprise',
        sourceType: 'ESG_ENTERPRISE',
        apiEndpoint: process.env.ESG_ENTERPRISE_API_ENDPOINT || '',
        apiKey: process.env.ESG_ENTERPRISE_API_KEY || '',
        dataFreshness: 45,
        coverageThreshold: 0.7,
        qualityScore: 0.8,
        lastValidation: new Date().toISOString(),
        validationStatus: 'VALIDATED'
      },
      {
        sourceId: 'MEASURABL',
        sourceName: 'Measurabl',
        sourceType: 'MEASURABL',
        apiEndpoint: process.env.MEASURABL_API_ENDPOINT || '',
        apiKey: process.env.MEASURABL_API_KEY || '',
        dataFreshness: 60,
        coverageThreshold: 0.6,
        qualityScore: 0.7,
        lastValidation: new Date().toISOString(),
        validationStatus: 'VALIDATED'
      }
    ],
    regulatoryCompliance: {
      esma: true,
      sfdr: true,
      gdpr: true,
      iso27001: true
    }
  },
  regulatoryCompliance: {
    esma: true,
    sfdr: true,
    gdpr: true,
    iso27001: true
  },
  workflowSettings: {
    autoHumanReview: true,
    escalationThreshold: 0.6,
    complianceThreshold: 0.8,
    auditLevel: 'enterprise'
  }
};

// Initialize the orchestrator
const orchestrator = new CriticalSuccessFactorsOrchestrator(config);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    // Handle preflight request
    if (req.method === 'OPTIONS') {
      res.status(200).end();
      return;
    }

    const { method, query, body } = req;

    switch (method) {
      case 'POST':
        await handlePostRequest(req, res);
        break;
      
      case 'GET':
        await handleGetRequest(req, res);
        break;
      
      default:
        res.setHeader('Allow', ['GET', 'POST']);
        res.status(405).json({ error: `Method ${method} Not Allowed` });
    }
  } catch (error) {
    console.error('Critical Success Factors API Error:', error);
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Handle POST requests for workflow initiation and management
 */
async function handlePostRequest(req: NextApiRequest, res: NextApiResponse) {
  const { action, ...data } = req.body;

  switch (action) {
    case 'initiate_workflow':
      await handleInitiateWorkflow(req, res, data);
      break;
    
    case 'generate_report':
      await handleGenerateReport(req, res, data);
      break;
    
    case 'sync_data_sources':
      await handleSyncDataSources(req, res);
      break;
    
    default:
      res.status(400).json({ 
        error: 'Invalid action',
        message: `Unknown action: ${action}`,
        validActions: ['initiate_workflow', 'generate_report', 'sync_data_sources']
      });
  }
}

/**
 * Handle GET requests for workflow status and statistics
 */
async function handleGetRequest(req: NextApiRequest, res: NextApiResponse) {
  const { action, workflowId, fundId } = query;

  switch (action) {
    case 'workflow_status':
      await handleGetWorkflowStatus(req, res, workflowId as string);
      break;
    
    case 'fund_workflows':
      await handleGetFundWorkflows(req, res, fundId as string);
      break;
    
    case 'compliance_statistics':
      await handleGetComplianceStatistics(req, res);
      break;
    
    case 'data_quality_report':
      await handleGetDataQualityReport(req, res);
      break;
    
    default:
      res.status(400).json({ 
        error: 'Invalid action',
        message: `Unknown action: ${action}`,
        validActions: ['workflow_status', 'fund_workflows', 'compliance_statistics', 'data_quality_report']
      });
  }
}

/**
 * Handle workflow initiation
 */
async function handleInitiateWorkflow(req: NextApiRequest, res: NextApiResponse, data: any) {
  try {
    // Validate required data
    if (!data.fund) {
      return res.status(400).json({
        error: 'Missing required data',
        message: 'Fund information is required to initiate workflow',
        required: ['fund']
      });
    }

    // Validate fund structure
    const fund = data.fund as Fund;
    if (!fund.isin || !fund.name || !fund.paiIndicators) {
      return res.status(400).json({
        error: 'Invalid fund data',
        message: 'Fund must have ISIN, name, and PAI indicators',
        required: ['isin', 'name', 'paiIndicators']
      });
    }

    // Initiate compliance workflow
    const workflow = await orchestrator.initiateComplianceWorkflow(fund);

    res.status(201).json({
      success: true,
      message: 'Compliance workflow initiated successfully',
      data: {
        workflowId: workflow.workflowId,
        status: workflow.status,
        currentStep: workflow.currentStep,
        fundId: workflow.fundId,
        createdAt: workflow.createdAt
      },
      metadata: {
        requestId: generateRequestId(),
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - req.startTime
      }
    });

  } catch (error) {
    console.error('Error initiating workflow:', error);
    res.status(500).json({
      error: 'Workflow Initiation Failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Handle report generation
 */
async function handleGenerateReport(req: NextApiRequest, res: NextApiResponse, data: any) {
  try {
    // Validate required data
    if (!data.workflowId) {
      return res.status(400).json({
        error: 'Missing required data',
        message: 'Workflow ID is required to generate report',
        required: ['workflowId']
      });
    }

    // Generate compliance report
    const report = await orchestrator.generateComplianceReport(data.workflowId);

    res.status(200).json({
      success: true,
      message: 'Compliance report generated successfully',
      data: report,
      metadata: {
        requestId: generateRequestId(),
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - req.startTime
      }
    });

  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({
      error: 'Report Generation Failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Handle data source synchronization
 */
async function handleSyncDataSources(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Sync external ESG data sources
    await orchestrator.quantitativeValidationService.syncExternalDataSources();

    res.status(200).json({
      success: true,
      message: 'External data sources synchronized successfully',
      data: {
        syncTimestamp: new Date().toISOString(),
        sourcesCount: config.quantitativeValidation.externalDataSources.length
      },
      metadata: {
        requestId: generateRequestId(),
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - req.startTime
      }
    });

  } catch (error) {
    console.error('Error syncing data sources:', error);
    res.status(500).json({
      error: 'Data Source Synchronization Failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Handle workflow status retrieval
 */
async function handleGetWorkflowStatus(req: NextApiRequest, res: NextApiResponse, workflowId: string) {
  try {
    if (!workflowId) {
      return res.status(400).json({
        error: 'Missing required parameter',
        message: 'Workflow ID is required',
        required: ['workflowId']
      });
    }

    const workflow = await orchestrator.getWorkflowStatus(workflowId);

    if (!workflow) {
      return res.status(404).json({
        error: 'Workflow Not Found',
        message: `Workflow with ID ${workflowId} not found`,
        timestamp: new Date().toISOString()
      });
    }

    res.status(200).json({
      success: true,
      data: workflow,
      metadata: {
        requestId: generateRequestId(),
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - req.startTime
      }
    });

  } catch (error) {
    console.error('Error retrieving workflow status:', error);
    res.status(500).json({
      error: 'Workflow Status Retrieval Failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Handle fund workflows retrieval
 */
async function handleGetFundWorkflows(req: NextApiRequest, res: NextApiResponse, fundId: string) {
  try {
    if (!fundId) {
      return res.status(400).json({
        error: 'Missing required parameter',
        message: 'Fund ID is required',
        required: ['fundId']
      });
    }

    const workflows = await orchestrator.getFundWorkflows(fundId);

    res.status(200).json({
      success: true,
      data: {
        fundId,
        workflows,
        totalCount: workflows.length
      },
      metadata: {
        requestId: generateRequestId(),
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - req.startTime
      }
    });

  } catch (error) {
    console.error('Error retrieving fund workflows:', error);
    res.status(500).json({
      error: 'Fund Workflows Retrieval Failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Handle compliance statistics retrieval
 */
async function handleGetComplianceStatistics(req: NextApiRequest, res: NextApiResponse) {
  try {
    const statistics = await orchestrator.getComplianceStatistics();

    res.status(200).json({
      success: true,
      data: statistics,
      metadata: {
        requestId: generateRequestId(),
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - req.startTime
      }
    });

  } catch (error) {
    console.error('Error retrieving compliance statistics:', error);
    res.status(500).json({
      error: 'Compliance Statistics Retrieval Failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Handle data quality report retrieval
 */
async function handleGetDataQualityReport(req: NextApiRequest, res: NextApiResponse) {
  try {
    const dataQualityReport = await orchestrator.quantitativeValidationService.getDataQualityReport();

    res.status(200).json({
      success: true,
      data: dataQualityReport,
      metadata: {
        requestId: generateRequestId(),
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - req.startTime
      }
    });

  } catch (error) {
    console.error('Error retrieving data quality report:', error);
    res.status(500).json({
      error: 'Data Quality Report Retrieval Failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Generate unique request ID
 */
function generateRequestId(): string {
  return `REQ_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Add request timing middleware
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
};

// Extend NextApiRequest to include timing
declare module 'next' {
  interface NextApiRequest {
    startTime?: number;
  }
}

// Middleware to add timing
export function middleware(req: NextApiRequest, res: NextApiResponse, next: () => void) {
  req.startTime = Date.now();
  next();
}

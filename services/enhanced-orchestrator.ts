import { v4 as uuidv4 } from 'uuid';
import { 
  DAGNode, 
  DAGExecution, 
  AgentBase, 
  AgentOutput, 
  ProvenanceChain,
  AuditLog,
  APIRequest,
  APIResponse 
} from '../types';
import { EnhancedPAICalculationEngine, EnhancedPAICalculationInput } from './agents/enhanced-pai-engine';
import { PAIParityBenchmark, ParityBenchmarkResult } from './pai-parity-benchmark';
import { ESGEnterpriseService } from './esg-enterprise';
import { MeasurablService } from './measurabl';
import { ESGIService } from './esgi';

export interface EnhancedOrchestratorConfig {
  maxConcurrentExecutions: number;
  maxRetries: number;
  retryDelay: number;
  executionTimeout: number;
  auditEnabled: boolean;
  enableESGi: boolean; // Plugin option for ESGi
  defaultBenchmarkTypes: string[];
  dataQualityThreshold: number;
}

export interface EnhancedPipelineDefinition {
  id: string;
  name: string;
  description: string;
  nodes: EnhancedPipelineNode[];
  version: string;
  createdBy: string;
  createdAt: string;
  dataSources: ('esg-enterprise' | 'measurabl' | 'esgi')[];
  benchmarkEnabled: boolean;
}

export interface EnhancedPipelineNode {
  id: string;
  agentId: string;
  name: string;
  dependencies: string[];
  inputMapping: Record<string, string>;
  outputMapping: Record<string, string>;
  config: Record<string, any>;
  timeout?: number;
  retries?: number;
  dataSource?: string;
}

export interface EnhancedExecutionResult {
  success: boolean;
  data: {
    paiCalculation?: any;
    benchmarkAnalysis?: ParityBenchmarkResult;
    dataQuality: {
      esgEnterprise: number;
      measurabl: number;
      esgi?: number;
      overall: number;
    };
    recommendations: any[];
    auditTrail: AuditLog[];
  };
  metadata: {
    executionTime: number;
    dataSources: string[];
    confidence: number;
    modelVersion: string;
  };
}

export class EnhancedMCPOrchestrator {
  private config: EnhancedOrchestratorConfig;
  private agents: Map<string, AgentBase>;
  private executions: Map<string, DAGExecution>;
  private auditLogger: any;
  
  // Enhanced services
  private esgEnterpriseService: ESGEnterpriseService;
  private measurablService: MeasurablService;
  private esgiService?: ESGIService;
  
  // Enhanced engines
  private enhancedPAIEngine: EnhancedPAICalculationEngine;
  private paiParityBenchmark: PAIParityBenchmark;

  constructor(
    config: EnhancedOrchestratorConfig,
    auditLogger?: any
  ) {
    this.config = {
      maxConcurrentExecutions: 10,
      maxRetries: 3,
      retryDelay: 1000,
      executionTimeout: 300000, // 5 minutes
      auditEnabled: true,
      enableESGi: false, // Disabled by default until API is restored
      defaultBenchmarkTypes: ['sector', 'region', 'asset-class'],
      dataQualityThreshold: 0.7,
      ...config,
    };
    
    this.agents = new Map();
    this.executions = new Map();
    this.auditLogger = auditLogger;

    // Initialize services
    this.esgEnterpriseService = new ESGEnterpriseService();
    this.measurablService = new MeasurablService();
    
    if (this.config.enableESGi) {
      this.esgiService = new ESGIService();
    }

    // Initialize enhanced engines
    this.enhancedPAIEngine = new EnhancedPAICalculationEngine(
      this.esgEnterpriseService,
      this.measurablService,
      this.esgiService
    );

    this.paiParityBenchmark = new PAIParityBenchmark(
      this.esgEnterpriseService,
      this.measurablService,
      {
        benchmarkTypes: this.config.defaultBenchmarkTypes as any,
        confidenceThreshold: this.config.dataQualityThreshold,
      }
    );

    // Register enhanced agents
    this.registerAgent(this.enhancedPAIEngine);
  }

  /**
   * Register an agent with the orchestrator
   */
  registerAgent(agent: AgentBase): void {
    this.agents.set(agent.id, agent);
    console.log(`Enhanced Agent registered: ${agent.name} (${agent.id})`);
  }

  /**
   * Execute enhanced PAI calculation with ESG Enterprise and Measurabl integration
   */
  async executeEnhancedPAICalculation(
    fundData: {
      isin: string;
      name: string;
      manager: string;
      assets: number;
      holdings: Array<{
        isin: string;
        weight: number;
        sector: string;
        country: string;
      }>;
    },
    context: {
      tenantId: string;
      userId: string;
      requestId?: string;
      options?: {
        useESGi?: boolean;
        benchmarkMode?: boolean;
        dataSources?: ('esg-enterprise' | 'measurabl' | 'esgi')[];
      };
    }
  ): Promise<EnhancedExecutionResult> {
    const executionId = uuidv4();
    const requestId = context.requestId || uuidv4();
    const startTime = Date.now();

    try {
      console.log(`Enhanced PAI calculation started for fund: ${fundData.isin}`);

      // Validate data sources
      const dataSources = context.options?.dataSources || ['esg-enterprise', 'measurabl'];
      if (context.options?.useESGi && this.esgiService) {
        dataSources.push('esgi');
      }

      // Execute enhanced PAI calculation
      const paiInput: EnhancedPAICalculationInput = {
        fundData,
        tenantId: context.tenantId,
        userId: context.userId,
        options: {
          useESGi: context.options?.useESGi && this.esgiService ? true : false,
          benchmarkMode: context.options?.benchmarkMode || false,
          dataSources,
        },
      };

      const paiResult = await this.enhancedPAIEngine.execute(paiInput);

      if (!paiResult.success) {
        throw new Error(`PAI calculation failed: ${paiResult.error}`);
      }

      // Execute benchmark analysis if enabled
      let benchmarkResult: ParityBenchmarkResult | undefined;
      if (context.options?.benchmarkMode) {
        benchmarkResult = await this.paiParityBenchmark.generateParityBenchmark(
          fundData,
          {
            tenantId: context.tenantId,
            userId: context.userId,
            benchmarkTypes: this.config.defaultBenchmarkTypes,
          }
        );
      }

      // Calculate data quality metrics
      const dataQuality = this.calculateDataQuality(paiResult.data?.calculations?.dataQuality);

      // Generate recommendations
      const recommendations = this.generateRecommendations(paiResult, benchmarkResult);

      // Create audit trail
      const auditTrail = this.createAuditTrail(executionId, requestId, {
        fundData,
        paiResult,
        benchmarkResult,
        dataQuality,
      });

      const result: EnhancedExecutionResult = {
        success: true,
        data: {
          paiCalculation: paiResult.data,
          benchmarkAnalysis: benchmarkResult,
          dataQuality,
          recommendations,
          auditTrail,
        },
        metadata: {
          executionTime: Date.now() - startTime,
          dataSources,
          confidence: this.calculateConfidence(dataQuality),
          modelVersion: '2.0.0',
        },
      };

      // Log execution
      await this.logExecution(executionId, requestId, result);

      return result;

    } catch (error) {
      console.error('Enhanced PAI calculation failed:', error);
      
      const errorResult: EnhancedExecutionResult = {
        success: false,
        data: {
          paiCalculation: null,
          benchmarkAnalysis: null,
          dataQuality: { esgEnterprise: 0, measurabl: 0, overall: 0 },
          recommendations: [],
          auditTrail: [],
        },
        metadata: {
          executionTime: Date.now() - startTime,
          dataSources: [],
          confidence: 0,
          modelVersion: '2.0.0',
        },
      };

      // Log error
      await this.logError(executionId, requestId, error, errorResult);

      return errorResult;
    }
  }

  /**
   * Execute comprehensive SFDR compliance pipeline
   */
  async executeSFDRCompliancePipeline(
    fundData: any,
    context: {
      tenantId: string;
      userId: string;
      requestId?: string;
      complianceLevel: 'basic' | 'comprehensive' | 'enterprise';
    }
  ): Promise<EnhancedExecutionResult> {
    const executionId = uuidv4();
    const requestId = context.requestId || uuidv4();
    const startTime = Date.now();

    try {
      console.log(`SFDR Compliance Pipeline started for fund: ${fundData.isin}`);

      // Determine pipeline configuration based on compliance level
      const pipelineConfig = this.getPipelineConfig(context.complianceLevel);

      // Execute enhanced PAI calculation
      const paiResult = await this.executeEnhancedPAICalculation(fundData, {
        tenantId: context.tenantId,
        userId: context.userId,
        requestId,
        options: {
          useESGi: pipelineConfig.useESGi,
          benchmarkMode: pipelineConfig.benchmarkMode,
          dataSources: pipelineConfig.dataSources,
        },
      });

      if (!paiResult.success) {
        throw new Error('PAI calculation failed in compliance pipeline');
      }

      // Execute additional compliance checks based on level
      let complianceChecks = {};
      if (context.complianceLevel === 'comprehensive' || context.complianceLevel === 'enterprise') {
        complianceChecks = await this.executeComplianceChecks(fundData, context);
      }

      // Execute regulatory reporting if enterprise level
      let regulatoryReport = null;
      if (context.complianceLevel === 'enterprise') {
        regulatoryReport = await this.generateRegulatoryReport(paiResult, complianceChecks, context);
      }

      const result: EnhancedExecutionResult = {
        success: true,
        data: {
          ...paiResult.data,
          complianceChecks,
          regulatoryReport,
        },
        metadata: {
          executionTime: Date.now() - startTime,
          dataSources: paiResult.metadata.dataSources,
          confidence: paiResult.metadata.confidence,
          modelVersion: '2.0.0',
        },
      };

      // Log execution
      await this.logExecution(executionId, requestId, result);

      return result;

    } catch (error) {
      console.error('SFDR Compliance Pipeline failed:', error);
      
      return {
        success: false,
        data: {
          paiCalculation: null,
          benchmarkAnalysis: null,
          dataQuality: { esgEnterprise: 0, measurabl: 0, overall: 0 },
          recommendations: [],
          auditTrail: [],
          complianceChecks: {},
          regulatoryReport: null,
        },
        metadata: {
          executionTime: Date.now() - startTime,
          dataSources: [],
          confidence: 0,
          modelVersion: '2.0.0',
        },
      };
    }
  }

  /**
   * Execute pipeline with enhanced orchestration
   */
  async executePipeline(
    pipeline: EnhancedPipelineDefinition,
    input: any,
    context: {
      tenantId: string;
      userId: string;
      requestId?: string;
    }
  ): Promise<APIResponse<DAGExecution>> {
    const executionId = uuidv4();
    const requestId = context.requestId || uuidv4();
    const startTime = Date.now();

    try {
      // Create DAG execution
      const execution: DAGExecution = {
        id: executionId,
        status: 'RUNNING',
        nodes: this.buildEnhancedDAGNodes(pipeline.nodes),
        startTime: new Date().toISOString(),
        auditTrail: [],
      };

      // Store execution
      this.executions.set(executionId, execution);

      // Execute nodes with enhanced data source handling
      const results = await this.executeEnhancedNodes(pipeline.nodes, input, context);

      // Update execution status
      execution.status = 'COMPLETED';
      execution.endTime = new Date().toISOString();
      execution.results = results;

      return {
        success: true,
        data: execution,
        metadata: {
          requestId,
          executionTime: Date.now() - startTime,
          dataSources: pipeline.dataSources,
          confidence: this.calculatePipelineConfidence(results),
        },
      };

    } catch (error) {
      console.error('Enhanced pipeline execution failed:', error);
      
      return {
        success: false,
        error: error.message,
        metadata: {
          requestId,
          executionTime: Date.now() - startTime,
          dataSources: [],
          confidence: 0,
        },
      };
    }
  }

  /**
   * Helper methods
   */
  private calculateDataQuality(dataQuality: any): {
    esgEnterprise: number;
    measurabl: number;
    esgi?: number;
    overall: number;
  } {
    const quality = {
      esgEnterprise: dataQuality?.esgEnterprise || 0,
      measurabl: dataQuality?.measurabl || 0,
      esgi: dataQuality?.esgi || 0,
      overall: 0,
    };

    const scores = [quality.esgEnterprise, quality.measurabl];
    if (quality.esgi > 0) scores.push(quality.esgi);

    quality.overall = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

    return quality;
  }

  private calculateConfidence(dataQuality: any): number {
    return Math.min(1, dataQuality.overall * 0.8 + 0.2); // Base confidence of 0.2
  }

  private generateRecommendations(paiResult: any, benchmarkResult?: ParityBenchmarkResult): any[] {
    const recommendations = [];

    // Add PAI-based recommendations
    if (paiResult.data?.paiIndicators) {
      for (const indicator of paiResult.data.paiIndicators) {
        if (indicator.confidence < this.config.dataQualityThreshold) {
          recommendations.push({
            type: 'data_quality',
            priority: 'medium',
            action: `Improve data quality for ${indicator.indicator}`,
            impact: 'High',
            timeline: '1-2 months',
          });
        }
      }
    }

    // Add benchmark-based recommendations
    if (benchmarkResult?.data?.summary?.keyRecommendations) {
      recommendations.push(...benchmarkResult.data.summary.keyRecommendations);
    }

    return recommendations;
  }

  private createAuditTrail(
    executionId: string,
    requestId: string,
    data: any
  ): AuditLog[] {
    const auditTrail: AuditLog[] = [
      {
        id: uuidv4(),
        executionId,
        requestId,
        timestamp: new Date().toISOString(),
        action: 'ENHANCED_PAI_CALCULATION_STARTED',
        details: {
          fundIsin: data.fundData?.isin,
          dataSources: data.paiResult?.data?.calculations?.dataSources || [],
        },
      },
      {
        id: uuidv4(),
        executionId,
        requestId,
        timestamp: new Date().toISOString(),
        action: 'ENHANCED_PAI_CALCULATION_COMPLETED',
        details: {
          paiIndicatorsCount: data.paiResult?.data?.paiIndicators?.length || 0,
          confidence: data.paiResult?.data?.calculations?.confidence || 0,
        },
      },
    ];

    if (data.benchmarkResult) {
      auditTrail.push({
        id: uuidv4(),
        executionId,
        requestId,
        timestamp: new Date().toISOString(),
        action: 'BENCHMARK_ANALYSIS_COMPLETED',
        details: {
          parityScore: data.benchmarkResult.data?.summary?.overallParityScore || 0,
          recommendationsCount: data.benchmarkResult.data?.summary?.keyRecommendations?.length || 0,
        },
      });
    }

    return auditTrail;
  }

  private async logExecution(executionId: string, requestId: string, result: EnhancedExecutionResult) {
    if (this.auditLogger) {
      await this.auditLogger.log({
        executionId,
        requestId,
        timestamp: new Date().toISOString(),
        action: 'ENHANCED_EXECUTION_COMPLETED',
        details: {
          success: result.success,
          executionTime: result.metadata.executionTime,
          confidence: result.metadata.confidence,
          dataSources: result.metadata.dataSources,
        },
      });
    }
  }

  private async logError(executionId: string, requestId: string, error: any, result: EnhancedExecutionResult) {
    if (this.auditLogger) {
      await this.auditLogger.log({
        executionId,
        requestId,
        timestamp: new Date().toISOString(),
        action: 'ENHANCED_EXECUTION_FAILED',
        details: {
          error: error.message,
          stack: error.stack,
          result,
        },
      });
    }
  }

  private getPipelineConfig(complianceLevel: string) {
    switch (complianceLevel) {
      case 'basic':
        return {
          useESGi: false,
          benchmarkMode: false,
          dataSources: ['esg-enterprise'] as const,
        };
      case 'comprehensive':
        return {
          useESGi: this.config.enableESGi,
          benchmarkMode: true,
          dataSources: ['esg-enterprise', 'measurabl'] as const,
        };
      case 'enterprise':
        return {
          useESGi: this.config.enableESGi,
          benchmarkMode: true,
          dataSources: ['esg-enterprise', 'measurabl', 'esgi'] as const,
        };
      default:
        return {
          useESGi: false,
          benchmarkMode: false,
          dataSources: ['esg-enterprise'] as const,
        };
    }
  }

  private async executeComplianceChecks(fundData: any, context: any) {
    // Implement additional compliance checks
    return {
      sfdrArticle8Compliance: true,
      sfdrArticle9Compliance: false,
      taxonomyAlignment: 0.75,
      dataQualityScore: 0.85,
    };
  }

  private async generateRegulatoryReport(paiResult: any, complianceChecks: any, context: any) {
    // Generate regulatory reporting
    return {
      reportType: 'SFDR_ANNUAL_REPORT',
      generationDate: new Date().toISOString(),
      complianceStatus: 'COMPLIANT',
      recommendations: paiResult.data?.recommendations || [],
    };
  }

  private buildEnhancedDAGNodes(nodes: EnhancedPipelineNode[]): DAGNode[] {
    return nodes.map(node => ({
      id: node.id,
      agentId: node.agentId,
      name: node.name,
      dependencies: node.dependencies,
      inputMapping: node.inputMapping,
      outputMapping: node.outputMapping,
      config: {
        ...node.config,
        dataSource: node.dataSource,
      },
      timeout: node.timeout,
      retries: node.retries,
    }));
  }

  private async executeEnhancedNodes(
    nodes: EnhancedPipelineNode[],
    input: any,
    context: any
  ): Promise<Record<string, any>> {
    const results: Record<string, any> = {};

    for (const node of nodes) {
      const agent = this.agents.get(node.agentId);
      if (!agent) {
        throw new Error(`Agent not found: ${node.agentId}`);
      }

      // Prepare input with data source context
      const nodeInput = {
        ...input,
        dataSource: node.dataSource,
        context,
      };

      const result = await agent.execute(nodeInput);
      results[node.id] = result;
    }

    return results;
  }

  private calculatePipelineConfidence(results: Record<string, any>): number {
    const confidences = Object.values(results)
      .map((result: any) => result.confidence || 0)
      .filter(confidence => confidence > 0);

    return confidences.length > 0 
      ? confidences.reduce((a, b) => a + b, 0) / confidences.length 
      : 0;
  }

  /**
   * Get execution status
   */
  getExecutionStatus(executionId: string): DAGExecution | null {
    return this.executions.get(executionId) || null;
  }

  /**
   * Get all executions
   */
  getAllExecutions(): DAGExecution[] {
    return Array.from(this.executions.values());
  }

  /**
   * Clear completed executions
   */
  clearCompletedExecutions(): void {
    const now = Date.now();
    for (const [id, execution] of this.executions.entries()) {
      if (execution.status === 'COMPLETED' && execution.endTime) {
        const endTime = new Date(execution.endTime).getTime();
        if (now - endTime > 24 * 60 * 60 * 1000) { // 24 hours
          this.executions.delete(id);
        }
      }
    }
  }
}

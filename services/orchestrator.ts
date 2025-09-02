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

export interface OrchestratorConfig {
  maxConcurrentExecutions: number;
  maxRetries: number;
  retryDelay: number;
  executionTimeout: number;
  auditEnabled: boolean;
}

export interface PipelineDefinition {
  id: string;
  name: string;
  description: string;
  nodes: PipelineNode[];
  version: string;
  createdBy: string;
  createdAt: string;
}

export interface PipelineNode {
  id: string;
  agentId: string;
  name: string;
  dependencies: string[];
  inputMapping: Record<string, string>;
  outputMapping: Record<string, string>;
  config: Record<string, any>;
  timeout?: number;
  retries?: number;
}

export class MCPOrchestrator {
  private config: OrchestratorConfig;
  private agents: Map<string, AgentBase>;
  private executions: Map<string, DAGExecution>;
  private auditLogger: any; // Will be injected

  constructor(config: OrchestratorConfig, auditLogger?: any) {
    this.config = {
      maxConcurrentExecutions: 10,
      maxRetries: 3,
      retryDelay: 1000,
      executionTimeout: 300000, // 5 minutes
      auditEnabled: true,
      ...config,
    };
    this.agents = new Map();
    this.executions = new Map();
    this.auditLogger = auditLogger;
  }

  /**
   * Register an agent with the orchestrator
   */
  registerAgent(agent: AgentBase): void {
    this.agents.set(agent.id, agent);
    console.log(`Agent registered: ${agent.name} (${agent.id})`);
  }

  /**
   * Execute a pipeline with the given input data
   */
  async executePipeline(
    pipeline: PipelineDefinition,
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
        nodes: this.buildDAGNodes(pipeline.nodes),
        startTime: new Date().toISOString(),
        auditTrail: [],
      };

      // Store execution
      this.executions.set(executionId, execution);

      // Log execution start
      await this.logAuditEvent(context.tenantId, context.userId, 'PIPELINE_START', {
        executionId,
        pipelineId: pipeline.id,
        pipelineName: pipeline.name,
        requestId,
        inputKeys: Object.keys(input),
      });

      // Execute DAG asynchronously
      this.executeDAG(execution, pipeline, input, context).catch(async (error) => {
        console.error(`DAG execution failed: ${executionId}`, error);
        execution.status = 'FAILED';
        execution.endTime = new Date().toISOString();
        
        await this.logAuditEvent(context.tenantId, context.userId, 'PIPELINE_FAILED', {
          executionId,
          error: error.message,
          requestId,
        });
      });

      return {
        success: true,
        data: execution,
        metadata: {
          requestId,
          timestamp: new Date().toISOString(),
          executionTime: Date.now() - startTime,
        },
      };

    } catch (error) {
      console.error('Pipeline execution setup failed:', error);
      
      await this.logAuditEvent(context.tenantId, context.userId, 'PIPELINE_SETUP_FAILED', {
        executionId,
        error: error.message,
        requestId,
      });

      return {
        success: false,
        error: error.message,
        metadata: {
          requestId,
          timestamp: new Date().toISOString(),
          executionTime: Date.now() - startTime,
        },
      };
    }
  }

  /**
   * Get execution status
   */
  async getExecutionStatus(executionId: string): Promise<DAGExecution | null> {
    return this.executions.get(executionId) || null;
  }

  /**
   * Build DAG nodes from pipeline definition
   */
  private buildDAGNodes(pipelineNodes: PipelineNode[]): DAGNode[] {
    return pipelineNodes.map(node => ({
      id: node.id,
      agentId: node.agentId,
      dependencies: node.dependencies,
      input: {},
      status: 'PENDING',
      retryCount: 0,
      maxRetries: node.retries || this.config.maxRetries,
    }));
  }

  /**
   * Execute DAG with proper dependency resolution
   */
  private async executeDAG(
    execution: DAGExecution,
    pipeline: PipelineDefinition,
    input: any,
    context: { tenantId: string; userId: string; requestId?: string }
  ): Promise<void> {
    const nodeMap = new Map(execution.nodes.map(node => [node.id, node]));
    const pipelineNodeMap = new Map(pipeline.nodes.map(node => [node.id, node]));

    // Initialize with input data
    const globalContext = { ...input };

    while (true) {
      // Find ready nodes (all dependencies completed)
      const readyNodes = execution.nodes.filter(node => 
        node.status === 'PENDING' && 
        this.areDependenciesComplete(node, nodeMap)
      );

      if (readyNodes.length === 0) {
        // Check if all nodes are completed
        const allCompleted = execution.nodes.every(node => 
          node.status === 'COMPLETED' || node.status === 'FAILED'
        );

        if (allCompleted) {
          execution.status = 'COMPLETED';
          execution.endTime = new Date().toISOString();
          
          await this.logAuditEvent(context.tenantId, context.userId, 'PIPELINE_COMPLETED', {
            executionId: execution.id,
            completedNodes: execution.nodes.filter(n => n.status === 'COMPLETED').length,
            failedNodes: execution.nodes.filter(n => n.status === 'FAILED').length,
          });
          break;
        }

        // Check for deadlock
        const hasFailedNodes = execution.nodes.some(node => node.status === 'FAILED');
        if (hasFailedNodes) {
          execution.status = 'FAILED';
          execution.endTime = new Date().toISOString();
          break;
        }

        // Wait before checking again
        await new Promise(resolve => setTimeout(resolve, 100));
        continue;
      }

      // Execute ready nodes in parallel
      const executionPromises = readyNodes.map(node => 
        this.executeNode(node, pipelineNodeMap.get(node.id)!, globalContext, context)
      );

      await Promise.allSettled(executionPromises);
    }
  }

  /**
   * Check if all dependencies are complete
   */
  private areDependenciesComplete(node: DAGNode, nodeMap: Map<string, DAGNode>): boolean {
    return node.dependencies.every(depId => {
      const depNode = nodeMap.get(depId);
      return depNode && depNode.status === 'COMPLETED';
    });
  }

  /**
   * Execute a single node
   */
  private async executeNode(
    node: DAGNode,
    pipelineNode: PipelineNode,
    globalContext: any,
    context: { tenantId: string; userId: string; requestId?: string }
  ): Promise<void> {
    const agent = this.agents.get(node.agentId);
    if (!agent) {
      node.status = 'FAILED';
      throw new Error(`Agent not found: ${node.agentId}`);
    }

    try {
      node.status = 'RUNNING';

      // Prepare input data
      const nodeInput = this.prepareNodeInput(pipelineNode, globalContext);

      // Execute agent
      const startTime = Date.now();
      const result: AgentOutput = await agent.execute(nodeInput);
      const executionTime = Date.now() - startTime;

      if (result.success) {
        node.status = 'COMPLETED';
        node.output = result.data;

        // Update global context with output
        this.updateGlobalContext(pipelineNode, result.data, globalContext);

        await this.logAuditEvent(context.tenantId, context.userId, 'NODE_COMPLETED', {
          executionId: node.id,
          agentId: node.agentId,
          agentName: agent.name,
          executionTime,
          outputKeys: Object.keys(result.data || {}),
        });

      } else {
        throw new Error(`Agent execution failed: ${result.errors?.join(', ')}`);
      }

    } catch (error) {
      console.error(`Node execution failed: ${node.id}`, error);
      
      if (node.retryCount < node.maxRetries) {
        node.retryCount++;
        node.status = 'PENDING';
        
        // Exponential backoff
        const delay = this.config.retryDelay * Math.pow(2, node.retryCount - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
        
        await this.logAuditEvent(context.tenantId, context.userId, 'NODE_RETRY', {
          executionId: node.id,
          agentId: node.agentId,
          retryCount: node.retryCount,
          maxRetries: node.maxRetries,
        });
        
      } else {
        node.status = 'FAILED';
        
        await this.logAuditEvent(context.tenantId, context.userId, 'NODE_FAILED', {
          executionId: node.id,
          agentId: node.agentId,
          error: error.message,
          retryCount: node.retryCount,
        });
      }
    }
  }

  /**
   * Prepare input data for a node based on input mapping
   */
  private prepareNodeInput(pipelineNode: PipelineNode, globalContext: any): any {
    const input: any = {};

    for (const [inputKey, sourcePath] of Object.entries(pipelineNode.inputMapping)) {
      const value = this.getNestedValue(globalContext, sourcePath);
      input[inputKey] = value;
    }

    // Add node configuration
    input.config = pipelineNode.config;

    return input;
  }

  /**
   * Update global context with node output
   */
  private updateGlobalContext(pipelineNode: PipelineNode, output: any, globalContext: any): void {
    for (const [outputKey, targetPath] of Object.entries(pipelineNode.outputMapping)) {
      const value = output[outputKey];
      this.setNestedValue(globalContext, targetPath, value);
    }
  }

  /**
   * Get nested value from object using dot notation
   */
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Set nested value in object using dot notation
   */
  private setNestedValue(obj: any, path: string, value: any): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const target = keys.reduce((current, key) => {
      if (!current[key]) current[key] = {};
      return current[key];
    }, obj);
    target[lastKey] = value;
  }

  /**
   * Log audit event
   */
  private async logAuditEvent(
    tenantId: string,
    userId: string,
    action: string,
    details: Record<string, any>
  ): Promise<void> {
    if (!this.config.auditEnabled || !this.auditLogger) return;

    try {
      await this.auditLogger.log(tenantId, userId, action, 'orchestrator', {
        ...details,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to log audit event:', error);
    }
  }

  /**
   * Get registered agents
   */
  getRegisteredAgents(): AgentBase[] {
    return Array.from(this.agents.values());
  }

  /**
   * Get active executions
   */
  getActiveExecutions(): DAGExecution[] {
    return Array.from(this.executions.values()).filter(
      execution => execution.status === 'RUNNING'
    );
  }

  /**
   * Clean up completed executions (older than specified time)
   */
  cleanupExecutions(maxAgeMs: number = 24 * 60 * 60 * 1000): void {
    const cutoff = Date.now() - maxAgeMs;
    
    for (const [id, execution] of this.executions.entries()) {
      if (execution.endTime && new Date(execution.endTime).getTime() < cutoff) {
        this.executions.delete(id);
      }
    }
  }
}

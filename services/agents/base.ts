import { v4 as uuidv4 } from 'uuid';
import { 
  AgentBase, 
  AgentOutput, 
  ProvenanceChain,
  MCPEvidence,
  CalculationProvenance,
  DataSnapshot,
  TransformationLog 
} from '../../types';

export interface AgentConfig {
  name: string;
  version: string;
  description: string;
  inputSchema: Record<string, any>;
  outputSchema: Record<string, any>;
  timeout?: number;
  maxRetries?: number;
}

export abstract class BaseAgent implements AgentBase {
  public readonly id: string;
  public readonly name: string;
  public readonly version: string;
  public readonly inputSchema: Record<string, any>;
  public readonly outputSchema: Record<string, any>;

  protected config: AgentConfig;

  constructor(config: AgentConfig) {
    this.id = uuidv4();
    this.config = config;
    this.name = config.name;
    this.version = config.version;
    this.inputSchema = config.inputSchema;
    this.outputSchema = config.outputSchema;
  }

  /**
   * Execute the agent with the given input
   */
  abstract execute(input: any): Promise<AgentOutput>;

  /**
   * Validate input against the agent's schema
   */
  protected validateInput(input: any): boolean {
    // Basic validation - in production, use a proper schema validation library
    for (const [key, schema] of Object.entries(this.inputSchema)) {
      if (schema.required && !(key in input)) {
        throw new Error(`Required input field missing: ${key}`);
      }
    }
    return true;
  }

  /**
   * Validate output against the agent's schema
   */
  protected validateOutput(output: any): boolean {
    // Basic validation - in production, use a proper schema validation library
    for (const [key, schema] of Object.entries(this.outputSchema)) {
      if (schema.required && !(key in output)) {
        throw new Error(`Required output field missing: ${key}`);
      }
    }
    return true;
  }

  /**
   * Create a basic provenance chain for the agent execution
   */
  protected createProvenanceChain(
    input: any,
    output: any,
    metadata: {
      modelVersion?: string;
      confidence?: number;
      evidence?: MCPEvidence[];
    } = {}
  ): ProvenanceChain {
    const timestamp = new Date().toISOString();
    const executionId = uuidv4();

    return {
      tokenEvidence: metadata.evidence || [],
      documentProvenance: {
        sourceHash: this.generateHash(JSON.stringify(input)),
        docUrl: `agent://${this.id}/${executionId}`,
        extractionMethod: this.name,
        confidence: metadata.confidence || 0.8,
        timestamp,
        auditorSignature: this.generateSignature(executionId),
      },
      calculationAudit: {
        formulaUsed: this.name,
        inputData: {
          dataHash: this.generateHash(JSON.stringify(input)),
          dataSource: this.name,
          timestamp,
          version: this.version,
          schema: this.inputSchema,
        },
        transformationSteps: [
          {
            stepId: executionId,
            operation: this.name,
            inputHash: this.generateHash(JSON.stringify(input)),
            outputHash: this.generateHash(JSON.stringify(output)),
            parameters: { agentVersion: this.version },
            timestamp,
          },
        ],
        regulatoryCompliance: [],
        modelVersion: metadata.modelVersion || this.version,
        promptVersion: '1.0',
      },
      regulatoryAttestation: {
        esmaCompliance: true,
        auditTrailHash: this.generateHash(executionId),
        humanAttestation: {
          reviewerId: 'system',
          reviewerName: 'System',
          action: 'APPROVE',
          comments: 'Automated agent execution',
          timestamp,
          signature: this.generateSignature(executionId),
        },
        hsmSignature: this.generateSignature(executionId),
        timestamp,
      },
    };
  }

  /**
   * Generate a simple hash for audit purposes
   */
  protected generateHash(data: string): string {
    // In production, use a proper cryptographic hash
    return `sha256:${Buffer.from(data).toString('base64').substring(0, 16)}`;
  }

  /**
   * Generate a simple signature for audit purposes
   */
  protected generateSignature(data: string): string {
    // In production, use proper HSM signing
    return `sig:${Buffer.from(data).toString('base64').substring(0, 24)}`;
  }

  /**
   * Create a successful agent output
   */
  protected createSuccessOutput(
    data: any,
    metadata: {
      executionTime: number;
      modelVersion?: string;
      confidence?: number;
      provenance?: ProvenanceChain;
    }
  ): AgentOutput {
    return {
      success: true,
      data,
      metadata: {
        executionTime: metadata.executionTime,
        modelVersion: metadata.modelVersion || this.version,
        confidence: metadata.confidence || 0.8,
        provenance: metadata.provenance,
      },
    };
  }

  /**
   * Create a failed agent output
   */
  protected createErrorOutput(
    error: string,
    metadata: {
      executionTime: number;
      errors?: string[];
    }
  ): AgentOutput {
    return {
      success: false,
      data: null,
      metadata: {
        executionTime: metadata.executionTime,
      },
      errors: [error, ...(metadata.errors || [])],
    };
  }
}

/**
 * Specialized agent for document ingestion
 */
export abstract class IngestAgent extends BaseAgent {
  constructor() {
    super({
      name: 'IngestAgent',
      version: '1.0.0',
      description: 'Base class for document ingestion agents',
      inputSchema: {
        documentUrl: { type: 'string', required: true },
        isin: { type: 'string', required: true },
        tenantId: { type: 'string', required: true },
      },
      outputSchema: {
        extractedText: { type: 'string', required: true },
        metadata: { type: 'object', required: true },
        documentHash: { type: 'string', required: true },
      },
    });
  }
}

/**
 * Specialized agent for data normalization
 */
export abstract class NormalizeAgent extends BaseAgent {
  constructor() {
    super({
      name: 'NormalizeAgent',
      version: '1.0.0',
      description: 'Base class for data normalization agents',
      inputSchema: {
        rawData: { type: 'object', required: true },
        schema: { type: 'object', required: true },
        tenantId: { type: 'string', required: true },
      },
      outputSchema: {
        normalizedData: { type: 'object', required: true },
        validationResults: { type: 'object', required: true },
        canonicalIds: { type: 'object', required: true },
      },
    });
  }
}

/**
 * Specialized agent for PAI calculations
 */
export abstract class PAIEngineAgent extends BaseAgent {
  constructor() {
    super({
      name: 'PAIEngineAgent',
      version: '1.0.0',
      description: 'Base class for PAI calculation agents',
      inputSchema: {
        fundData: { type: 'object', required: true },
        msciData: { type: 'object', required: true },
        tenantId: { type: 'string', required: true },
      },
      outputSchema: {
        paiIndicators: { type: 'array', required: true },
        calculations: { type: 'object', required: true },
        confidence: { type: 'number', required: true },
      },
    });
  }
}

/**
 * Specialized agent for narrative generation
 */
export abstract class NarrativeAgent extends BaseAgent {
  constructor() {
    super({
      name: 'NarrativeAgent',
      version: '1.0.0',
      description: 'Base class for narrative generation agents',
      inputSchema: {
        paiContext: { type: 'object', required: true },
        evidence: { type: 'array', required: true },
        template: { type: 'string', required: true },
        tenantId: { type: 'string', required: true },
      },
      outputSchema: {
        narrative: { type: 'string', required: true },
        evidenceMapping: { type: 'array', required: true },
        confidence: { type: 'number', required: true },
      },
    });
  }
}

/**
 * Specialized agent for audit logging
 */
export abstract class AuditAgent extends BaseAgent {
  constructor() {
    super({
      name: 'AuditAgent',
      version: '1.0.0',
      description: 'Base class for audit logging agents',
      inputSchema: {
        artifacts: { type: 'array', required: true },
        executionId: { type: 'string', required: true },
        tenantId: { type: 'string', required: true },
      },
      outputSchema: {
        auditTrail: { type: 'object', required: true },
        signatures: { type: 'array', required: true },
        complianceStatus: { type: 'string', required: true },
      },
    });
  }
}

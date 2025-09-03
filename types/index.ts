// Core SFDR Types
export interface SFDRClassification {
  type: 'SFDR_ARTICLE_6' | 'SFDR_ARTICLE_8' | 'SFDR_ARTICLE_9';
  confidence: number;
  evidence_chain: EvidenceChain[];
  regulatory_compliance: ComplianceCheck[];
  human_attestation?: HumanReview;
}

export interface PAIIndicatorTagging {
  source: 'ESG Enterprise' | 'Measurabl' | 'ESGi' | 'MSCI' | 'Derived' | 'Composite';
  coverage: number; // 0..1 share of holdings covered
  freshness: {
    asOf: string;
    daysOld: number;
  };
  quality: {
    completeness: number; // 0..1
    consistency: number; // 0..1
    validationStatus: 'unknown' | 'unaudited' | 'machine_validated' | 'audited';
  };
}

export interface PAIIndicatorStats {
  sectorZScore?: number;
  bootstrapCI95?: { lower: number; upper: number };
}

export interface DNSHFlags {
  carbonIntensityDecile?: number; // 1..10, higher = worse
  boardDiversityDecile?: number; // 1..10, higher = better or mapped per rule
  dnsHFailReasons?: string[];
  passesDNSH?: boolean;
}

export interface TaxonomyDisclosure {
  taxonomyAlignmentPercent: number; // default 0
  disclosureStatus: 'unknown' | 'unaudited' | 'audited';
}

export interface IndicatorDriverRow {
  issuer: string;
  isin?: string;
  weight: number;
  sector?: string;
  rawValue: number | null;
  normalized?: number | null;
  contribution: number; // weight * normalized or weight * raw
  metadata?: Record<string, any>;
}

export interface PAIIndicator {
  id: string;
  name: string;
  value: number;
  unit: string;
  methodology: string;
  calculation_provenance: CalculationProvenance;
  confidence: number;
  last_updated: string;
  tags?: PAIIndicatorTagging;
  stats?: PAIIndicatorStats;
  dnsh?: DNSHFlags;
  taxonomy?: TaxonomyDisclosure;
  drivers?: IndicatorDriverRow[];
}

// Enhanced Provenance Chain (Multi-layered for ESMA compliance)
export interface ProvenanceChain {
  // Layer 1: Token-level evidence (MCP.evidence[])
  tokenEvidence: MCPEvidence[];
  
  // Layer 2: Document-level provenance
  documentProvenance: {
    sourceHash: string;
    docUrl: string;
    extractionMethod: string;
    confidence: number;
    timestamp: string;
    auditorSignature: string;
    pageNumber?: number;
    lineNumber?: number;
  };
  
  // Layer 3: Calculation-level audit trail
  calculationAudit: {
    formulaUsed: string;
    inputData: DataSnapshot;
    transformationSteps: TransformationLog[];
    regulatoryCompliance: ComplianceCheck[];
    modelVersion: string;
    promptVersion: string;
  };
  
  // Layer 4: Regulatory attestation
  regulatoryAttestation: {
    esmaCompliance: boolean;
    auditTrailHash: string;
    humanAttestation: HumanReview;
    hsmSignature: string;
    timestamp: string;
  };
}

export interface MCPEvidence {
  tokenSpan: [number, number];
  evidencePointer: string;
  confidence: number;
  sourceDocument: string;
  extractionMethod: string;
}

export interface EvidenceChain {
  docHash: string;
  docUrl: string;
  pageNumber: number;
  extractedSnippet: string;
  extractionMethod: string;
  confidence: number;
  timestamp: string;
}

export interface CalculationProvenance {
  formulaId: string;
  formulaVersion: string;
  inputData: DataSnapshot;
  transformationSteps: TransformationLog[];
  outputHash: string;
  timestamp: string;
}

export interface DataSnapshot {
  dataHash: string;
  dataSource: string;
  timestamp: string;
  version: string;
  schema: Record<string, any>;
}

export interface TransformationLog {
  stepId: string;
  operation: string;
  inputHash: string;
  outputHash: string;
  parameters: Record<string, any>;
  timestamp: string;
}

export interface ComplianceCheck {
  ruleId: string;
  ruleName: string;
  status: 'PASS' | 'FAIL' | 'WARNING';
  details: string;
  timestamp: string;
}

export interface HumanReview {
  reviewerId: string;
  reviewerName: string;
  action: 'APPROVE' | 'REJECT' | 'MODIFY';
  comments: string;
  timestamp: string;
  signature: string;
}

// Agent Types
export interface AgentBase {
  id: string;
  name: string;
  version: string;
  inputSchema: Record<string, any>;
  outputSchema: Record<string, any>;
  execute(input: any): Promise<AgentOutput>;
}

export interface AgentOutput {
  success: boolean;
  data: any;
  metadata: {
    executionTime: number;
    modelVersion?: string;
    confidence?: number;
    provenance?: ProvenanceChain;
  };
  errors?: string[];
}

// MCP Orchestrator Types
export interface DAGNode {
  id: string;
  agentId: string;
  dependencies: string[];
  input: any;
  output?: any;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  retryCount: number;
  maxRetries: number;
}

export interface DAGExecution {
  id: string;
  status: 'RUNNING' | 'COMPLETED' | 'FAILED';
  nodes: DAGNode[];
  startTime: string;
  endTime?: string;
  auditTrail: AuditLog[];
}

// Security Types
export interface TenantSecurity {
  tenantId: string;
  encryptionKey: string;
  keyRotationDate: string;
  accessPolicies: AccessPolicy[];
  auditSettings: AuditSettings;
}

export interface AccessPolicy {
  resource: string;
  permissions: string[];
  conditions: Record<string, any>;
}

export interface AuditSettings {
  logLevel: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  retentionDays: number;
  encryptionEnabled: boolean;
}

// Database Types
export interface DatabaseSecurity {
  piiEncryption: {
    algorithm: 'AES-256-GCM';
    keyRotation: '30-days';
    hsmBacked: boolean;
  };
  tenantIsolation: {
    rlsEnabled: boolean;
    tenantKeyDerivation: 'HKDF-SHA256';
    crossTenantAccess: 'BLOCKED';
  };
  networkSecurity: {
    vpcIsolation: boolean;
    encryptedConnections: 'TLS-1.3';
    apiGateway: 'WAF-protected';
  };
}

// Performance Types
export interface PerformanceOptimization {
  l1Cache: {
    hotQueries: 'Redis-Cluster';
    ttl: '5-minutes';
    hitRate: '>90%';
  };
  vectorOptimization: {
    indexing: 'HNSW-Index';
    quantization: 'INT8';
    sharding: 'tenant-based';
  };
  asyncProcessing: {
    documentIngest: 'background-job';
    llmGeneration: 'streaming-response';
    auditLogging: 'async-write';
  };
}

// LLM Types
export interface LLMConfig {
  provider: 'openrouter' | 'openai' | 'anthropic';
  model: string;
  apiKey: string;
  maxTokens: number;
  temperature: number;
  topP: number;
  frequencyPenalty: number;
  presencePenalty: number;
}

export interface LLMResponse {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  timestamp: string;
  provenance: ProvenanceChain;
}

// Vector Database Types
export interface VectorDocument {
  id: string;
  content: string;
  metadata: {
    source: string;
    type: string;
    tenantId: string;
    timestamp: string;
    tags: string[];
  };
  embedding: number[];
}

export interface VectorSearchResult {
  id: string;
  score: number;
  content: string;
  metadata: Record<string, any>;
}

// Audit Types
export interface AuditLog {
  id: string;
  timestamp: string;
  tenantId: string;
  userId: string;
  action: string;
  resource: string;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  hash: string;
  signature: string;
}

// API Types
export interface APIRequest {
  tenantId: string;
  userId: string;
  requestId: string;
  timestamp: string;
  data: any;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  metadata: {
    requestId: string;
    timestamp: string;
    executionTime: number;
    provenance?: ProvenanceChain;
  };
}

// Fund Types
export interface Fund {
  isin: string;
  name: string;
  manager: string;
  classification: SFDRClassification;
  paiIndicators: PAIIndicator[];
  documents: FundDocument[];
  lastUpdated: string;
}

export interface FundDocument {
  id: string;
  name: string;
  type: 'PROSPECTUS' | 'KIID' | 'ANNUAL_REPORT' | 'SFDR_DISCLOSURE';
  url: string;
  hash: string;
  uploadDate: string;
  processed: boolean;
}

// MSCI Data Types
export interface MSCIData {
  isin: string;
  esgScore: number;
  esgRating: string;
  esgCategory: string;
  climateScore?: number;
  climateRating?: string;
  governanceScore?: number;
  governanceRating?: string;
  socialScore?: number;
  socialRating?: string;
  controversyScore?: number;
  controversyRating?: string;
  lastUpdated: string;
  dataSource: 'MSCI';
}

// Error Types
export interface SFDRErrorData {
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp: string;
  requestId: string;
}

export class SFDRError extends Error {
  public code: string;
  public details?: Record<string, any>;
  public timestamp: string;
  public requestId: string;

  constructor(data: SFDRErrorData) {
    super(data.message);
    this.name = 'SFDRError';
    this.code = data.code;
    this.details = data.details;
    this.timestamp = data.timestamp;
    this.requestId = data.requestId;
  }
}

// Configuration Types
export interface AppConfig {
  environment: 'development' | 'staging' | 'production';
  database: {
    url: string;
    encryptionKey: string;
  };
  llm: LLMConfig;
  vectorDb: {
    url: string;
    apiKey: string;
    indexName: string;
  };
  redis: {
    url: string;
    password?: string;
  };
  security: {
    jwtSecret: string;
    hsmEndpoint?: string;
    hsmApiKey?: string;
  };
  monitoring: {
    logLevel: string;
    metricsEnabled: boolean;
  };
}

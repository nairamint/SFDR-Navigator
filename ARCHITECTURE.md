# SFDR Navigator - Architecture Document

## System Overview

SFDR Navigator is built as a microservices architecture with event-driven communication, designed for regulatory compliance, auditability, and scalability. The system follows the MCP (Model Context Protocol) orchestration pattern with agent-based processing.

## Core Architecture Principles

1. **Agent-First Design**: All processing is done through specialized agents with clear input/output contracts
2. **Audit-First**: Every operation generates signed, immutable audit trails
3. **Tenant Isolation**: Complete data isolation with per-tenant encryption
4. **Reproducibility**: All outputs include deterministic snapshots for regulatory compliance
5. **Evidence-Based**: Every classification and calculation must have traceable evidence

## Component Architecture

### 1. Frontend Layer (Loveable UI)

**Technology Stack:**
- Next.js 14 with TypeScript
- Tailwind CSS for styling
- React Query for state management
- Vercel for hosting and edge functions

**Key Components:**
- Landing page with demo flow
- Fund input form (ISIN + document URL)
- Results display with evidence mapping
- XAI provenance viewer
- Audit trail explorer

### 2. API Gateway (Vercel Edge Functions)

**Functions:**
- `/api/llm-rag`: Main RAG pipeline endpoint
- `/api/orchestrator`: DAG execution and status
- `/api/auth`: Authentication and tenant management
- `/api/audit`: Audit log retrieval

**Security:**
- JWT token validation
- Rate limiting per tenant
- Request/response encryption

### 3. Orchestrator Service (MCP Orchestrator)

**Responsibilities:**
- DAG construction from pipeline definitions
- Agent task scheduling and execution
- Workflow state management
- Error handling and retry logic

**Key Features:**
- Dynamic DAG generation based on input type
- Parallel execution where possible
- Circuit breaker pattern for external services
- Audit logging for all orchestration events

### 4. Agent Library

**Core Agents:**

#### Ingest Agent
- **Input**: Document URL, ISIN
- **Output**: Raw document, extracted text, metadata
- **Process**: Download → OCR → Text extraction → Chunking
- **Storage**: Raw doc to blob store, text to vector DB

#### Normalize Agent
- **Input**: Raw extracted text
- **Output**: Canonicalized data structures
- **Process**: Entity extraction, standardization, validation
- **Tools**: ESG-BERT, custom NLP models

#### PAI Engine Agent
- **Input**: Canonicalized fund data
- **Output**: 12 PAI metrics with calculation provenance
- **Process**: Metric calculation, formula application, validation
- **Compliance**: MSCI methodology mapping

#### Narrative Agent (RAG)
- **Input**: PAI context + evidence snippets
- **Output**: Narrative draft with MCP.evidence[] mapping
- **Process**: RAG retrieval → LLM generation → Evidence linking
- **Quality**: Confidence scoring, hallucination detection

#### Audit Agent
- **Input**: All intermediate artifacts
- **Output**: Signed audit trail
- **Process**: Hash generation → HSM signing → Immutable storage

### 5. Data Layer

#### Vector Database (Pinecone/Milvus)
- **Purpose**: Document embeddings and semantic search
- **Structure**: Per-tenant namespaces
- **Performance**: <200ms retrieval latency (95th percentile)
- **Security**: Encryption at rest, tenant isolation

#### Object Storage (Azure Blob/S3)
- **Purpose**: Raw document storage
- **Structure**: Tenant-prefixed buckets
- **Security**: Server-side encryption, access logging
- **Retention**: Configurable retention policies

#### Relational Database (Supabase)
- **Purpose**: Metadata, audit logs, user management
- **Schema**: Multi-tenant with row-level security
- **Features**: Real-time subscriptions, built-in auth

### 6. Model Registry (MLflow)

**Components:**
- Model versioning and lineage
- Performance tracking
- Prompt template management
- Reproducible snapshot storage

**Integration:**
- Model deployment automation
- A/B testing framework
- Performance monitoring

## Data Flow

### 1. Document Processing Pipeline

```
User Input (ISIN + URL)
    ↓
API Gateway (/api/llm-rag)
    ↓
Orchestrator (DAG Construction)
    ↓
Ingest Agent
├── Download document
├── OCR processing
├── Text extraction
└── Store raw + extracted
    ↓
Normalize Agent
├── Entity extraction
├── Data standardization
└── Validation
    ↓
PAI Engine Agent
├── Metric calculation
├── Formula application
└── Provenance tracking
    ↓
Narrative Agent (RAG)
├── Evidence retrieval
├── LLM generation
├── Evidence mapping
└── Confidence scoring
    ↓
Audit Agent
├── Artifact signing
├── Audit trail creation
└── Immutable storage
    ↓
Response (Narrative + Evidence + Audit)
```

### 2. Evidence Chain Structure

```json
{
  "classification": {
    "type": "SFDR_ARTICLE_8",
    "confidence": 0.95,
    "evidence_chain": [
      {
        "doc_hash": "sha256:abc123...",
        "doc_url": "https://example.com/doc.pdf",
        "page_number": 15,
        "extracted_snippet": "This fund promotes environmental characteristics...",
        "extraction_method": "OCR + NLP",
        "confidence": 0.92
      }
    ]
  }
}
```

### 3. MCP Evidence Mapping

```json
{
  "narrative": "The fund demonstrates strong alignment with Article 8 criteria...",
  "mcp_evidence": [
    {
      "token_span": [0, 45],
      "evidence_pointer": "doc_hash:abc123:page:15:line:3",
      "confidence": 0.95
    }
  ],
  "reproducible_snapshot": {
    "model_id": "gpt-4-1106-preview",
    "model_version": "2024-01-15",
    "prompt_id": "sfdr_narrative_v1.2",
    "prompt_version": "2024-01-10",
    "retrieval_snapshot_id": "ret_20240115_123456",
    "seed": 42,
    "output_hash": "sha256:def456..."
  }
}
```

## Security Architecture

### 1. Authentication & Authorization

- **Supabase Auth**: JWT-based authentication
- **Tenant Isolation**: Row-level security in database
- **API Keys**: Stored in Vercel/Supabase secrets only

### 2. Data Encryption

- **At Rest**: AES-256-GCM encryption
- **In Transit**: TLS 1.3
- **Per-Tenant Keys**: Azure Key Vault HSM for key management

### 3. Audit & Compliance

- **Immutable Logs**: Append-only audit trail
- **HSM Signing**: All artifacts signed with hardware security modules
- **PII Protection**: Automated redaction before LLM processing

## Performance Requirements

### Latency Targets

- **API Response**: <2s (95th percentile)
- **Vector Retrieval**: <200ms (95th percentile)
- **LLM Generation**: <5s (95th percentile)
- **Document Processing**: <30s (95th percentile)

### Scalability

- **Concurrent Users**: 100+ simultaneous users
- **Document Processing**: 1000+ documents/day
- **Storage**: Petabyte-scale document storage
- **Vector Database**: 10M+ embeddings

## Monitoring & Observability

### Metrics

- **Business Metrics**: Processing success rate, accuracy scores
- **Technical Metrics**: Latency, throughput, error rates
- **Security Metrics**: Authentication failures, data access patterns

### Logging

- **Structured Logging**: JSON format with correlation IDs
- **Audit Logging**: All data access and modifications
- **Performance Logging**: Detailed timing for optimization

### Alerting

- **Error Rate Alerts**: >1% error rate triggers alert
- **Latency Alerts**: >2s response time triggers alert
- **Security Alerts**: Unusual access patterns trigger alert

## Deployment Architecture

### Environments

1. **Development**: Local development with mock services
2. **Staging**: Full integration testing environment
3. **Production**: Live environment with full security

### Infrastructure

- **Vercel**: Frontend and edge functions
- **Supabase**: Database and authentication
- **Azure**: Blob storage and Key Vault
- **Pinecone**: Vector database
- **MLflow**: Model registry

### CI/CD Pipeline

1. **Code Quality**: Lint, type-check, unit tests
2. **Security**: No-label-leakage scan, PII detection
3. **Integration**: End-to-end tests with sample data
4. **Deployment**: Automated deployment to staging
5. **Production**: Manual approval required

## Compliance & Governance

### Regulatory Compliance

- **SFDR Compliance**: Full coverage of Article 6/8/9 requirements
- **ESMA Requirements**: Audit-ready evidence and provenance
- **ISO 27001**: Security controls and documentation

### Model Governance

- **Version Control**: All models and prompts versioned
- **Performance Monitoring**: Continuous accuracy tracking
- **Bias Detection**: Automated bias and fairness testing
- **Explainability**: Full XAI provenance for all outputs

## Future Enhancements

### Phase 2 Features

- **Multi-Regulatory Support**: Extend beyond SFDR
- **Advanced XAI**: Interactive provenance exploration
- **Consultant IP Vault**: Secure workflow sharing
- **Real-time Analytics**: Live compliance monitoring

### Technical Improvements

- **Edge Computing**: Local processing for sensitive data
- **Federated Learning**: Privacy-preserving model training
- **Blockchain Integration**: Immutable audit trails
- **Advanced NLP**: Domain-specific language models

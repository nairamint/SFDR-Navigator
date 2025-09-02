# API Specification: /api/llm-rag

## Overview
The main RAG pipeline endpoint that processes fund documents and generates SFDR compliance narratives with evidence mapping.

## Endpoint
`POST /api/llm-rag`

## Request

### Headers
```
Content-Type: application/json
Authorization: Bearer <jwt_token>
X-Tenant-ID: <tenant_id>
```

### Body
```json
{
  "isin": "LU1534103137",
  "document_url": "https://example.com/fund-document.pdf",
  "options": {
    "include_pai_calculation": true,
    "include_evidence_mapping": true,
    "confidence_threshold": 0.8
  }
}
```

## Response

### Success (200)
```json
{
  "status": "success",
  "data": {
    "narrative": "The fund demonstrates strong alignment with Article 8 criteria...",
    "mcp_evidence": [
      {
        "token_span": [0, 45],
        "evidence_pointer": "doc_hash:abc123:page:15:line:3",
        "confidence": 0.95
      }
    ],
    "pai_metrics": {
      "greenhouse_gas_emissions": {
        "value": 0.15,
        "unit": "tCO2e/EUR",
        "confidence": 0.92,
        "evidence_chain": [...]
      }
    },
    "classification": {
      "type": "SFDR_ARTICLE_8",
      "confidence": 0.95,
      "evidence_chain": [...]
    },
    "reproducible_snapshot": {
      "model_id": "gpt-4-1106-preview",
      "model_version": "2024-01-15",
      "prompt_id": "sfdr_narrative_v1.2",
      "prompt_version": "2024-01-10",
      "retrieval_snapshot_id": "ret_20240115_123456",
      "seed": 42,
      "output_hash": "sha256:def456..."
    },
    "processing_time_ms": 1500,
    "retrieval_latency_ms": 180
  }
}
```

### Error (400/500)
```json
{
  "status": "error",
  "error": {
    "code": "INVALID_INPUT",
    "message": "Invalid ISIN format",
    "details": {...}
  }
}
```

## Processing Pipeline

1. **Input Validation**
   - Validate ISIN format
   - Check document URL accessibility
   - Verify tenant permissions

2. **Document Ingestion**
   - Download document from URL
   - Perform OCR if needed
   - Extract text and metadata
   - Store raw document in blob storage

3. **Text Processing**
   - Chunk document into searchable segments
   - Generate embeddings for each chunk
   - Store in vector database with tenant namespace

4. **PAI Calculation**
   - Extract relevant data from document
   - Calculate 12 mandatory PAI metrics
   - Generate evidence chain for each calculation

5. **RAG Narrative Generation**
   - Retrieve relevant evidence snippets
   - Generate narrative using LLM
   - Map tokens to evidence pointers
   - Calculate confidence scores

6. **Audit & Snapshot**
   - Create reproducible snapshot
   - Sign artifacts with HSM
   - Store audit trail

## Performance Requirements

- **Response Time**: <2s (95th percentile)
- **Retrieval Latency**: <200ms (95th percentile)
- **Document Processing**: <30s (95th percentile)

## Security

- All API keys stored server-side only
- Per-tenant data isolation
- Request/response encryption
- Rate limiting per tenant

## Error Handling

- Graceful degradation for external service failures
- Circuit breaker pattern for LLM calls
- Retry logic with exponential backoff
- Detailed error logging for debugging

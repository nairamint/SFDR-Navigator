# SFDR Navigator

**The only agent-first platform that writes, explains, and protects every SFDR disclosure.**

## Overview

SFDR Navigator is a modular, agent-centric GRC workbench that delivers end-to-end SFDR compliance, PAI calculation, fund classification and real-time risk analytics. Built with MCP orchestration, XAI provenance, and zero-touch per-tenant encryption.

## Architecture

```
┌─────────────────┐    ┌────────────────────┐
│   Loveable UI   │◄──►│  CDN & Web App SSR │
│  (Landing + UX) │    └────────────────────┘
└─────────┬───────┘
          │
          │ Frontend API calls (HTTPS, auth token)
          ▼
┌─────────┴───────────┐
│   API Gateway / Edge│   ← Vercel Edge Functions
└─────────┬───────────┘
          │
┌─────────┴───────────────────┐
│                             │
┌─────▼─────┐         ┌───────▼───────┐
│Orchestrator│         │ Auth & Store  │
│(MCP Orchestrator)    │  (Supabase)   │
│- builds DAG, schedules agents│- tenant user │
│- executes Agent tasks│- secrets     │
└─────┬─────┘         └───────┬───────┘
      │                      │
      │                      │
┌─────▼──────┐    ┌────────────────┐    ┌─────▼─────┐
│ Agent Lib  │───►│ Retrieval /    │    │ Model     │
│ (Ingest,   │    │ Vector DB      │    │ Registry  │
│ Normalize, │    │(Pinecone/Milvus/│    │ (MLflow) │
│ PAIEngine, │    │ Weaviate)      │    └─────┬─────┘
│ Narrative, │    └────────────────┘          │
│ XAI, Audit)│            ▲ embeddings       │
└─────┬──────┘            │                   │
      │                   ▼                   │
      │             ┌─────┼────┐              │
      │             │  Docs    │              │
      │             │ Ingest   │              │
      │             │ (PDF→OCR/│              │
      │             │  extractor)             │
      │             └─────┬────┘              │
      ▼                   │                   ▼
┌─────┬───────┐    ┌──────▼──────┐    ┌────────┴────────┐
│ PAI Engine  │    │ ESG NLP /   │    │ LLM Cluster /    │
│ (calcs)     │    │ ESG-BERT    │    │ LLM (OpenAI +    │
│ (MSCI mapping)   │ topic model │    │ private fine-tunes)│
└──────┬──────┘    └─────────────┘    └────────┴────────┘
       │                                        │
       ▼                                        ▼
┌──────┴───────┐                        ┌───────┴────────┐
│ XAI Provenance│◄─── Audit Logger ─────►│  Repro Snapshot │
│ UI & Reports  │                        │  & Artifact DB  │
└───────────────┘                        └─────────────────┘
```

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.9+
- Docker (for local development)
- Vercel CLI
- Supabase CLI

### Environment Setup

1. Clone the repository:
```bash
git clone <repo-url>
cd sfdr-navigator
```

2. Install dependencies:
```bash
npm install
pip install -r requirements.txt
```

3. Set up environment variables:
```bash
cp .env.example .env.local
# Fill in your environment variables
```

4. Start development servers:
```bash
npm run dev
```

## Core Components

### MVP Scope (Priority A)

- **FR-001**: MCP Orchestrator (basic DAG runner and UI execution plan)
- **FR-002**: Agent Library core agents: Ingest, Normalize, PAIEngine, Narrative (RAG), Audit
- **FR-003**: PAI Calculation Engine computing the 12 PAI metrics (document-backed)
- **FR-004**: XAI Provenance drill-down (basic ProvenanceTree)
- **FR-007**: Audit Trail (signed artifact hash, append-only)
- **FR-011**: LLM Narrative Agent (RAG) producing MCP.evidence[] token→evidence mapping
- **FR-012**: Prompt Manager minimal (versioning + test harness)
- **FR-013**: Model Registry (MLflow basic integration)
- **FR-014**: Embeddings Store & Retriever (tenant namespace, retrieval <200ms 95th)
- **FR-019**: Reproducible Inference Snapshot generation and storage

## Development

### Branching Strategy

- `main`: Protected, production-ready code
- `staging`: Auto-deploys to staging environment
- `feature/*`: Feature development branches

### CI/CD Pipeline

- Lint, type-check, unit-tests
- No-label-leakage scan (fail on stated_sfdr|ground_truth|sfdr_label_in)
- Prompt harness test (basic)
- Build + artifact upload

### Testing

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:unit
npm run test:integration
npm run test:e2e
```

## Deployment

### Staging

Merges to `staging` branch automatically deploy to staging environment.

### Production

Protected `main` branch requires manual approval and passing production-level checks.

## Security

- Per-tenant encryption with Azure Key Vault HSM
- Append-only audit logs with signed artifacts
- PII redaction in user-facing artifacts
- No LLM keys in client code

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Run tests: `npm test`
4. Submit a PR to `staging`

## License

[License details to be added]

## Support

For support and questions, please contact [contact information to be added].

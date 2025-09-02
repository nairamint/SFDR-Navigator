# ADR-0001: MCP Orchestrator Architecture

## Status
Accepted

## Context
The SFDR Navigator requires a robust orchestration system to coordinate multiple AI agents for document processing, PAI calculation, and narrative generation. We need to choose between traditional workflow engines and the Model Context Protocol (MCP) approach.

## Decision
We will implement an MCP-based orchestrator that provides:
- Agent-first design with clear input/output contracts
- Dynamic DAG construction based on input type
- Audit logging for all orchestration events
- Reproducible execution with deterministic snapshots

## Consequences

### Positive
- Clear separation of concerns between agents
- Easy to add new agents without changing core orchestration
- Built-in audit trail for regulatory compliance
- Scalable and maintainable architecture

### Negative
- Additional complexity in agent communication
- Need for careful error handling and retry logic
- Potential performance overhead from agent coordination

## Implementation Details
- Use Node.js with TypeScript for the orchestrator service
- Implement agent contracts using Zod schemas
- Store execution state in Supabase with audit logging
- Use Vercel Edge Functions for API endpoints

## Related
- FR-001: MCP Orchestrator
- FR-002: Agent Library
- FR-007: Audit Trail

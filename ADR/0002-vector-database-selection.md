# ADR-0002: Vector Database Selection

## Status
Accepted

## Context
We need a vector database to store document embeddings and enable semantic search for evidence retrieval. The system must support per-tenant namespaces, encryption at rest, and sub-200ms retrieval latency.

## Decision
We will use Pinecone as the primary vector database with the following configuration:
- Pinecone for production (managed service, high performance)
- ChromaDB for local development and testing
- Adapter pattern to support future migration to Milvus/Weaviate

## Consequences

### Positive
- Pinecone provides excellent performance and reliability
- Managed service reduces operational overhead
- Built-in encryption and security features
- Easy scaling and maintenance

### Negative
- Vendor lock-in with Pinecone
- Potential cost scaling with usage
- Dependency on external service availability

## Implementation Details
- Use Pinecone client SDK for Node.js and Python
- Implement adapter pattern for database abstraction
- Configure per-tenant namespaces with proper isolation
- Set up monitoring for retrieval latency and accuracy

## Related
- FR-014: Embeddings Store & Retriever
- Performance requirement: <200ms retrieval latency (95th percentile)

import { supabaseAdmin, performanceMonitor } from '@/lib/supabase';
import { VectorDocument, VectorSearchResult } from '@/types';
import { pipeline } from '@xenova/transformers';

export class VectorDatabaseService {
  private embeddingModel: any = null;
  private cache: Map<string, VectorSearchResult[]> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  private readonly MAX_CACHE_SIZE = 1000;

  constructor() {
    this.initializeEmbeddingModel();
  }

  /**
   * Initialize the embedding model for text vectorization
   */
  private async initializeEmbeddingModel() {
    try {
      // Use a lightweight model for fast embeddings
      this.embeddingModel = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      console.log('Embedding model initialized successfully');
    } catch (error) {
      console.error('Failed to initialize embedding model:', error);
      throw error;
    }
  }

  /**
   * Generate embeddings for text content
   */
  async generateEmbedding(text: string): Promise<number[]> {
    if (!this.embeddingModel) {
      await this.initializeEmbeddingModel();
    }

    try {
      const output = await this.embeddingModel(text, {
        pooling: 'mean',
        normalize: true,
      });
      
      return Array.from(output.data);
    } catch (error) {
      console.error('Failed to generate embedding:', error);
      throw error;
    }
  }

  /**
   * Store document with embeddings in vector database
   */
  async storeDocument(
    document: Omit<VectorDocument, 'embedding'>,
    tenantId: string
  ): Promise<string> {
    const startTime = Date.now();
    const queryId = `store_${document.id}`;
    performanceMonitor.startQuery(queryId);

    try {
      // Generate embedding for the document content
      const embedding = await this.generateEmbedding(document.content);

      // Store in Supabase with pgvector
      const { data, error } = await supabaseAdmin
        .from('embeddings')
        .insert({
          id: document.id,
          document_id: document.id,
          content: document.content,
          embedding,
          metadata: document.metadata,
          tenant_id: tenantId,
          created_at: new Date().toISOString(),
        });

      if (error) {
        throw new Error(`Failed to store document: ${error.message}`);
      }

      const duration = performanceMonitor.endQuery(queryId);
      performanceMonitor.logSlowQuery(queryId, duration, 1000);

      console.log(`Document stored successfully in ${duration}ms`);

      // Clear cache for this tenant to ensure fresh results
      this.clearTenantCache(tenantId);

      return document.id;

    } catch (error) {
      console.error('Failed to store document:', error);
      throw error;
    }
  }

  /**
   * Search for similar documents using vector similarity
   */
  async searchDocuments(
    query: string,
    tenantId: string,
    options: {
      limit?: number;
      threshold?: number;
      filters?: Record<string, any>;
    } = {}
  ): Promise<VectorSearchResult[]> {
    const startTime = Date.now();
    const queryId = `search_${tenantId}_${Date.now()}`;
    performanceMonitor.startQuery(queryId);

    try {
      const { limit = 10, threshold = 0.7, filters = {} } = options;

      // Check cache first
      const cacheKey = this.generateCacheKey(query, tenantId, options);
      if (this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey)!;
        const duration = performanceMonitor.endQuery(queryId);
        console.log(`Cache hit for search query in ${duration}ms`);
        return cached;
      }

      // Generate embedding for the query
      const queryEmbedding = await this.generateEmbedding(query);

      // Build the search query with tenant isolation and filters
      let searchQuery = supabaseAdmin
        .rpc('match_documents', {
          query_embedding: queryEmbedding,
          match_threshold: threshold,
          match_count: limit,
          tenant_filter: tenantId,
        });

      // Apply additional filters if provided
      if (Object.keys(filters).length > 0) {
        searchQuery = searchQuery.filter('metadata', 'cs', JSON.stringify(filters));
      }

      const { data, error } = await searchQuery;

      if (error) {
        throw new Error(`Search failed: ${error.message}`);
      }

      // Transform results to VectorSearchResult format
      const results: VectorSearchResult[] = (data || []).map((item: any) => ({
        id: item.id,
        score: item.similarity,
        content: item.content,
        metadata: item.metadata,
      }));

      // Cache the results
      this.cache.set(cacheKey, results);

      const duration = performanceMonitor.endQuery(queryId);
      performanceMonitor.logSlowQuery(queryId, duration, 200); // 200ms threshold for search

      console.log(`Search completed in ${duration}ms, found ${results.length} results`);

      return results;

    } catch (error) {
      console.error('Search failed:', error);
      throw error;
    }
  }

  /**
   * Batch store multiple documents for better performance
   */
  async batchStoreDocuments(
    documents: Array<Omit<VectorDocument, 'embedding'>>,
    tenantId: string
  ): Promise<string[]> {
    const startTime = Date.now();
    const queryId = `batch_store_${tenantId}_${Date.now()}`;
    performanceMonitor.startQuery(queryId);

    try {
      // Generate embeddings for all documents
      const documentsWithEmbeddings = await Promise.all(
        documents.map(async (doc) => ({
          ...doc,
          embedding: await this.generateEmbedding(doc.content),
        }))
      );

      // Prepare batch insert data
      const batchData = documentsWithEmbeddings.map((doc) => ({
        id: doc.id,
        document_id: doc.id,
        content: doc.content,
        embedding: doc.embedding,
        metadata: doc.metadata,
        tenant_id: tenantId,
        created_at: new Date().toISOString(),
      }));

      // Batch insert into Supabase
      const { data, error } = await supabaseAdmin
        .from('embeddings')
        .insert(batchData);

      if (error) {
        throw new Error(`Batch store failed: ${error.message}`);
      }

      const duration = performanceMonitor.endQuery(queryId);
      performanceMonitor.logSlowQuery(queryId, duration, 5000); // 5s threshold for batch operations

      console.log(`Batch stored ${documents.length} documents in ${duration}ms`);

      // Clear cache for this tenant
      this.clearTenantCache(tenantId);

      return documents.map(doc => doc.id);

    } catch (error) {
      console.error('Batch store failed:', error);
      throw error;
    }
  }

  /**
   * Delete document from vector database
   */
  async deleteDocument(documentId: string, tenantId: string): Promise<void> {
    try {
      const { error } = await supabaseAdmin
        .from('embeddings')
        .delete()
        .eq('id', documentId)
        .eq('tenant_id', tenantId);

      if (error) {
        throw new Error(`Failed to delete document: ${error.message}`);
      }

      // Clear cache for this tenant
      this.clearTenantCache(tenantId);

      console.log(`Document ${documentId} deleted successfully`);

    } catch (error) {
      console.error('Failed to delete document:', error);
      throw error;
    }
  }

  /**
   * Update document in vector database
   */
  async updateDocument(
    documentId: string,
    updates: Partial<VectorDocument>,
    tenantId: string
  ): Promise<void> {
    try {
      const updateData: any = {
        updated_at: new Date().toISOString(),
      };

      // If content changed, regenerate embedding
      if (updates.content) {
        updateData.content = updates.content;
        updateData.embedding = await this.generateEmbedding(updates.content);
      }

      // Update metadata if provided
      if (updates.metadata) {
        updateData.metadata = updates.metadata;
      }

      const { error } = await supabaseAdmin
        .from('embeddings')
        .update(updateData)
        .eq('id', documentId)
        .eq('tenant_id', tenantId);

      if (error) {
        throw new Error(`Failed to update document: ${error.message}`);
      }

      // Clear cache for this tenant
      this.clearTenantCache(tenantId);

      console.log(`Document ${documentId} updated successfully`);

    } catch (error) {
      console.error('Failed to update document:', error);
      throw error;
    }
  }

  /**
   * Get document by ID
   */
  async getDocument(documentId: string, tenantId: string): Promise<VectorDocument | null> {
    try {
      const { data, error } = await supabaseAdmin
        .from('embeddings')
        .select('*')
        .eq('id', documentId)
        .eq('tenant_id', tenantId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Document not found
        }
        throw new Error(`Failed to get document: ${error.message}`);
      }

      return {
        id: data.id,
        content: data.content,
        metadata: data.metadata,
        embedding: data.embedding,
      };

    } catch (error) {
      console.error('Failed to get document:', error);
      throw error;
    }
  }

  /**
   * Get statistics for a tenant
   */
  async getTenantStats(tenantId: string): Promise<{
    totalDocuments: number;
    totalEmbeddings: number;
    averageEmbeddingSize: number;
  }> {
    try {
      const { data, error } = await supabaseAdmin
        .from('embeddings')
        .select('embedding')
        .eq('tenant_id', tenantId);

      if (error) {
        throw new Error(`Failed to get tenant stats: ${error.message}`);
      }

      const totalDocuments = data.length;
      const totalEmbeddings = data.reduce((sum, doc) => sum + (doc.embedding?.length || 0), 0);
      const averageEmbeddingSize = totalDocuments > 0 ? totalEmbeddings / totalDocuments : 0;

      return {
        totalDocuments,
        totalEmbeddings,
        averageEmbeddingSize,
      };

    } catch (error) {
      console.error('Failed to get tenant stats:', error);
      throw error;
    }
  }

  /**
   * Generate cache key for search queries
   */
  private generateCacheKey(
    query: string,
    tenantId: string,
    options: Record<string, any>
  ): string {
    const { createHash } = require('crypto');
    const data = JSON.stringify({ query, tenantId, options });
    return createHash('sha256').update(data).digest('hex');
  }

  /**
   * Clear cache for a specific tenant
   */
  private clearTenantCache(tenantId: string): void {
    const keysToDelete: string[] = [];
    for (const [key] of this.cache) {
      if (key.includes(tenantId)) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.cache.delete(key));
  }

  /**
   * Clear all cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; hitRate: number } {
    return {
      size: this.cache.size,
      hitRate: 0, // Would need to track hits/misses for accurate rate
    };
  }

  /**
   * Optimize vector database performance
   */
  async optimizePerformance(): Promise<void> {
    try {
      // Create indexes for better performance
      await supabaseAdmin.rpc('create_vector_indexes');
      console.log('Vector database optimization completed');
    } catch (error) {
      console.error('Failed to optimize vector database:', error);
      throw error;
    }
  }
}

// Create singleton instance
export const vectorDbService = new VectorDatabaseService();

/**
 * ESG Embeddings Service
 * 
 * Custom implementation for ESG-specific embeddings and topic modeling
 * Priority: CRITICAL - Week 5-6 implementation
 * 
 * Provides:
 * - ESG-specific text embeddings
 * - Topic modeling for ESG content
 * - PAI signal extraction
 * - Semantic similarity for ESG documents
 * - Domain-specific vocabulary handling
 */

export interface ESGEmbedding {
  text: string;
  embedding: number[];
  topics: string[];
  esgScore: number;
  confidence: number;
  metadata: ESGMetadata;
}

export interface ESGMetadata {
  documentType: 'fund_prospectus' | 'esg_report' | 'pai_disclosure' | 'sustainability_report' | 'other';
  date: string;
  source: string;
  language: string;
  esgCategories: string[];
}

export interface TopicModel {
  topic: string;
  keywords: string[];
  weight: number;
  esgRelevance: number;
}

export interface PAISignal {
  indicator: string;
  value: number;
  confidence: number;
  source: string;
  methodology: string;
}

export interface EmbeddingConfig {
  embeddingDimension: number;
  minSimilarityThreshold: number;
  maxTopicsPerDocument: number;
  enablePAIExtraction: boolean;
  enableTopicModeling: boolean;
  esgVocabularyPath?: string;
}

export class ESGEmbeddingService {
  private config: EmbeddingConfig;
  private isInitialized: boolean = false;
  private esgVocabulary: Set<string> = new Set();
  private topicKeywords: Map<string, string[]> = new Map();

  constructor(config?: Partial<EmbeddingConfig>) {
    this.config = {
      embeddingDimension: 768,
      minSimilarityThreshold: 0.7,
      maxTopicsPerDocument: 5,
      enablePAIExtraction: true,
      enableTopicModeling: true,
      ...config
    };
  }

  /**
   * Initialize the ESG embedding service
   */
  async initialize(): Promise<void> {
    try {
      await this.loadESGVocabulary();
      await this.loadTopicKeywords();
      this.isInitialized = true;
      console.log('[INFO] ESG Embedding Service initialized successfully');
    } catch (error) {
      console.error('[ERROR] Failed to initialize ESG Embedding Service:', error);
      throw new Error(`ESG Embedding Service initialization failed: ${error.message}`);
    }
  }

  /**
   * Generate ESG embeddings for text
   */
  async generateEmbeddings(
    text: string, 
    metadata?: Partial<ESGMetadata>
  ): Promise<ESGEmbedding> {
    if (!this.isInitialized) {
      throw new Error('ESG Embedding Service not initialized. Call initialize() first.');
    }

    try {
      const embedding = await this.computeEmbedding(text);
      const topics = this.config.enableTopicModeling ? 
        await this.extractTopics(text) : [];
      const esgScore = this.calculateESGScore(text);
      const confidence = this.calculateConfidence(text, embedding);

      return {
        text,
        embedding,
        topics,
        esgScore,
        confidence,
        metadata: {
          documentType: 'other',
          date: new Date().toISOString(),
          source: 'unknown',
          language: 'en',
          esgCategories: this.extractESGCategories(text),
          ...metadata
        }
      };
    } catch (error) {
      console.error('[ERROR] Failed to generate ESG embeddings:', error);
      throw new Error(`ESG embedding generation failed: ${error.message}`);
    }
  }

  /**
   * Find similar ESG documents
   */
  async findSimilarESG(
    query: string, 
    documents: ESGEmbedding[], 
    topK: number = 5
  ): Promise<Array<{document: ESGEmbedding, similarity: number}>> {
    if (!this.isInitialized) {
      throw new Error('ESG Embedding Service not initialized. Call initialize() first.');
    }

    try {
      const queryEmbedding = await this.generateEmbeddings(query);
      const similarities = documents.map(doc => ({
        document: doc,
        similarity: this.calculateCosineSimilarity(queryEmbedding.embedding, doc.embedding)
      }));

      return similarities
        .filter(item => item.similarity >= this.config.minSimilarityThreshold)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, topK);
    } catch (error) {
      console.error('[ERROR] Failed to find similar ESG documents:', error);
      throw new Error(`Similarity search failed: ${error.message}`);
    }
  }

  /**
   * Extract PAI signals from text
   */
  async extractPAISignals(text: string): Promise<PAISignal[]> {
    if (!this.isInitialized) {
      throw new Error('ESG Embedding Service not initialized. Call initialize() first.');
    }

    if (!this.config.enablePAIExtraction) {
      return [];
    }

    try {
      const signals: PAISignal[] = [];
      const paiIndicators = this.getPAIIndicators();

      for (const indicator of paiIndicators) {
        const signal = this.extractPAISignal(text, indicator);
        if (signal) {
          signals.push(signal);
        }
      }

      return signals.sort((a, b) => b.confidence - a.confidence);
    } catch (error) {
      console.error('[ERROR] Failed to extract PAI signals:', error);
      throw new Error(`PAI signal extraction failed: ${error.message}`);
    }
  }

  /**
   * Get topic models for ESG content
   */
  async getTopicModels(text: string): Promise<TopicModel[]> {
    if (!this.isInitialized) {
      throw new Error('ESG Embedding Service not initialized. Call initialize() first.');
    }

    if (!this.config.enableTopicModeling) {
      return [];
    }

    try {
      const topics = await this.extractTopics(text);
      const topicModels: TopicModel[] = [];

      for (const topic of topics) {
        const keywords = this.topicKeywords.get(topic) || [];
        const weight = this.calculateTopicWeight(topic, text);
        const esgRelevance = this.calculateESGRelevance(topic);

        topicModels.push({
          topic,
          keywords,
          weight,
          esgRelevance
        });
      }

      return topicModels.sort((a, b) => b.weight - a.weight);
    } catch (error) {
      console.error('[ERROR] Failed to get topic models:', error);
      throw new Error(`Topic modeling failed: ${error.message}`);
    }
  }

  /**
   * Compute embedding vector for text
   */
  private async computeEmbedding(text: string): Promise<number[]> {
    // In a real implementation, this would use a pre-trained model
    // For now, we'll use a simplified approach based on ESG vocabulary
    
    const words = this.tokenize(text);
    const embedding = new Array(this.config.embeddingDimension).fill(0);
    
    for (let i = 0; i < words.length && i < this.config.embeddingDimension; i++) {
      const word = words[i].toLowerCase();
      const esgWeight = this.esgVocabulary.has(word) ? 2.0 : 1.0;
      embedding[i] = this.hashWord(word) * esgWeight;
    }

    // Normalize the embedding
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    if (magnitude > 0) {
      for (let i = 0; i < embedding.length; i++) {
        embedding[i] /= magnitude;
      }
    }

    return embedding;
  }

  /**
   * Extract topics from text
   */
  private async extractTopics(text: string): Promise<string[]> {
    const topics: string[] = [];
    const textLower = text.toLowerCase();

    // Check for ESG-related topics
    const esgTopics = [
      'environmental',
      'social',
      'governance',
      'sustainability',
      'carbon',
      'emissions',
      'biodiversity',
      'human_rights',
      'labor_practices',
      'corruption',
      'transparency'
    ];

    for (const topic of esgTopics) {
      if (textLower.includes(topic)) {
        topics.push(topic);
      }
    }

    // Check for SFDR-specific topics
    const sfdrTopics = [
      'pai_indicators',
      'article_8',
      'article_9',
      'sustainable_investment',
      'principal_adverse_impact'
    ];

    for (const topic of sfdrTopics) {
      if (textLower.includes(topic.replace('_', ' '))) {
        topics.push(topic);
      }
    }

    return topics.slice(0, this.config.maxTopicsPerDocument);
  }

  /**
   * Calculate ESG score for text
   */
  private calculateESGScore(text: string): number {
    const words = this.tokenize(text);
    let esgWordCount = 0;

    for (const word of words) {
      if (this.esgVocabulary.has(word.toLowerCase())) {
        esgWordCount++;
      }
    }

    return Math.min(1.0, esgWordCount / Math.max(1, words.length));
  }

  /**
   * Calculate confidence score
   */
  private calculateConfidence(text: string, embedding: number[]): number {
    const esgScore = this.calculateESGScore(text);
    const embeddingQuality = this.calculateEmbeddingQuality(embedding);
    
    return (esgScore + embeddingQuality) / 2;
  }

  /**
   * Calculate embedding quality
   */
  private calculateEmbeddingQuality(embedding: number[]): number {
    const nonZeroCount = embedding.filter(val => Math.abs(val) > 0.01).length;
    return nonZeroCount / embedding.length;
  }

  /**
   * Extract ESG categories from text
   */
  private extractESGCategories(text: string): string[] {
    const categories: string[] = [];
    const textLower = text.toLowerCase();

    if (textLower.includes('environmental') || textLower.includes('carbon') || textLower.includes('emissions')) {
      categories.push('Environmental');
    }

    if (textLower.includes('social') || textLower.includes('human') || textLower.includes('labor')) {
      categories.push('Social');
    }

    if (textLower.includes('governance') || textLower.includes('corruption') || textLower.includes('transparency')) {
      categories.push('Governance');
    }

    return categories;
  }

  /**
   * Calculate cosine similarity between embeddings
   */
  private calculateCosineSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      return 0;
    }

    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }

    if (norm1 === 0 || norm2 === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  /**
   * Get PAI indicators
   */
  private getPAIIndicators(): string[] {
    return [
      'carbon_footprint',
      'scope_1_ghg',
      'scope_2_ghg',
      'scope_3_ghg',
      'carbon_footprint_intensity',
      'ghg_intensity_investee_companies',
      'energy_consumption_intensity',
      'non_renewable_energy_consumption',
      'water_consumption_intensity',
      'hazardous_waste_ratio',
      'violations_of_un_global_compact',
      'lack_of_processes_and_compliance_mechanisms'
    ];
  }

  /**
   * Extract PAI signal for specific indicator
   */
  private extractPAISignal(text: string, indicator: string): PAISignal | null {
    const textLower = text.toLowerCase();
    const indicatorWords = indicator.split('_');

    // Check if indicator is mentioned
    const isMentioned = indicatorWords.some(word => textLower.includes(word));
    if (!isMentioned) {
      return null;
    }

    // Extract numeric value
    const numberMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:percent|%|million|billion|thousand)?/i);
    const value = numberMatch ? parseFloat(numberMatch[1]) : 0;

    // Calculate confidence based on context
    const confidence = this.calculatePAIConfidence(text, indicator);

    return {
      indicator,
      value,
      confidence,
      source: 'text_analysis',
      methodology: 'keyword_extraction'
    };
  }

  /**
   * Calculate PAI confidence
   */
  private calculatePAIConfidence(text: string, indicator: string): number {
    const textLower = text.toLowerCase();
    const indicatorWords = indicator.split('_');
    
    let confidence = 0.1; // Base confidence

    // Increase confidence for each indicator word found
    for (const word of indicatorWords) {
      if (textLower.includes(word)) {
        confidence += 0.2;
      }
    }

    // Increase confidence if numbers are present
    if (/\d+/.test(text)) {
      confidence += 0.3;
    }

    // Increase confidence for specific ESG terms
    if (textLower.includes('pai') || textLower.includes('principal adverse impact')) {
      confidence += 0.2;
    }

    return Math.min(1.0, confidence);
  }

  /**
   * Calculate topic weight
   */
  private calculateTopicWeight(topic: string, text: string): number {
    const textLower = text.toLowerCase();
    const topicWords = topic.split('_');
    
    let weight = 0;
    for (const word of topicWords) {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      const matches = textLower.match(regex);
      if (matches) {
        weight += matches.length;
      }
    }

    return Math.min(1.0, weight / 10); // Normalize to [0,1]
  }

  /**
   * Calculate ESG relevance for topic
   */
  private calculateESGRelevance(topic: string): number {
    const highRelevanceTopics = ['environmental', 'social', 'governance', 'sustainability', 'pai_indicators'];
    const mediumRelevanceTopics = ['carbon', 'emissions', 'biodiversity', 'human_rights', 'labor_practices'];
    
    if (highRelevanceTopics.includes(topic)) {
      return 1.0;
    } else if (mediumRelevanceTopics.includes(topic)) {
      return 0.7;
    } else {
      return 0.3;
    }
  }

  /**
   * Tokenize text into words
   */
  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2);
  }

  /**
   * Hash word to number
   */
  private hashWord(word: string): number {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      const char = word.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash) / 2147483647; // Normalize to [0,1]
  }

  /**
   * Load ESG vocabulary
   */
  private async loadESGVocabulary(): Promise<void> {
    const esgWords = [
      'environmental', 'social', 'governance', 'sustainability', 'esg',
      'carbon', 'emissions', 'greenhouse', 'gas', 'climate', 'change',
      'biodiversity', 'ecosystem', 'pollution', 'waste', 'recycling',
      'renewable', 'energy', 'efficiency', 'conservation', 'protection',
      'human', 'rights', 'labor', 'diversity', 'inclusion', 'equality',
      'fair', 'trade', 'ethical', 'responsible', 'transparency',
      'corruption', 'bribery', 'compliance', 'regulation', 'policy',
      'stakeholder', 'community', 'impact', 'assessment', 'reporting',
      'pai', 'principal', 'adverse', 'impact', 'indicators', 'metrics',
      'article', 'sfdr', 'sustainable', 'finance', 'disclosure'
    ];

    for (const word of esgWords) {
      this.esgVocabulary.add(word);
    }
  }

  /**
   * Load topic keywords
   */
  private async loadTopicKeywords(): Promise<void> {
    this.topicKeywords.set('environmental', ['carbon', 'emissions', 'climate', 'biodiversity', 'pollution']);
    this.topicKeywords.set('social', ['human', 'rights', 'labor', 'diversity', 'community']);
    this.topicKeywords.set('governance', ['transparency', 'corruption', 'compliance', 'policy']);
    this.topicKeywords.set('sustainability', ['sustainable', 'renewable', 'efficiency', 'conservation']);
    this.topicKeywords.set('pai_indicators', ['pai', 'principal', 'adverse', 'impact', 'metrics']);
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<EmbeddingConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current configuration
   */
  getConfig(): EmbeddingConfig {
    return { ...this.config };
  }
}

/**
 * Factory function to create ESG Embedding Service instances
 */
export function createESGEmbeddingService(config?: Partial<EmbeddingConfig>): ESGEmbeddingService {
  return new ESGEmbeddingService(config);
}

/**
 * Utility function to validate ESG text
 */
export function validateESGText(text: string): boolean {
  const esgKeywords = ['environmental', 'social', 'governance', 'sustainability', 'esg'];
  const textLower = text.toLowerCase();
  return esgKeywords.some(keyword => textLower.includes(keyword));
}

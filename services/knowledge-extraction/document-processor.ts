import { RegulatoryDocument, ExtractedEntity, EntityRelationship } from './regulatory-api-client';
import { createClient } from '@supabase/supabase-js';

export interface DocumentProcessingResult {
  documentId: string;
  processedContent: string;
  extractedEntities: ExtractedEntity[];
  relationships: EntityRelationship[];
  metadata: Record<string, any>;
  processingDate: string;
  confidence: number;
}

export interface ProcessingOptions {
  extractEntities: boolean;
  extractRelationships: boolean;
  extractKeywords: boolean;
  extractReferences: boolean;
  language: 'en' | 'fr' | 'de' | 'es' | 'it';
  confidenceThreshold: number;
}

export class DocumentProcessor {
  private supabase: any;

  constructor() {
    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  }

  /**
   * Process a regulatory document and extract structured information
   */
  async processDocument(
    document: RegulatoryDocument,
    options: ProcessingOptions = {
      extractEntities: true,
      extractRelationships: true,
      extractKeywords: true,
      extractReferences: true,
      language: 'en',
      confidenceThreshold: 0.7,
    }
  ): Promise<DocumentProcessingResult> {
    console.log(`Processing document: ${document.title}`);

    // Step 1: Clean and normalize content
    const processedContent = await this.cleanContent(document.content);

    // Step 2: Extract entities
    let extractedEntities: ExtractedEntity[] = [];
    if (options.extractEntities) {
      extractedEntities = await this.extractEntities(processedContent, document, options);
    }

    // Step 3: Extract relationships
    let relationships: EntityRelationship[] = [];
    if (options.extractRelationships) {
      relationships = await this.extractRelationships(extractedEntities, options);
    }

    // Step 4: Extract metadata
    const metadata = await this.extractMetadata(document, processedContent, options);

    return {
      documentId: document.id,
      processedContent,
      extractedEntities,
      relationships,
      metadata,
      processingDate: new Date().toISOString(),
      confidence: this.calculateConfidence(extractedEntities, relationships),
    };
  }

  /**
   * Clean and normalize document content
   */
  private async cleanContent(content: string): Promise<string> {
    // Remove extra whitespace
    let cleaned = content.replace(/\s+/g, ' ').trim();

    // Remove common PDF artifacts
    cleaned = cleaned.replace(/[^\w\s\-.,;:!?()[\]{}"'`~@#$%^&*+=|\\/<>]/g, '');

    // Normalize line breaks
    cleaned = cleaned.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    // Remove page numbers and headers/footers
    cleaned = cleaned.replace(/^\d+\s*$/gm, '');

    return cleaned;
  }

  /**
   * Extract entities from document content
   */
  private async extractEntities(
    content: string,
    document: RegulatoryDocument,
    options: ProcessingOptions
  ): Promise<ExtractedEntity[]> {
    const entities: ExtractedEntity[] = [];

    // Extract SFDR-specific entities
    const sfdrEntities = await this.extractSFDRRequirements(content, document);
    entities.push(...sfdrEntities);

    // Extract PAI indicators
    const paiEntities = await this.extractPAIIndicators(content, document);
    entities.push(...paiEntities);

    // Extract EU Taxonomy entities
    const taxonomyEntities = await this.extractTaxonomyEntities(content, document);
    entities.push(...taxonomyEntities);

    // Extract compliance requirements
    const complianceEntities = await this.extractComplianceRequirements(content, document);
    entities.push(...complianceEntities);

    // Filter by confidence threshold
    return entities.filter(entity => entity.confidence >= options.confidenceThreshold);
  }

  /**
   * Extract SFDR requirements from content
   */
  private async extractSFDRRequirements(content: string, document: RegulatoryDocument): Promise<ExtractedEntity[]> {
    const entities: ExtractedEntity[] = [];

    // Article 6, 8, 9 requirements
    const articlePatterns = [
      { pattern: /Article\s+6[^.]*\./gi, type: 'REQUIREMENT' as const, title: 'Article 6 Requirements' },
      { pattern: /Article\s+8[^.]*\./gi, type: 'REQUIREMENT' as const, title: 'Article 8 Requirements' },
      { pattern: /Article\s+9[^.]*\./gi, type: 'REQUIREMENT' as const, title: 'Article 9 Requirements' },
    ];

    for (const { pattern, type, title } of articlePatterns) {
      const matches = content.match(pattern);
      if (matches) {
        matches.forEach((match, index) => {
          entities.push({
            id: `${document.id}_${type}_${index}`,
            type,
            text: match.trim(),
            context: this.extractContext(content, match),
            source: document.source,
            confidence: 0.9,
            metadata: {
              article: match.match(/Article\s+(\d+)/i)?.[1],
              documentType: document.documentType,
              celexNumber: document.celexNumber,
            },
          });
        });
      }
    }

    return entities;
  }

  /**
   * Extract PAI indicators from content
   */
  private async extractPAIIndicators(content: string, document: RegulatoryDocument): Promise<ExtractedEntity[]> {
    const entities: ExtractedEntity[] = [];

    // PAI indicator patterns
    const paiPatterns = [
      { pattern: /PAI\s+1[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 1: GHG Emissions' },
      { pattern: /PAI\s+2[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 2: Carbon Footprint' },
      { pattern: /PAI\s+3[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 3: GHG Intensity' },
      { pattern: /PAI\s+4[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 4: Fossil Fuel Exposure' },
      { pattern: /PAI\s+5[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 5: Energy Efficiency' },
      { pattern: /PAI\s+6[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 6: Biodiversity' },
      { pattern: /PAI\s+7[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 7: Water' },
      { pattern: /PAI\s+8[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 8: Waste' },
      { pattern: /PAI\s+9[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 9: Social and Employee Matters' },
      { pattern: /PAI\s+10[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 10: Human Rights' },
      { pattern: /PAI\s+11[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 11: Anti-Corruption' },
      { pattern: /PAI\s+12[^.]*\./gi, type: 'METHODOLOGY' as const, title: 'PAI 12: Anti-Competitive Behavior' },
    ];

    for (const { pattern, type, title } of paiPatterns) {
      const matches = content.match(pattern);
      if (matches) {
        matches.forEach((match, index) => {
          entities.push({
            id: `${document.id}_${type}_${index}`,
            type,
            text: match.trim(),
            context: this.extractContext(content, match),
            source: document.source,
            confidence: 0.85,
            metadata: {
              paiIndicator: match.match(/PAI\s+(\d+)/i)?.[1],
              title,
              documentType: document.documentType,
            },
          });
        });
      }
    }

    return entities;
  }

  /**
   * Extract EU Taxonomy entities from content
   */
  private async extractTaxonomyEntities(content: string, document: RegulatoryDocument): Promise<ExtractedEntity[]> {
    const entities: ExtractedEntity[] = [];

    // Taxonomy alignment patterns
    const taxonomyPatterns = [
      { pattern: /taxonomy\s+alignment[^.]*\./gi, type: 'REQUIREMENT' as const, title: 'Taxonomy Alignment' },
      { pattern: /environmental\s+objectives[^.]*\./gi, type: 'REQUIREMENT' as const, title: 'Environmental Objectives' },
      { pattern: /sustainable\s+activities[^.]*\./gi, type: 'REQUIREMENT' as const, title: 'Sustainable Activities' },
      { pattern: /technical\s+screening\s+criteria[^.]*\./gi, type: 'REQUIREMENT' as const, title: 'Technical Screening Criteria' },
    ];

    for (const { pattern, type, title } of taxonomyPatterns) {
      const matches = content.match(pattern);
      if (matches) {
        matches.forEach((match, index) => {
          entities.push({
            id: `${document.id}_${type}_${index}`,
            type,
            text: match.trim(),
            context: this.extractContext(content, match),
            source: document.source,
            confidence: 0.8,
            metadata: {
              taxonomyCategory: title,
              documentType: document.documentType,
            },
          });
        });
      }
    }

    return entities;
  }

  /**
   * Extract compliance requirements from content
   */
  private async extractComplianceRequirements(content: string, document: RegulatoryDocument): Promise<ExtractedEntity[]> {
    const entities: ExtractedEntity[] = [];

    // Compliance requirement patterns
    const compliancePatterns = [
      { pattern: /disclosure\s+requirement[^.]*\./gi, type: 'DISCLOSURE' as const, title: 'Disclosure Requirements' },
      { pattern: /reporting\s+obligation[^.]*\./gi, type: 'REQUIREMENT' as const, title: 'Reporting Obligations' },
      { pattern: /audit\s+requirement[^.]*\./gi, type: 'REQUIREMENT' as const, title: 'Audit Requirements' },
      { pattern: /compliance\s+deadline[^.]*\./gi, type: 'TIMELINE' as const, title: 'Compliance Deadlines' },
    ];

    for (const { pattern, type, title } of compliancePatterns) {
      const matches = content.match(pattern);
      if (matches) {
        matches.forEach((match, index) => {
          entities.push({
            id: `${document.id}_${type}_${index}`,
            type,
            text: match.trim(),
            context: this.extractContext(content, match),
            source: document.source,
            confidence: 0.75,
            metadata: {
              complianceCategory: title,
              documentType: document.documentType,
            },
          });
        });
      }
    }

    return entities;
  }

  /**
   * Extract relationships between entities
   */
  private async extractRelationships(
    entities: ExtractedEntity[],
    options: ProcessingOptions
  ): Promise<EntityRelationship[]> {
    const relationships: EntityRelationship[] = [];

    // Find dependencies between requirements
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const entity1 = entities[i];
        const entity2 = entities[j];

        // Check for dependency relationships
        if (this.hasDependency(entity1, entity2)) {
          relationships.push({
            sourceId: entity1.id,
            targetId: entity2.id,
            relationshipType: 'DEPENDS_ON',
            confidence: 0.8,
          });
        }

        // Check for conflicts
        if (this.hasConflict(entity1, entity2)) {
          relationships.push({
            sourceId: entity1.id,
            targetId: entity2.id,
            relationshipType: 'CONFLICTS_WITH',
            confidence: 0.7,
          });
        }
      }
    }

    return relationships;
  }

  /**
   * Extract metadata from document
   */
  private async extractMetadata(
    document: RegulatoryDocument,
    content: string,
    options: ProcessingOptions
  ): Promise<Record<string, any>> {
    const metadata: Record<string, any> = {
      documentType: document.documentType,
      source: document.source,
      publicationDate: document.publicationDate,
      effectiveDate: document.effectiveDate,
      celexNumber: document.celexNumber,
      keywords: document.keywords,
      articleReferences: document.articleReferences,
      sectionReferences: document.sectionReferences,
    };

    // Extract additional metadata from content
    if (options.extractKeywords) {
      metadata.extractedKeywords = await this.extractKeywords(content);
    }

    if (options.extractReferences) {
      metadata.extractedReferences = await this.extractReferences(content);
    }

    return metadata;
  }

  /**
   * Extract context around a match
   */
  private extractContext(content: string, match: string): string {
    const matchIndex = content.indexOf(match);
    const start = Math.max(0, matchIndex - 200);
    const end = Math.min(content.length, matchIndex + match.length + 200);
    return content.substring(start, end);
  }

  /**
   * Check if two entities have a dependency relationship
   */
  private hasDependency(entity1: ExtractedEntity, entity2: ExtractedEntity): boolean {
    const text1 = entity1.text.toLowerCase();
    const text2 = entity2.text.toLowerCase();

    // Check for explicit dependency indicators
    const dependencyIndicators = ['requires', 'depends on', 'prerequisite', 'must have'];
    return dependencyIndicators.some(indicator => 
      text1.includes(indicator) || text2.includes(indicator)
    );
  }

  /**
   * Check if two entities have a conflict relationship
   */
  private hasConflict(entity1: ExtractedEntity, entity2: ExtractedEntity): boolean {
    const text1 = entity1.text.toLowerCase();
    const text2 = entity2.text.toLowerCase();

    // Check for conflict indicators
    const conflictIndicators = ['conflicts', 'contradicts', 'incompatible', 'excludes'];
    return conflictIndicators.some(indicator => 
      text1.includes(indicator) || text2.includes(indicator)
    );
  }

  /**
   * Extract keywords from content
   */
  private async extractKeywords(content: string): Promise<string[]> {
    // Simple keyword extraction - in production, use NLP libraries
    const words = content.toLowerCase().match(/\b\w+\b/g) || [];
    const wordCount = new Map<string, number>();

    words.forEach(word => {
      if (word.length > 3) { // Filter out short words
        wordCount.set(word, (wordCount.get(word) || 0) + 1);
      }
    });

    // Return top 20 keywords
    return Array.from(wordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word]) => word);
  }

  /**
   * Extract references from content
   */
  private async extractReferences(content: string): Promise<string[]> {
    const references: string[] = [];

    // Extract CELEX references
    const celexPattern = /CELEX:\s*(\d+)/gi;
    let match;
    while ((match = celexPattern.exec(content)) !== null) {
      references.push(match[1]);
    }

    // Extract article references
    const articlePattern = /Article\s+(\d+)/gi;
    while ((match = articlePattern.exec(content)) !== null) {
      references.push(`Article ${match[1]}`);
    }

    return references;
  }

  /**
   * Calculate overall confidence score
   */
  private calculateConfidence(entities: ExtractedEntity[], relationships: EntityRelationship[]): number {
    if (entities.length === 0) return 0;

    const entityConfidence = entities.reduce((sum, entity) => sum + entity.confidence, 0) / entities.length;
    const relationshipConfidence = relationships.length > 0 
      ? relationships.reduce((sum, rel) => sum + rel.confidence, 0) / relationships.length 
      : 1;

    return (entityConfidence + relationshipConfidence) / 2;
  }
}

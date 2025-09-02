import { RegulatoryAPIClient, RegulatoryDocument, ExtractionResult } from './regulatory-api-client';
import { DocumentProcessor, DocumentProcessingResult, ProcessingOptions } from './document-processor';
import { createClient } from '@supabase/supabase-js';

export interface PipelineConfig {
  sources: string[];
  processingOptions: ProcessingOptions;
  updateFrequency: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  autoUpdate: boolean;
  notificationEmail?: string;
}

export interface PipelineStatus {
  isRunning: boolean;
  lastRun: string;
  nextRun: string;
  documentsProcessed: number;
  entitiesExtracted: number;
  relationshipsFound: number;
  errors: string[];
  warnings: string[];
}

export interface PipelineMetrics {
  totalDocuments: number;
  totalEntities: number;
  totalRelationships: number;
  averageConfidence: number;
  processingTime: number;
  successRate: number;
}

export class KnowledgeExtractionPipeline {
  private apiClient: RegulatoryAPIClient;
  private documentProcessor: DocumentProcessor;
  private supabase: any;
  private config: PipelineConfig;
  private status: PipelineStatus;

  constructor(config: PipelineConfig) {
    this.apiClient = new RegulatoryAPIClient();
    this.documentProcessor = new DocumentProcessor();
    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    this.config = config;
    this.status = {
      isRunning: false,
      lastRun: '',
      nextRun: '',
      documentsProcessed: 0,
      entitiesExtracted: 0,
      relationshipsFound: 0,
      errors: [],
      warnings: [],
    };
  }

  /**
   * Initialize the knowledge extraction pipeline
   */
  async initialize(): Promise<void> {
    console.log('Initializing Knowledge Extraction Pipeline...');

    try {
      // Create necessary database tables if they don't exist
      await this.createDatabaseTables();

      // Validate configuration
      await this.validateConfiguration();

      // Set up scheduled updates if auto-update is enabled
      if (this.config.autoUpdate) {
        await this.scheduleUpdates();
      }

      console.log('Knowledge Extraction Pipeline initialized successfully');
    } catch (error) {
      console.error('Error initializing pipeline:', error);
      throw error;
    }
  }

  /**
   * Run the complete knowledge extraction process
   */
  async runExtraction(): Promise<PipelineMetrics> {
    if (this.status.isRunning) {
      throw new Error('Pipeline is already running');
    }

    this.status.isRunning = true;
    this.status.errors = [];
    this.status.warnings = [];
    this.status.documentsProcessed = 0;
    this.status.entitiesExtracted = 0;
    this.status.relationshipsFound = 0;

    const startTime = Date.now();
    let totalDocuments = 0;
    let totalEntities = 0;
    let totalRelationships = 0;
    let totalConfidence = 0;
    let successCount = 0;

    try {
      console.log('Starting knowledge extraction process...');

      // Step 1: Check for updates from regulatory sources
      const updates = await this.apiClient.checkForUpdates();
      const sourcesWithUpdates = updates.filter(update => update.hasUpdates);

      if (sourcesWithUpdates.length === 0) {
        console.log('No updates found from regulatory sources');
        return this.createMetrics(totalDocuments, totalEntities, totalRelationships, totalConfidence, successCount, Date.now() - startTime);
      }

      console.log(`Found updates from ${sourcesWithUpdates.length} sources`);

      // Step 2: Fetch documents from each source
      for (const source of this.config.sources) {
        try {
          const documents = await this.apiClient.fetchRegulatoryDocuments(source);
          totalDocuments += documents.length;

          // Step 3: Process each document
          for (const document of documents) {
            try {
              const result = await this.processDocument(document);
              
              // Step 4: Store extraction results
              await this.storeExtractionResult(result);
              
              totalEntities += result.extractedEntities.length;
              totalRelationships += result.relationships.length;
              totalConfidence += result.confidence;
              successCount++;

              this.status.documentsProcessed++;
              this.status.entitiesExtracted += result.extractedEntities.length;
              this.status.relationshipsFound += result.relationships.length;

              console.log(`Processed document: ${document.title} (${result.extractedEntities.length} entities, ${result.relationships.length} relationships)`);
            } catch (error) {
              console.error(`Error processing document ${document.title}:`, error);
              this.status.errors.push(`Document processing error: ${document.title} - ${error}`);
            }
          }
        } catch (error) {
          console.error(`Error fetching documents from source ${source}:`, error);
          this.status.errors.push(`Source fetch error: ${source} - ${error}`);
        }
      }

      // Step 5: Update knowledge graph
      await this.updateKnowledgeGraph();

      // Step 6: Generate compliance rules
      await this.generateComplianceRules();

      // Step 7: Update audit requirements
      await this.updateAuditRequirements();

      this.status.lastRun = new Date().toISOString();
      this.status.nextRun = this.calculateNextRun();

      console.log('Knowledge extraction process completed successfully');

      return this.createMetrics(totalDocuments, totalEntities, totalRelationships, totalConfidence, successCount, Date.now() - startTime);
    } catch (error) {
      console.error('Error in knowledge extraction process:', error);
      this.status.errors.push(`Pipeline error: ${error}`);
      throw error;
    } finally {
      this.status.isRunning = false;
    }
  }

  /**
   * Process a single document
   */
  private async processDocument(document: RegulatoryDocument): Promise<ExtractionResult> {
    const processingResult = await this.documentProcessor.processDocument(document, this.config.processingOptions);

    return {
      documentId: processingResult.documentId,
      extractedEntities: processingResult.extractedEntities,
      relationships: processingResult.relationships,
      complianceRules: await this.extractComplianceRules(processingResult),
      auditRequirements: await this.extractAuditRequirements(processingResult),
      confidence: processingResult.confidence,
      extractionDate: processingResult.processingDate,
    };
  }

  /**
   * Extract compliance rules from processing result
   */
  private async extractComplianceRules(processingResult: DocumentProcessingResult): Promise<any[]> {
    const complianceRules = [];

    for (const entity of processingResult.extractedEntities) {
      if (entity.type === 'REQUIREMENT' || entity.type === 'DISCLOSURE') {
        complianceRules.push({
          id: entity.id,
          title: entity.text.substring(0, 100),
          description: entity.text,
          source: entity.source,
          articleReference: entity.metadata?.article || '',
          effectiveDate: new Date().toISOString(),
          requirements: [entity.text],
          penalties: ['Regulatory fines', 'Compliance violations'],
          validationLogic: `Check if ${entity.text.toLowerCase()}`,
        });
      }
    }

    return complianceRules;
  }

  /**
   * Extract audit requirements from processing result
   */
  private async extractAuditRequirements(processingResult: DocumentProcessingResult): Promise<any[]> {
    const auditRequirements = [];

    for (const entity of processingResult.extractedEntities) {
      if (entity.type === 'REQUIREMENT' || entity.type === 'TIMELINE') {
        auditRequirements.push({
          id: entity.id,
          title: entity.text.substring(0, 100),
          description: entity.text,
          source: entity.source,
          frequency: 'ANNUAL',
          evidenceRequired: ['Documentation', 'Calculations', 'Disclosures'],
          retentionPeriod: '7 years',
          responsibleParty: 'Asset Manager',
        });
      }
    }

    return auditRequirements;
  }

  /**
   * Store extraction results in database
   */
  private async storeExtractionResult(result: ExtractionResult): Promise<void> {
    // Store entities
    for (const entity of result.extractedEntities) {
      await this.supabase
        .from('extracted_entities')
        .upsert({
          id: entity.id,
          document_id: result.documentId,
          type: entity.type,
          text: entity.text,
          context: entity.context,
          source: entity.source,
          confidence: entity.confidence,
          metadata: entity.metadata,
          extraction_date: result.extractionDate,
        });
    }

    // Store relationships
    for (const relationship of result.relationships) {
      await this.supabase
        .from('entity_relationships')
        .upsert({
          id: `${relationship.sourceId}_${relationship.targetId}`,
          source_entity_id: relationship.sourceId,
          target_entity_id: relationship.targetId,
          relationship_type: relationship.relationshipType,
          confidence: relationship.confidence,
          extraction_date: result.extractionDate,
        });
    }

    // Store compliance rules
    for (const rule of result.complianceRules) {
      await this.supabase
        .from('compliance_rules')
        .upsert({
          id: rule.id,
          title: rule.title,
          description: rule.description,
          source: rule.source,
          article_reference: rule.articleReference,
          effective_date: rule.effectiveDate,
          requirements: rule.requirements,
          penalties: rule.penalties,
          validation_logic: rule.validationLogic,
          extraction_date: result.extractionDate,
        });
    }

    // Store audit requirements
    for (const requirement of result.auditRequirements) {
      await this.supabase
        .from('audit_requirements')
        .upsert({
          id: requirement.id,
          title: requirement.title,
          description: requirement.description,
          source: requirement.source,
          frequency: requirement.frequency,
          evidence_required: requirement.evidenceRequired,
          retention_period: requirement.retentionPeriod,
          responsible_party: requirement.responsibleParty,
          extraction_date: result.extractionDate,
        });
    }
  }

  /**
   * Update knowledge graph with new entities and relationships
   */
  private async updateKnowledgeGraph(): Promise<void> {
    console.log('Updating knowledge graph...');

    // Fetch all extracted entities
    const { data: entities } = await this.supabase
      .from('extracted_entities')
      .select('*')
      .order('extraction_date', { ascending: false });

    // Fetch all relationships
    const { data: relationships } = await this.supabase
      .from('entity_relationships')
      .select('*')
      .order('extraction_date', { ascending: false });

    // Update knowledge graph nodes
    for (const entity of entities || []) {
      await this.supabase
        .from('knowledge_graph_nodes')
        .upsert({
          id: entity.id,
          type: entity.type,
          title: entity.text.substring(0, 100),
          description: entity.text,
          content: entity.text,
          source: entity.source,
          version: '1.0',
          tags: Object.keys(entity.metadata || {}),
          relationships: [],
          metadata: entity.metadata,
          confidence: entity.confidence,
          last_updated: entity.extraction_date,
        });
    }

    // Update knowledge graph relationships
    for (const relationship of relationships || []) {
      await this.supabase
        .from('knowledge_graph_relationships')
        .upsert({
          id: relationship.id,
          source_node_id: relationship.source_entity_id,
          target_node_id: relationship.target_entity_id,
          relationship_type: relationship.relationship_type,
          confidence: relationship.confidence,
          metadata: {},
          last_updated: relationship.extraction_date,
        });
    }

    console.log('Knowledge graph updated successfully');
  }

  /**
   * Generate compliance rules from extracted entities
   */
  private async generateComplianceRules(): Promise<void> {
    console.log('Generating compliance rules...');

    const { data: entities } = await this.supabase
      .from('extracted_entities')
      .select('*')
      .eq('type', 'REQUIREMENT')
      .order('extraction_date', { ascending: false });

    for (const entity of entities || []) {
      // Generate compliance rule logic
      const validationLogic = this.generateValidationLogic(entity);
      
      await this.supabase
        .from('compliance_rules')
        .upsert({
          id: entity.id,
          title: entity.text.substring(0, 100),
          description: entity.text,
          source: entity.source,
          article_reference: entity.metadata?.article || '',
          effective_date: new Date().toISOString(),
          requirements: [entity.text],
          penalties: ['Regulatory fines', 'Compliance violations'],
          validation_logic: validationLogic,
          extraction_date: entity.extraction_date,
        });
    }

    console.log('Compliance rules generated successfully');
  }

  /**
   * Update audit requirements
   */
  private async updateAuditRequirements(): Promise<void> {
    console.log('Updating audit requirements...');

    const { data: entities } = await this.supabase
      .from('extracted_entities')
      .select('*')
      .in('type', ['REQUIREMENT', 'TIMELINE'])
      .order('extraction_date', { ascending: false });

    for (const entity of entities || []) {
      await this.supabase
        .from('audit_requirements')
        .upsert({
          id: entity.id,
          title: entity.text.substring(0, 100),
          description: entity.text,
          source: entity.source,
          frequency: 'ANNUAL',
          evidence_required: ['Documentation', 'Calculations', 'Disclosures'],
          retention_period: '7 years',
          responsible_party: 'Asset Manager',
          extraction_date: entity.extraction_date,
        });
    }

    console.log('Audit requirements updated successfully');
  }

  /**
   * Generate validation logic for compliance rules
   */
  private generateValidationLogic(entity: any): string {
    const text = entity.text.toLowerCase();
    
    if (text.includes('disclosure')) {
      return 'Check if disclosure requirement is met';
    } else if (text.includes('reporting')) {
      return 'Check if reporting obligation is fulfilled';
    } else if (text.includes('audit')) {
      return 'Check if audit requirement is satisfied';
    } else if (text.includes('deadline')) {
      return 'Check if compliance deadline is met';
    } else {
      return `Check if ${entity.text.toLowerCase()}`;
    }
  }

  /**
   * Create database tables if they don't exist
   */
  private async createDatabaseTables(): Promise<void> {
    const tables = [
      'extracted_entities',
      'entity_relationships',
      'compliance_rules',
      'audit_requirements',
      'knowledge_graph_nodes',
      'knowledge_graph_relationships',
    ];

    for (const table of tables) {
      try {
        // Check if table exists
        const { error } = await this.supabase
          .from(table)
          .select('*')
          .limit(1);

        if (error && error.code === '42P01') { // Table doesn't exist
          console.log(`Creating table: ${table}`);
          // In production, you would use proper migrations
          // For now, we'll assume tables exist
        }
      } catch (error) {
        console.warn(`Table ${table} may not exist:`, error);
      }
    }
  }

  /**
   * Validate pipeline configuration
   */
  private async validateConfiguration(): Promise<void> {
    const sources = this.apiClient.getSources();
    const availableSourceIds = sources.map(s => s.id);

    for (const sourceId of this.config.sources) {
      if (!availableSourceIds.includes(sourceId)) {
        throw new Error(`Invalid source ID: ${sourceId}`);
      }
    }
  }

  /**
   * Schedule automatic updates
   */
  private async scheduleUpdates(): Promise<void> {
    // In production, this would use a proper job scheduler
    // For now, we'll just set the next run time
    this.status.nextRun = this.calculateNextRun();
  }

  /**
   * Calculate next run time based on update frequency
   */
  private calculateNextRun(): string {
    const now = new Date();
    let nextRun: Date;

    switch (this.config.updateFrequency) {
      case 'DAILY':
        nextRun = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        break;
      case 'WEEKLY':
        nextRun = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
      case 'MONTHLY':
        nextRun = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        nextRun = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }

    return nextRun.toISOString();
  }

  /**
   * Create pipeline metrics
   */
  private createMetrics(
    totalDocuments: number,
    totalEntities: number,
    totalRelationships: number,
    totalConfidence: number,
    successCount: number,
    processingTime: number
  ): PipelineMetrics {
    return {
      totalDocuments,
      totalEntities,
      totalRelationships,
      averageConfidence: totalConfidence / Math.max(successCount, 1),
      processingTime,
      successRate: successCount / Math.max(totalDocuments, 1),
    };
  }

  /**
   * Get pipeline status
   */
  getStatus(): PipelineStatus {
    return { ...this.status };
  }

  /**
   * Get pipeline configuration
   */
  getConfig(): PipelineConfig {
    return { ...this.config };
  }

  /**
   * Update pipeline configuration
   */
  updateConfig(config: Partial<PipelineConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

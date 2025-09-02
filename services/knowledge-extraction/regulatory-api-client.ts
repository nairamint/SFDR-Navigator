import axios, { AxiosInstance } from 'axios';
import { createClient } from '@supabase/supabase-js';

export interface RegulatorySource {
  id: string;
  name: string;
  type: 'REGULATION' | 'GUIDANCE' | 'Q&A' | 'TECHNICAL_STANDARD';
  url: string;
  apiEndpoint?: string;
  lastUpdated: string;
  jurisdiction: 'EU' | 'UK' | 'US' | 'GLOBAL';
}

export interface RegulatoryDocument {
  id: string;
  title: string;
  content: string;
  source: string;
  documentType: string;
  publicationDate: string;
  effectiveDate: string;
  celexNumber?: string;
  articleReferences: string[];
  sectionReferences: string[];
  keywords: string[];
  metadata: Record<string, any>;
}

export interface ExtractionResult {
  documentId: string;
  extractedEntities: ExtractedEntity[];
  relationships: EntityRelationship[];
  complianceRules: ComplianceRule[];
  auditRequirements: AuditRequirement[];
  confidence: number;
  extractionDate: string;
}

export interface ExtractedEntity {
  id: string;
  type: 'REQUIREMENT' | 'METHODOLOGY' | 'THRESHOLD' | 'TIMELINE' | 'DISCLOSURE';
  text: string;
  context: string;
  source: string;
  confidence: number;
  metadata: Record<string, any>;
}

export interface EntityRelationship {
  sourceId: string;
  targetId: string;
  relationshipType: 'DEPENDS_ON' | 'CONFLICTS_WITH' | 'AMENDS' | 'SUPPLEMENTS' | 'REPLACES';
  confidence: number;
}

export interface ComplianceRule {
  id: string;
  title: string;
  description: string;
  source: string;
  articleReference: string;
  effectiveDate: string;
  requirements: string[];
  penalties: string[];
  validationLogic: string;
}

export interface AuditRequirement {
  id: string;
  title: string;
  description: string;
  source: string;
  frequency: 'ANNUAL' | 'QUARTERLY' | 'MONTHLY' | 'ON_DEMAND';
  evidenceRequired: string[];
  retentionPeriod: string;
  responsibleParty: string;
}

export class RegulatoryAPIClient {
  private httpClient: AxiosInstance;
  private supabase: any;
  private sources: Map<string, RegulatorySource>;

  constructor() {
    this.httpClient = axios.create({
      timeout: 30000,
      headers: {
        'User-Agent': 'SFDR-Navigator/1.0',
        'Accept': 'application/json',
      },
    });

    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    this.sources = new Map();
    this.initializeSources();
  }

  private initializeSources(): void {
    // EU Official Sources
    this.sources.set('EUR_LEX', {
      id: 'EUR_LEX',
      name: 'EUR-Lex - EU Law Database',
      type: 'REGULATION',
      url: 'https://eur-lex.europa.eu',
      apiEndpoint: 'https://eur-lex.europa.eu/api',
      lastUpdated: new Date().toISOString(),
      jurisdiction: 'EU',
    });

    this.sources.set('ESMA', {
      id: 'ESMA',
      name: 'European Securities and Markets Authority',
      type: 'GUIDANCE',
      url: 'https://www.esma.europa.eu',
      apiEndpoint: 'https://www.esma.europa.eu/api',
      lastUpdated: new Date().toISOString(),
      jurisdiction: 'EU',
    });

    this.sources.set('ECB', {
      id: 'ECB',
      name: 'European Central Bank',
      type: 'GUIDANCE',
      url: 'https://www.ecb.europa.eu',
      apiEndpoint: 'https://www.ecb.europa.eu/api',
      lastUpdated: new Date().toISOString(),
      jurisdiction: 'EU',
    });

    this.sources.set('EBA', {
      id: 'EBA',
      name: 'European Banking Authority',
      type: 'GUIDANCE',
      url: 'https://www.eba.europa.eu',
      apiEndpoint: 'https://www.eba.europa.eu/api',
      lastUpdated: new Date().toISOString(),
      jurisdiction: 'EU',
    });
  }

  /**
   * Fetch regulatory documents from EU sources
   */
  async fetchRegulatoryDocuments(sourceId: string, filters?: any): Promise<RegulatoryDocument[]> {
    const source = this.sources.get(sourceId);
    if (!source) {
      throw new Error(`Unknown regulatory source: ${sourceId}`);
    }

    try {
      switch (sourceId) {
        case 'EUR_LEX':
          return await this.fetchEURLexDocuments(filters);
        case 'ESMA':
          return await this.fetchESMADocuments(filters);
        case 'ECB':
          return await this.fetchECBDocuments(filters);
        case 'EBA':
          return await this.fetchEBADocuments(filters);
        default:
          throw new Error(`Unsupported source: ${sourceId}`);
      }
    } catch (error) {
      console.error(`Error fetching documents from ${sourceId}:`, error);
      throw error;
    }
  }

  /**
   * Fetch documents from EUR-Lex (EU Law Database)
   */
  private async fetchEURLexDocuments(filters?: any): Promise<RegulatoryDocument[]> {
    const { data, error } = await this.supabase
      .from('regulatory_documents')
      .select('*')
      .eq('source', 'EUR_LEX')
      .eq('jurisdiction', 'EU')
      .order('publication_date', { ascending: false });

    if (error) {
      throw new Error(`Database error: ${error.message}`);
    }

    return data.map((doc: any) => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      source: doc.source,
      documentType: doc.document_type,
      publicationDate: doc.publication_date,
      effectiveDate: doc.effective_date,
      celexNumber: doc.celex_number,
      articleReferences: doc.article_references || [],
      sectionReferences: doc.section_references || [],
      keywords: doc.keywords || [],
      metadata: doc.metadata || {},
    }));
  }

  /**
   * Fetch documents from ESMA
   */
  private async fetchESMADocuments(filters?: any): Promise<RegulatoryDocument[]> {
    const { data, error } = await this.supabase
      .from('regulatory_documents')
      .select('*')
      .eq('source', 'ESMA')
      .eq('jurisdiction', 'EU')
      .order('publication_date', { ascending: false });

    if (error) {
      throw new Error(`Database error: ${error.message}`);
    }

    return data.map((doc: any) => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      source: doc.source,
      documentType: doc.document_type,
      publicationDate: doc.publication_date,
      effectiveDate: doc.effective_date,
      celexNumber: doc.celex_number,
      articleReferences: doc.article_references || [],
      sectionReferences: doc.section_references || [],
      keywords: doc.keywords || [],
      metadata: doc.metadata || {},
    }));
  }

  /**
   * Fetch documents from ECB
   */
  private async fetchECBDocuments(filters?: any): Promise<RegulatoryDocument[]> {
    const { data, error } = await this.supabase
      .from('regulatory_documents')
      .select('*')
      .eq('source', 'ECB')
      .eq('jurisdiction', 'EU')
      .order('publication_date', { ascending: false });

    if (error) {
      throw new Error(`Database error: ${error.message}`);
    }

    return data.map((doc: any) => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      source: doc.source,
      documentType: doc.document_type,
      publicationDate: doc.publication_date,
      effectiveDate: doc.effective_date,
      celexNumber: doc.celex_number,
      articleReferences: doc.article_references || [],
      sectionReferences: doc.section_references || [],
      keywords: doc.keywords || [],
      metadata: doc.metadata || {},
    }));
  }

  /**
   * Fetch documents from EBA
   */
  private async fetchEBADocuments(filters?: any): Promise<RegulatoryDocument[]> {
    const { data, error } = await this.supabase
      .from('regulatory_documents')
      .select('*')
      .eq('source', 'EBA')
      .eq('jurisdiction', 'EU')
      .order('publication_date', { ascending: false });

    if (error) {
      throw new Error(`Database error: ${error.message}`);
    }

    return data.map((doc: any) => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      source: doc.source,
      documentType: doc.document_type,
      publicationDate: doc.publication_date,
      effectiveDate: doc.effective_date,
      celexNumber: doc.celex_number,
      articleReferences: doc.article_references || [],
      sectionReferences: doc.section_references || [],
      keywords: doc.keywords || [],
      metadata: doc.metadata || {},
    }));
  }

  /**
   * Get all available regulatory sources
   */
  getSources(): RegulatorySource[] {
    return Array.from(this.sources.values());
  }

  /**
   * Check for updates from regulatory sources
   */
  async checkForUpdates(): Promise<{ sourceId: string; hasUpdates: boolean; lastUpdate: string }[]> {
    const results = [];

    for (const [sourceId, source] of this.sources) {
      try {
        const lastDocument = await this.getLastDocumentDate(sourceId);
        const hasUpdates = lastDocument > source.lastUpdated;
        
        results.push({
          sourceId,
          hasUpdates,
          lastUpdate: lastDocument,
        });
      } catch (error) {
        console.error(`Error checking updates for ${sourceId}:`, error);
        results.push({
          sourceId,
          hasUpdates: false,
          lastUpdate: source.lastUpdated,
        });
      }
    }

    return results;
  }

  /**
   * Get the date of the last document from a source
   */
  private async getLastDocumentDate(sourceId: string): Promise<string> {
    const { data, error } = await this.supabase
      .from('regulatory_documents')
      .select('publication_date')
      .eq('source', sourceId)
      .order('publication_date', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) {
      return new Date().toISOString();
    }

    return data[0].publication_date;
  }
}

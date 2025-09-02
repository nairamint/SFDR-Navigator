import { v4 as uuidv4 } from 'uuid';
import { AuditLog } from '../types';

export interface KnowledgeNode {
  id: string;
  type: 'REGULATION' | 'REQUIREMENT' | 'METHODOLOGY' | 'THRESHOLD' | 'COMPLIANCE_RULE' | 'AUDIT_REQUIREMENT';
  title: string;
  description: string;
  content: string;
  source: string;
  version: string;
  tags: string[];
  relationships: KnowledgeRelationship[];
  metadata: Record<string, any>;
  confidence: number;
  lastUpdated: string;
}

export interface KnowledgeRelationship {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  type: 'REQUIRES' | 'IMPLEMENTS' | 'VALIDATES' | 'REFERENCES' | 'CONFLICTS_WITH' | 'SUPPLEMENTS';
  strength: number; // 0-1 confidence in relationship
  description: string;
  evidence: string[];
}

export interface RegulatoryFramework {
  id: string;
  name: string;
  version: string;
  jurisdiction: string;
  description: string;
  nodes: KnowledgeNode[];
  relationships: KnowledgeRelationship[];
  complianceRules: ComplianceRule[];
  auditRequirements: AuditRequirement[];
}

export interface ComplianceRule {
  id: string;
  name: string;
  description: string;
  regulation: string;
  requirements: string[];
  validationLogic: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  automated: boolean;
  humanReviewRequired: boolean;
}

export interface AuditRequirement {
  id: string;
  name: string;
  description: string;
  regulation: string;
  evidenceTypes: string[];
  retentionPeriod: string;
  attestationRequired: boolean;
}

export interface KnowledgeQuery {
  query: string;
  filters?: {
    nodeTypes?: string[];
    sources?: string[];
    tags?: string[];
    dateRange?: { start: string; end: string };
  };
  limit?: number;
  confidence?: number;
}

export interface KnowledgeQueryResult {
  nodes: KnowledgeNode[];
  relationships: KnowledgeRelationship[];
  relevance: number;
  confidence: number;
  reasoning: string;
}

export class KnowledgeGraphService {
  private nodes: Map<string, KnowledgeNode>;
  private relationships: Map<string, KnowledgeRelationship>;
  private frameworks: Map<string, RegulatoryFramework>;
  private extractionPipeline: KnowledgeExtractionPipeline;

  constructor() {
    this.nodes = new Map();
    this.relationships = new Map();
    this.frameworks = new Map();
    this.extractionPipeline = new KnowledgeExtractionPipeline();
  }

  /**
   * Initialize knowledge graph from knowledge documents
   */
  async initializeKnowledgeGraph(): Promise<void> {
    console.log('Initializing knowledge graph from knowledge documents...');

    // Extract knowledge from regulatory documents
    await this.extractRegulatoryKnowledge();
    
    // Extract knowledge from AI governance documents
    await this.extractAIGovernanceKnowledge();
    
    // Extract knowledge from methodology documents
    await this.extractMethodologyKnowledge();
    
    // Build relationships between knowledge nodes
    await this.buildKnowledgeRelationships();
    
    // Create regulatory frameworks
    await this.createRegulatoryFrameworks();

    console.log(`Knowledge graph initialized with ${this.nodes.size} nodes and ${this.relationships.size} relationships`);
  }

  /**
   * Extract regulatory knowledge from SFDR and related documents
   */
  private async extractRegulatoryKnowledge(): Promise<void> {
    // Extract from MSCI SFDR Metrics
    const msciNodes = await this.extractionPipeline.extractFromDocument(
      'MSCI SFDR Metrics.pdf',
      'MSCI',
      'REGULATION'
    );
    msciNodes.forEach(node => this.nodes.set(node.id, node));

    // Extract from RTS SFDR
    const rtsNodes = await this.extractionPipeline.extractFromDocument(
      'RTS SFDR.pdf',
      'ESMA',
      'REGULATION'
    );
    rtsNodes.forEach(node => this.nodes.set(node.id, node));

    // Extract from Joint Committee QAs
    const jcNodes = await this.extractionPipeline.extractFromDocument(
      'Consolidated JC SFDR QAs.pdf',
      'Joint Committee',
      'REQUIREMENT'
    );
    jcNodes.forEach(node => this.nodes.set(node.id, node));
  }

  /**
   * Extract AI governance knowledge from AI-related documents
   */
  private async extractAIGovernanceKnowledge(): Promise<void> {
    // Extract from "The Age of A.I."
    const aiNodes = await this.extractionPipeline.extractFromDocument(
      'The Age of A.I.- And Our Human Future',
      'AI Governance',
      'COMPLIANCE_RULE'
    );
    aiNodes.forEach(node => this.nodes.set(node.id, node));

    // Extract from HAI AI Index
    const haiNodes = await this.extractionPipeline.extractFromDocument(
      'HAI AI Index report_2025.pdf',
      'HAI',
      'METHODOLOGY'
    );
    haiNodes.forEach(node => this.nodes.set(node.id, node));
  }

  /**
   * Extract methodology knowledge from technical documents
   */
  private async extractMethodologyKnowledge(): Promise<void> {
    // Extract from MSCI PAI Attribution Framework
    const paiNodes = await this.extractionPipeline.extractFromDocument(
      'MSCI-SFDR-PAI-Attribution-Framework---FINAL.pdf',
      'MSCI',
      'METHODOLOGY'
    );
    paiNodes.forEach(node => this.nodes.set(node.id, node));

    // Extract from EU Taxonomy User Guide
    const taxonomyNodes = await this.extractionPipeline.extractFromDocument(
      'EU Taxonomy User Guide.pdf',
      'EU Commission',
      'METHODOLOGY'
    );
    taxonomyNodes.forEach(node => this.nodes.set(node.id, node));
  }

  /**
   * Build relationships between knowledge nodes
   */
  private async buildKnowledgeRelationships(): Promise<void> {
    const nodeArray = Array.from(this.nodes.values());

    for (const sourceNode of nodeArray) {
      for (const targetNode of nodeArray) {
        if (sourceNode.id !== targetNode.id) {
          const relationship = await this.identifyRelationship(sourceNode, targetNode);
          if (relationship) {
            this.relationships.set(relationship.id, relationship);
          }
        }
      }
    }
  }

  /**
   * Identify relationships between two knowledge nodes
   */
  private async identifyRelationship(source: KnowledgeNode, target: KnowledgeNode): Promise<KnowledgeRelationship | null> {
    // Check for explicit references
    if (source.content.includes(target.title) || source.content.includes(target.id)) {
      return {
        id: uuidv4(),
        sourceNodeId: source.id,
        targetNodeId: target.id,
        type: 'REFERENCES',
        strength: 0.9,
        description: `${source.title} references ${target.title}`,
        evidence: [`Direct reference in content: "${target.title}"`],
      };
    }

    // Check for semantic similarity
    const similarity = await this.calculateSemanticSimilarity(source, target);
    if (similarity > 0.7) {
      return {
        id: uuidv4(),
        sourceNodeId: source.id,
        targetNodeId: target.id,
        type: 'SUPPLEMENTS',
        strength: similarity,
        description: `${source.title} supplements ${target.title}`,
        evidence: [`Semantic similarity: ${similarity.toFixed(2)}`],
      };
    }

    // Check for regulatory hierarchy
    if (this.isRegulatoryHierarchy(source, target)) {
      return {
        id: uuidv4(),
        sourceNodeId: source.id,
        targetNodeId: target.id,
        type: 'IMPLEMENTS',
        strength: 0.8,
        description: `${source.title} implements ${target.title}`,
        evidence: [`Regulatory hierarchy: ${source.type} implements ${target.type}`],
      };
    }

    return null;
  }

  /**
   * Create regulatory frameworks from knowledge nodes
   */
  private async createRegulatoryFrameworks(): Promise<void> {
    // SFDR Framework
    const sfdrNodes = Array.from(this.nodes.values()).filter(node => 
      node.tags.includes('SFDR') || node.source.includes('MSCI') || node.source.includes('ESMA')
    );
    
    this.frameworks.set('SFDR_2023', {
      id: 'SFDR_2023',
      name: 'SFDR Regulatory Framework 2023',
      version: '2023',
      jurisdiction: 'EU',
      description: 'Comprehensive SFDR compliance framework',
      nodes: sfdrNodes,
      relationships: Array.from(this.relationships.values()).filter(rel => 
        sfdrNodes.some(node => node.id === rel.sourceNodeId || node.id === rel.targetNodeId)
      ),
      complianceRules: this.createComplianceRules(sfdrNodes),
      auditRequirements: this.createAuditRequirements(sfdrNodes),
    });

    // AI Governance Framework
    const aiNodes = Array.from(this.nodes.values()).filter(node => 
      node.tags.includes('AI') || node.tags.includes('Governance') || node.source.includes('AI')
    );
    
    this.frameworks.set('AI_GOVERNANCE', {
      id: 'AI_GOVERNANCE',
      name: 'AI Governance Framework',
      version: '2025',
      jurisdiction: 'Global',
      description: 'AI governance and ethical compliance framework',
      nodes: aiNodes,
      relationships: Array.from(this.relationships.values()).filter(rel => 
        aiNodes.some(node => node.id === rel.sourceNodeId || node.id === rel.targetNodeId)
      ),
      complianceRules: this.createComplianceRules(aiNodes),
      auditRequirements: this.createAuditRequirements(aiNodes),
    });
  }

  /**
   * Create compliance rules from knowledge nodes
   */
  private createComplianceRules(nodes: KnowledgeNode[]): ComplianceRule[] {
    const rules: ComplianceRule[] = [];

    for (const node of nodes) {
      if (node.type === 'COMPLIANCE_RULE' || node.type === 'REQUIREMENT') {
        rules.push({
          id: node.id,
          name: node.title,
          description: node.description,
          regulation: node.source,
          requirements: this.extractRequirements(node.content),
          validationLogic: this.generateValidationLogic(node),
          severity: this.determineSeverity(node),
          automated: this.canBeAutomated(node),
          humanReviewRequired: this.requiresHumanReview(node),
        });
      }
    }

    return rules;
  }

  /**
   * Create audit requirements from knowledge nodes
   */
  private createAuditRequirements(nodes: KnowledgeNode[]): AuditRequirement[] {
    const requirements: AuditRequirement[] = [];

    for (const node of nodes) {
      if (node.type === 'AUDIT_REQUIREMENT' || node.tags.includes('audit')) {
        requirements.push({
          id: node.id,
          name: node.title,
          description: node.description,
          regulation: node.source,
          evidenceTypes: this.extractEvidenceTypes(node.content),
          retentionPeriod: this.extractRetentionPeriod(node.content),
          attestationRequired: this.requiresAttestation(node),
        });
      }
    }

    return requirements;
  }

  /**
   * Query knowledge graph
   */
  async queryKnowledge(query: KnowledgeQuery): Promise<KnowledgeQueryResult> {
    const results = await this.performSemanticSearch(query.query);
    
    // Apply filters
    let filteredResults = results.filter(node => {
      if (query.filters?.nodeTypes && !query.filters.nodeTypes.includes(node.type)) {
        return false;
      }
      if (query.filters?.sources && !query.filters.sources.includes(node.source)) {
        return false;
      }
      if (query.filters?.tags && !query.filters.tags.some(tag => node.tags.includes(tag))) {
        return false;
      }
      return true;
    });

    // Apply confidence threshold
    if (query.confidence) {
      filteredResults = filteredResults.filter(node => node.confidence >= query.confidence!);
    }

    // Apply limit
    if (query.limit) {
      filteredResults = filteredResults.slice(0, query.limit);
    }

    // Get related relationships
    const relatedRelationships = Array.from(this.relationships.values()).filter(rel => 
      filteredResults.some(node => node.id === rel.sourceNodeId || node.id === rel.targetNodeId)
    );

    return {
      nodes: filteredResults,
      relationships: relatedRelationships,
      relevance: this.calculateRelevance(query.query, filteredResults),
      confidence: this.calculateAverageConfidence(filteredResults),
      reasoning: this.generateReasoning(query.query, filteredResults),
    };
  }

  /**
   * Get regulatory framework
   */
  getRegulatoryFramework(frameworkId: string): RegulatoryFramework | undefined {
    return this.frameworks.get(frameworkId);
  }

  /**
   * Get compliance rules for a specific regulation
   */
  getComplianceRules(regulation: string): ComplianceRule[] {
    const rules: ComplianceRule[] = [];
    
    Array.from(this.frameworks.values()).forEach(framework => {
      rules.push(...framework.complianceRules.filter((rule: ComplianceRule) => rule.regulation === regulation));
    });
    
    return rules;
  }

  /**
   * Get audit requirements for a specific regulation
   */
  getAuditRequirements(regulation: string): AuditRequirement[] {
    const requirements: AuditRequirement[] = [];
    
    Array.from(this.frameworks.values()).forEach(framework => {
      requirements.push(...framework.auditRequirements.filter((req: AuditRequirement) => req.regulation === regulation));
    });
    
    return requirements;
  }

  /**
   * Update knowledge graph with new information
   */
  async updateKnowledgeGraph(updates: {
    nodes?: KnowledgeNode[];
    relationships?: KnowledgeRelationship[];
    frameworks?: RegulatoryFramework[];
  }): Promise<void> {
    if (updates.nodes) {
      updates.nodes.forEach(node => this.nodes.set(node.id, node));
    }
    
    if (updates.relationships) {
      updates.relationships.forEach(rel => this.relationships.set(rel.id, rel));
    }
    
    if (updates.frameworks) {
      updates.frameworks.forEach(framework => this.frameworks.set(framework.id, framework));
    }

    // Rebuild relationships if new nodes were added
    if (updates.nodes) {
      await this.buildKnowledgeRelationships();
    }
  }

  // Helper methods
  private async calculateSemanticSimilarity(node1: KnowledgeNode, node2: KnowledgeNode): Promise<number> {
    // Simplified semantic similarity calculation
    const words1 = node1.content.toLowerCase().split(/\s+/);
    const words2 = node2.content.toLowerCase().split(/\s+/);
    
    const intersection = words1.filter(word => words2.includes(word));
    const union = Array.from(new Set([...words1, ...words2]));
    
    return intersection.length / union.length;
  }

  private isRegulatoryHierarchy(source: KnowledgeNode, target: KnowledgeNode): boolean {
    // Check if source implements target based on node types
    const hierarchy = {
      'METHODOLOGY': ['REQUIREMENT', 'REGULATION'],
      'COMPLIANCE_RULE': ['REQUIREMENT', 'REGULATION'],
      'AUDIT_REQUIREMENT': ['REQUIREMENT', 'REGULATION'],
    };
    
    return hierarchy[source.type as keyof typeof hierarchy]?.includes(target.type) || false;
  }

  private async performSemanticSearch(query: string): Promise<KnowledgeNode[]> {
    // Simplified semantic search
    const queryWords = query.toLowerCase().split(/\s+/);
    const results: Array<{ node: KnowledgeNode; score: number }> = [];

    Array.from(this.nodes.values()).forEach(node => {
      const nodeWords = node.content.toLowerCase().split(/\s+/);
      const matches = queryWords.filter(word => nodeWords.includes(word));
      const score = matches.length / queryWords.length;
      
      if (score > 0.1) {
        results.push({ node, score });
      }
    });

    return results
      .sort((a, b) => b.score - a.score)
      .map(result => result.node);
  }

  private extractRequirements(content: string): string[] {
    // Extract requirements from content
    const requirements: string[] = [];
    const requirementPatterns = [
      /must\s+(.+?)[.;]/gi,
      /shall\s+(.+?)[.;]/gi,
      /required\s+to\s+(.+?)[.;]/gi,
      /obligation\s+to\s+(.+?)[.;]/gi,
    ];

    for (const pattern of requirementPatterns) {
      const matches = content.match(pattern);
      if (matches) {
        requirements.push(...matches);
      }
    }

    return requirements;
  }

  private generateValidationLogic(node: KnowledgeNode): string {
    // Generate validation logic based on node type and content
    switch (node.type) {
      case 'THRESHOLD':
        return `Check if value >= ${this.extractThreshold(node.content)}`;
      case 'REQUIREMENT':
        return `Validate presence of required elements`;
      case 'METHODOLOGY':
        return `Apply calculation methodology`;
      default:
        return 'Manual validation required';
    }
  }

  private determineSeverity(node: KnowledgeNode): 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' {
    const criticalKeywords = ['critical', 'mandatory', 'must', 'shall'];
    const highKeywords = ['important', 'required', 'essential'];
    const mediumKeywords = ['should', 'recommended', 'advisory'];

    const content = node.content.toLowerCase();
    
    if (criticalKeywords.some(keyword => content.includes(keyword))) {
      return 'CRITICAL';
    } else if (highKeywords.some(keyword => content.includes(keyword))) {
      return 'HIGH';
    } else if (mediumKeywords.some(keyword => content.includes(keyword))) {
      return 'MEDIUM';
    } else {
      return 'LOW';
    }
  }

  private canBeAutomated(node: KnowledgeNode): boolean {
    const automatedTypes = ['THRESHOLD', 'METHODOLOGY'];
    return automatedTypes.includes(node.type);
  }

  private requiresHumanReview(node: KnowledgeNode): boolean {
    const humanReviewTypes = ['COMPLIANCE_RULE', 'AUDIT_REQUIREMENT'];
    return humanReviewTypes.includes(node.type);
  }

  private extractEvidenceTypes(content: string): string[] {
    const evidenceTypes: string[] = [];
    const evidencePatterns = [
      /documentation/i,
      /records/i,
      /reports/i,
      /certificates/i,
      /attestations/i,
    ];

    for (const pattern of evidencePatterns) {
      if (pattern.test(content)) {
        evidenceTypes.push(pattern.source);
      }
    }

    return evidenceTypes;
  }

  private extractRetentionPeriod(content: string): string {
    const retentionPattern = /retain.*?(\d+)\s*(year|month|day)/i;
    const match = content.match(retentionPattern);
    return match ? `${match[1]} ${match[2]}s` : '7 years';
  }

  private requiresAttestation(node: KnowledgeNode): boolean {
    return node.content.toLowerCase().includes('attest') || 
           node.content.toLowerCase().includes('certify') ||
           node.content.toLowerCase().includes('sign');
  }

  private extractThreshold(content: string): string {
    const thresholdPattern = /(\d+(?:\.\d+)?)\s*(%|percent|basis points|tCO2e|MWh)/i;
    const match = content.match(thresholdPattern);
    return match ? `${match[1]} ${match[2]}` : '0';
  }

  private calculateRelevance(query: string, nodes: KnowledgeNode[]): number {
    if (nodes.length === 0) return 0;
    
    const totalRelevance = nodes.reduce((sum, node) => {
      const queryWords = query.toLowerCase().split(/\s+/);
      const nodeWords = node.content.toLowerCase().split(/\s+/);
      const matches = queryWords.filter(word => nodeWords.includes(word));
      return sum + (matches.length / queryWords.length);
    }, 0);
    
    return totalRelevance / nodes.length;
  }

  private calculateAverageConfidence(nodes: KnowledgeNode[]): number {
    if (nodes.length === 0) return 0;
    
    const totalConfidence = nodes.reduce((sum, node) => sum + node.confidence, 0);
    return totalConfidence / nodes.length;
  }

  private generateReasoning(query: string, nodes: KnowledgeNode[]): string {
    if (nodes.length === 0) {
      return 'No relevant knowledge found for the query.';
    }

    const topNode = nodes[0];
    return `Found ${nodes.length} relevant knowledge nodes. Top result: "${topNode.title}" from ${topNode.source} with ${(topNode.confidence * 100).toFixed(1)}% confidence.`;
  }
}

/**
 * Knowledge extraction pipeline for processing documents
 */
class KnowledgeExtractionPipeline {
  async extractFromDocument(
    documentName: string,
    source: string,
    nodeType: KnowledgeNode['type']
  ): Promise<KnowledgeNode[]> {
    // Simplified extraction - in production, this would use NLP and document processing
    const nodes: KnowledgeNode[] = [];

    // Create sample nodes based on document type
    switch (documentName) {
      case 'MSCI SFDR Metrics.pdf':
        nodes.push(
          this.createNode('PAI_001_GHG_EMISSIONS', 'PAI 1: GHG Emissions', 'GHG emissions calculation methodology', source, nodeType, ['PAI', 'GHG', 'emissions']),
          this.createNode('PAI_002_CARBON_FOOTPRINT', 'PAI 2: Carbon Footprint', 'Carbon footprint calculation methodology', source, nodeType, ['PAI', 'carbon', 'footprint']),
          this.createNode('PAI_003_GHG_INTENSITY', 'PAI 3: GHG Intensity', 'GHG intensity calculation methodology', source, nodeType, ['PAI', 'GHG', 'intensity'])
        );
        break;
      
      case 'RTS SFDR.pdf':
        nodes.push(
          this.createNode('SFDR_DISCLOSURE_REQUIREMENTS', 'SFDR Disclosure Requirements', 'Mandatory disclosure requirements for SFDR', source, nodeType, ['SFDR', 'disclosure', 'requirements']),
          this.createNode('SFDR_TIMING_REQUIREMENTS', 'SFDR Timing Requirements', 'Timing requirements for SFDR disclosures', source, nodeType, ['SFDR', 'timing', 'requirements'])
        );
        break;
      
      case 'The Age of A.I.- And Our Human Future':
        nodes.push(
          this.createNode('AI_TRANSPARENCY', 'AI Transparency Requirements', 'Requirements for AI system transparency', source, nodeType, ['AI', 'transparency', 'governance']),
          this.createNode('AI_ACCOUNTABILITY', 'AI Accountability Requirements', 'Requirements for AI system accountability', source, nodeType, ['AI', 'accountability', 'governance'])
        );
        break;
    }

    return nodes;
  }

  private createNode(
    id: string,
    title: string,
    description: string,
    source: string,
    type: KnowledgeNode['type'],
    tags: string[]
  ): KnowledgeNode {
    return {
      id,
      type,
      title,
      description,
      content: `${title}: ${description}`,
      source,
      version: '1.0',
      tags,
      relationships: [],
      metadata: {},
      confidence: 0.9,
      lastUpdated: new Date().toISOString(),
    };
  }
}

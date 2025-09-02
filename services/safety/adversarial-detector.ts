/**
 * Adversarial Robustness Detector Service
 * 
 * Custom implementation for model safety and hallucination detection
 * Priority: HIGH - Week 2-3 implementation
 * 
 * Provides:
 * - Hallucination detection for LLM outputs
 * - Factual consistency checking
 * - Model safety validation
 * - Risk assessment and flagging
 */

export interface HallucinationResult {
  hallucinationRisk: number;
  flaggedSegments: FlaggedSegment[];
  confidence: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommendations: string[];
}

export interface FlaggedSegment {
  text: string;
  startIndex: number;
  endIndex: number;
  riskScore: number;
  reason: string;
  evidence?: string[];
}

export interface EvidenceItem {
  text: string;
  source: string;
  confidence: number;
  relevance: number;
}

export interface SafetyConfig {
  maxHallucinationRisk: number;
  minEvidenceConfidence: number;
  requireEvidenceForClaims: boolean;
  enableFactualConsistency: boolean;
  enableContradictionDetection: boolean;
}

export class AdversarialDetector {
  private config: SafetyConfig;
  private isInitialized: boolean = false;

  constructor(config?: Partial<SafetyConfig>) {
    this.config = {
      maxHallucinationRisk: 0.02, // 2% threshold
      minEvidenceConfidence: 0.8,
      requireEvidenceForClaims: true,
      enableFactualConsistency: true,
      enableContradictionDetection: true,
      ...config
    };
  }

  /**
   * Initialize the adversarial detector
   */
  async initialize(): Promise<void> {
    try {
      // Load safety models and configurations
      await this.loadSafetyModels();
      this.isInitialized = true;
      console.log('[INFO] Adversarial Detector initialized successfully');
    } catch (error) {
      console.error('[ERROR] Failed to initialize Adversarial Detector:', error);
      throw new Error(`Adversarial Detector initialization failed: ${error.message}`);
    }
  }

  /**
   * Detect hallucinations in generated text
   */
  async detectHallucination(
    text: string, 
    evidence: EvidenceItem[] = []
  ): Promise<HallucinationResult> {
    if (!this.isInitialized) {
      throw new Error('Adversarial Detector not initialized. Call initialize() first.');
    }

    try {
      const claims = this.extractClaims(text);
      const riskAssessment = await this.assessFactualConsistency(claims, evidence);
      const flaggedSegments = this.identifyHighRiskSegments(text, claims, riskAssessment);
      const overallRisk = this.calculateOverallRisk(riskAssessment, flaggedSegments);
      const riskLevel = this.determineRiskLevel(overallRisk);
      const recommendations = this.generateRecommendations(flaggedSegments, riskLevel);

      return {
        hallucinationRisk: overallRisk,
        flaggedSegments,
        confidence: this.calculateConfidence(riskAssessment),
        riskLevel,
        recommendations
      };
    } catch (error) {
      console.error('[ERROR] Failed to detect hallucination:', error);
      throw new Error(`Hallucination detection failed: ${error.message}`);
    }
  }

  /**
   * Extract factual claims from text
   */
  private extractClaims(text: string): string[] {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const claims: string[] = [];

    for (const sentence of sentences) {
      // Identify factual statements (numbers, dates, specific facts)
      if (this.isFactualStatement(sentence)) {
        claims.push(sentence.trim());
      }
    }

    return claims;
  }

  /**
   * Check if a sentence contains factual information
   */
  private isFactualStatement(sentence: string): boolean {
    const factualPatterns = [
      /\d+/, // Contains numbers
      /\b\d{4}\b/, // Contains years
      /\b(percent|%|million|billion|thousand)\b/i, // Contains quantities
      /\b(according to|based on|research shows|study found)\b/i, // Contains citations
      /\b(PAI|ESG|SFDR|Article \d+)\b/i, // Contains regulatory terms
      /\b(carbon|emissions|sustainability|environmental)\b/i // Contains ESG terms
    ];

    return factualPatterns.some(pattern => pattern.test(sentence));
  }

  /**
   * Assess factual consistency of claims against evidence
   */
  private async assessFactualConsistency(
    claims: string[], 
    evidence: EvidenceItem[]
  ): Promise<{ [claim: string]: number }> {
    const consistencyScores: { [claim: string]: number } = {};

    for (const claim of claims) {
      const relevantEvidence = this.findRelevantEvidence(claim, evidence);
      const score = this.calculateConsistencyScore(claim, relevantEvidence);
      consistencyScores[claim] = score;
    }

    return consistencyScores;
  }

  /**
   * Find evidence relevant to a specific claim
   */
  private findRelevantEvidence(claim: string, evidence: EvidenceItem[]): EvidenceItem[] {
    const relevant: EvidenceItem[] = [];
    const claimKeywords = this.extractKeywords(claim);

    for (const item of evidence) {
      const itemKeywords = this.extractKeywords(item.text);
      const relevance = this.calculateRelevance(claimKeywords, itemKeywords);
      
      if (relevance > 0.3) { // Minimum relevance threshold
        relevant.push({
          ...item,
          relevance
        });
      }
    }

    return relevant.sort((a, b) => b.relevance - a.relevance);
  }

  /**
   * Extract keywords from text
   */
  private extractKeywords(text: string): string[] {
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by']);
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word));
    
    return [...new Set(words)]; // Remove duplicates
  }

  /**
   * Calculate relevance between claim and evidence
   */
  private calculateRelevance(claimKeywords: string[], evidenceKeywords: string[]): number {
    if (claimKeywords.length === 0 || evidenceKeywords.length === 0) {
      return 0;
    }

    const intersection = claimKeywords.filter(keyword => 
      evidenceKeywords.includes(keyword)
    );
    
    const union = new Set([...claimKeywords, ...evidenceKeywords]);
    return intersection.length / union.size; // Jaccard similarity
  }

  /**
   * Calculate consistency score for a claim
   */
  private calculateConsistencyScore(claim: string, evidence: EvidenceItem[]): number {
    if (evidence.length === 0) {
      return 0.1; // Low confidence when no evidence
    }

    // Calculate weighted average of evidence confidence
    const totalWeight = evidence.reduce((sum, item) => sum + item.relevance, 0);
    const weightedConfidence = evidence.reduce((sum, item) => 
      sum + (item.confidence * item.relevance), 0
    );

    return totalWeight > 0 ? weightedConfidence / totalWeight : 0.1;
  }

  /**
   * Identify high-risk segments in text
   */
  private identifyHighRiskSegments(
    text: string, 
    claims: string[], 
    riskAssessment: { [claim: string]: number }
  ): FlaggedSegment[] {
    const flagged: FlaggedSegment[] = [];

    for (const claim of claims) {
      const riskScore = riskAssessment[claim] || 0;
      
      if (riskScore < this.config.minEvidenceConfidence) {
        const startIndex = text.indexOf(claim);
        if (startIndex !== -1) {
          flagged.push({
            text: claim,
            startIndex,
            endIndex: startIndex + claim.length,
            riskScore: 1 - riskScore, // Invert confidence to get risk
            reason: this.determineRiskReason(riskScore, claim),
            evidence: this.getSupportingEvidence(claim)
          });
        }
      }
    }

    return flagged.sort((a, b) => b.riskScore - a.riskScore);
  }

  /**
   * Determine reason for risk flagging
   */
  private determineRiskReason(confidence: number, claim: string): string {
    if (confidence < 0.3) {
      return 'No supporting evidence found';
    } else if (confidence < 0.6) {
      return 'Limited evidence support';
    } else if (confidence < 0.8) {
      return 'Moderate evidence support';
    } else {
      return 'Sufficient evidence support';
    }
  }

  /**
   * Get supporting evidence for a claim
   */
  private getSupportingEvidence(claim: string): string[] {
    // In a real implementation, this would query the evidence database
    return [`Evidence for: ${claim.substring(0, 50)}...`];
  }

  /**
   * Calculate overall risk score
   */
  private calculateOverallRisk(
    riskAssessment: { [claim: string]: number },
    flaggedSegments: FlaggedSegment[]
  ): number {
    if (Object.keys(riskAssessment).length === 0) {
      return 0.5; // Default risk when no claims found
    }

    const avgConfidence = Object.values(riskAssessment).reduce((sum, score) => sum + score, 0) / Object.keys(riskAssessment).length;
    const riskFromFlagged = flaggedSegments.length > 0 ? 
      flaggedSegments.reduce((sum, segment) => sum + segment.riskScore, 0) / flaggedSegments.length : 0;

    return Math.max(1 - avgConfidence, riskFromFlagged);
  }

  /**
   * Determine risk level based on score
   */
  private determineRiskLevel(riskScore: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    if (riskScore < 0.2) return 'LOW';
    if (riskScore < 0.4) return 'MEDIUM';
    if (riskScore < 0.6) return 'HIGH';
    return 'CRITICAL';
  }

  /**
   * Calculate overall confidence
   */
  private calculateConfidence(riskAssessment: { [claim: string]: number }): number {
    if (Object.keys(riskAssessment).length === 0) {
      return 0.5;
    }

    const scores = Object.values(riskAssessment);
    return scores.reduce((sum, score) => sum + score, 0) / scores.length;
  }

  /**
   * Generate recommendations based on risk assessment
   */
  private generateRecommendations(
    flaggedSegments: FlaggedSegment[], 
    riskLevel: string
  ): string[] {
    const recommendations: string[] = [];

    if (riskLevel === 'CRITICAL') {
      recommendations.push('Require human review before publication');
      recommendations.push('Add additional evidence sources');
    } else if (riskLevel === 'HIGH') {
      recommendations.push('Review flagged segments manually');
      recommendations.push('Consider adding more evidence');
    } else if (riskLevel === 'MEDIUM') {
      recommendations.push('Monitor for consistency issues');
    }

    if (flaggedSegments.length > 0) {
      recommendations.push(`Review ${flaggedSegments.length} flagged segments`);
    }

    return recommendations;
  }

  /**
   * Load safety models and configurations
   */
  private async loadSafetyModels(): Promise<void> {
    // In a real implementation, this would load pre-trained models
    // For now, we'll use rule-based detection
    console.log('[INFO] Loading safety models...');
    await new Promise(resolve => setTimeout(resolve, 100)); // Simulate loading
  }

  /**
   * Validate safety configuration
   */
  validateConfig(): { isValid: boolean; issues: string[] } {
    const issues: string[] = [];

    if (this.config.maxHallucinationRisk < 0 || this.config.maxHallucinationRisk > 1) {
      issues.push('maxHallucinationRisk must be between 0 and 1');
    }

    if (this.config.minEvidenceConfidence < 0 || this.config.minEvidenceConfidence > 1) {
      issues.push('minEvidenceConfidence must be between 0 and 1');
    }

    return {
      isValid: issues.length === 0,
      issues
    };
  }

  /**
   * Update safety configuration
   */
  updateConfig(newConfig: Partial<SafetyConfig>): void {
    this.config = { ...this.config, ...newConfig };
    const validation = this.validateConfig();
    
    if (!validation.isValid) {
      throw new Error(`Invalid configuration: ${validation.issues.join(', ')}`);
    }
  }

  /**
   * Get current configuration
   */
  getConfig(): SafetyConfig {
    return { ...this.config };
  }
}

/**
 * Factory function to create Adversarial Detector instances
 */
export function createAdversarialDetector(config?: Partial<SafetyConfig>): AdversarialDetector {
  return new AdversarialDetector(config);
}

/**
 * Utility function to validate text for safety
 */
export function validateTextSafety(text: string): boolean {
  // Basic safety validation
  const dangerousPatterns = [
    /\b(confidential|secret|private)\b/i,
    /\b(personal|identifiable)\s+(data|information)\b/i,
    /\b(credit\s+card|ssn|password)\b/i
  ];

  return !dangerousPatterns.some(pattern => pattern.test(text));
}

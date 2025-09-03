/**
 * Critical Success Factors Orchestrator
 * 
 * Integrates both critical success factors:
 * 1. EVIDENCE PROVENANCE (MUST HAVE)
 * 2. QUANTITATIVE VALIDATION (MUST HAVE)
 * 
 * Provides unified workflow for SFDR compliance with:
 * - End-to-end evidence tracking
 * - Multi-dimensional validation
 * - Regulatory compliance monitoring
 * - Audit trail generation
 */

import { createClient } from '@supabase/supabase-js';
import { EnhancedEvidenceProvenanceService, EvidenceProvenanceConfig } from './enhanced-evidence-provenance';
import { EnhancedQuantitativeValidationService, QuantitativeValidationConfig } from './enhanced-quantitative-validation';
import { 
  PAIIndicator, 
  SFDRClassification, 
  Fund, 
  ProvenanceChain,
  QuantitativeScore,
  ValidationResult
} from '../types';

export interface CriticalSuccessFactorsConfig {
  evidenceProvenance: EvidenceProvenanceConfig;
  quantitativeValidation: QuantitativeValidationConfig;
  regulatoryCompliance: {
    esma: boolean;
    sfdr: boolean;
    gdpr: boolean;
    iso27001: boolean;
  };
  workflowSettings: {
    autoHumanReview: boolean;
    escalationThreshold: number;
    complianceThreshold: number;
    auditLevel: 'basic' | 'comprehensive' | 'enterprise';
  };
}

export interface ComplianceWorkflow {
  workflowId: string;
  fundId: string;
  status: 'INITIATED' | 'EVIDENCE_COLLECTION' | 'QUANTITATIVE_VALIDATION' | 'HUMAN_REVIEW' | 'COMPLETED' | 'FAILED';
  currentStep: string;
  evidenceProvenance: {
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
    provenanceChains: ProvenanceChain[];
    documentEvidence: any[];
    regulatoryMappings: any[];
  };
  quantitativeValidation: {
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
    scores: QuantitativeScore[];
    validationResults: ValidationResult[];
    thresholds: any[];
  };
  humanReview: {
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED';
    reviews: any[];
    approvals: any[];
    rejections: any[];
  };
  overallCompliance: {
    status: 'COMPLIANT' | 'NON_COMPLIANT' | 'PARTIALLY_COMPLIANT' | 'UNDER_REVIEW';
    score: number;
    confidence: number;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  };
  auditTrail: any[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface ComplianceReport {
  reportId: string;
  fundId: string;
  fundName: string;
  classification: SFDRClassification;
  evidenceProvenance: {
    totalEvidence: number;
    documentCount: number;
    regulatoryMappings: number;
    humanReviews: number;
    auditTrailLength: number;
    blockchainVerified: boolean;
    overallScore: number;
  };
  quantitativeValidation: {
    totalIndicators: number;
    compliantIndicators: number;
    averageScore: number;
    thresholdCompliance: number;
    statisticalValidation: number;
    externalBenchmarks: number;
    overallScore: number;
  };
  regulatoryCompliance: {
    esmaCompliance: boolean;
    sfdrCompliance: boolean;
    overallStatus: string;
    complianceScore: number;
    riskAssessment: string;
    recommendations: string[];
  };
  summary: {
    overallStatus: string;
    overallScore: number;
    confidence: number;
    riskLevel: string;
    nextSteps: string[];
    auditRequirements: string[];
  };
  generatedAt: string;
}

export class CriticalSuccessFactorsOrchestrator {
  private supabase: any;
  private config: CriticalSuccessFactorsConfig;
  private evidenceProvenanceService: EnhancedEvidenceProvenanceService;
  private quantitativeValidationService: EnhancedQuantitativeValidationService;

  constructor(config: CriticalSuccessFactorsConfig) {
    this.config = config;
    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    this.evidenceProvenanceService = new EnhancedEvidenceProvenanceService(config.evidenceProvenance);
    this.quantitativeValidationService = new EnhancedQuantitativeValidationService(config.quantitativeValidation);
  }

  /**
   * Initiate compliance workflow for a fund
   */
  async initiateComplianceWorkflow(fund: Fund): Promise<ComplianceWorkflow> {
    try {
      const workflow: ComplianceWorkflow = {
        workflowId: `WORKFLOW_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        fundId: fund.isin,
        status: 'INITIATED',
        currentStep: 'EVIDENCE_COLLECTION',
        evidenceProvenance: {
          status: 'PENDING',
          provenanceChains: [],
          documentEvidence: [],
          regulatoryMappings: []
        },
        quantitativeValidation: {
          status: 'PENDING',
          scores: [],
          validationResults: [],
          thresholds: []
        },
        humanReview: {
          status: 'PENDING',
          reviews: [],
          approvals: [],
          rejections: []
        },
        overallCompliance: {
          status: 'UNDER_REVIEW',
          score: 0,
          confidence: 0,
          riskLevel: 'HIGH'
        },
        auditTrail: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Store workflow
      await this.storeComplianceWorkflow(workflow);

      // Start evidence collection
      await this.startEvidenceCollection(workflow, fund);

      return workflow;
    } catch (error) {
      console.error('Error initiating compliance workflow:', error);
      throw new Error(`Failed to initiate compliance workflow: ${error.message}`);
    }
  }

  /**
   * Start evidence collection phase
   */
  private async startEvidenceCollection(workflow: ComplianceWorkflow, fund: Fund): Promise<void> {
    try {
      workflow.status = 'EVIDENCE_COLLECTION';
      workflow.currentStep = 'DOCUMENT_PROCESSING';
      workflow.updatedAt = new Date().toISOString();

      // Process fund documents
      const documentEvidence = await this.processFundDocuments(fund);
      workflow.evidenceProvenance.documentEvidence = documentEvidence;

      // Create evidence chains for PAI indicators
      const provenanceChains: ProvenanceChain[] = [];
      for (const indicator of fund.paiIndicators) {
        const evidenceData = {
          documents: documentEvidence,
          regulatoryReferences: this.getRegulatoryReferences(indicator),
          extractionMethod: 'AI_ENHANCED_EXTRACTION',
          confidence: indicator.confidence
        };

        const provenanceChain = await this.evidenceProvenanceService.createEvidenceChain(
          indicator.id,
          evidenceData
        );
        provenanceChains.push(provenanceChain);
      }

      workflow.evidenceProvenance.provenanceChains = provenanceChains;
      workflow.evidenceProvenance.status = 'COMPLETED';

      // Validate regulatory mappings
      const regulatoryMappings = await this.validateRegulatoryMappings(workflow, fund);
      workflow.evidenceProvenance.regulatoryMappings = regulatoryMappings;

      // Move to quantitative validation
      await this.startQuantitativeValidation(workflow, fund);

    } catch (error) {
      console.error('Error in evidence collection:', error);
      workflow.status = 'FAILED';
      workflow.updatedAt = new Date().toISOString();
      await this.updateComplianceWorkflow(workflow);
      throw error;
    }
  }

  /**
   * Process fund documents for evidence
   */
  private async processFundDocuments(fund: Fund): Promise<any[]> {
    const documentEvidence: any[] = [];

    for (const document of fund.documents) {
      const evidence = {
        documentId: document.id,
        documentHash: document.hash,
        documentType: document.type,
        sourceUrl: document.url,
        uploadTimestamp: document.uploadDate,
        fileSize: 0, // Would be extracted from actual file
        mimeType: 'application/pdf', // Would be detected
        extractedContent: '', // Would be extracted using OCR/AI
        extractionConfidence: 0.9, // Would be calculated
        extractionMethod: 'AI_ENHANCED_EXTRACTION',
        pageNumbers: [1], // Would be extracted
        lineNumbers: [1] // Would be extracted
      };

      documentEvidence.push(evidence);
    }

    return documentEvidence;
  }

  /**
   * Get regulatory references for PAI indicator
   */
  private getRegulatoryReferences(indicator: PAIIndicator): string[] {
    // Map PAI indicators to SFDR regulatory references
    const regulatoryMap: Record<string, string[]> = {
      'carbon_emissions': ['SFDR_ARTICLE_8', 'SFDR_ARTICLE_9'],
      'energy_efficiency': ['SFDR_ARTICLE_8', 'SFDR_ARTICLE_9'],
      'biodiversity': ['SFDR_ARTICLE_9'],
      'water_management': ['SFDR_ARTICLE_8', 'SFDR_ARTICLE_9'],
      'social_responsibility': ['SFDR_ARTICLE_8', 'SFDR_ARTICLE_9'],
      'governance': ['SFDR_ARTICLE_8', 'SFDR_ARTICLE_9']
    };

    return regulatoryMap[indicator.name.toLowerCase()] || ['SFDR_ARTICLE_8'];
  }

  /**
   * Validate regulatory mappings
   */
  private async validateRegulatoryMappings(workflow: ComplianceWorkflow, fund: Fund): Promise<any[]> {
    const allMappings: any[] = [];

    for (const indicator of fund.paiIndicators) {
      const regulatoryReferences = this.getRegulatoryReferences(indicator);
      const mappings = await this.evidenceProvenanceService.validateRegulatoryMapping(
        indicator.id,
        regulatoryReferences
      );
      allMappings.push(...mappings);
    }

    return allMappings;
  }

  /**
   * Start quantitative validation phase
   */
  private async startQuantitativeValidation(workflow: ComplianceWorkflow, fund: Fund): Promise<void> {
    try {
      workflow.status = 'QUANTITATIVE_VALIDATION';
      workflow.currentStep = 'INDICATOR_VALIDATION';
      workflow.updatedAt = new Date().toISOString();

      // Define quantitative thresholds
      const thresholds = this.defineQuantitativeThresholds();

      // Validate each PAI indicator
      const validationResults: ValidationResult[] = [];
      const scores: QuantitativeScore[] = [];

      for (const indicator of fund.paiIndicators) {
        // Validate against thresholds
        const validationResult = await this.quantitativeValidationService.validatePAIIndicator(
          indicator,
          thresholds
        );
        validationResults.push(validationResult);

        // Create quantitative score
        const score = await this.quantitativeValidationService.createQuantitativeScore(
          indicator,
          thresholds
        );
        scores.push(score);
      }

      workflow.quantitativeValidation.validationResults = validationResults;
      workflow.quantitativeValidation.scores = scores;
      workflow.quantitativeValidation.thresholds = thresholds;
      workflow.quantitativeValidation.status = 'COMPLETED';

      // Calculate overall compliance
      await this.calculateOverallCompliance(workflow);

      // Move to human review if required
      if (this.config.workflowSettings.autoHumanReview) {
        await this.startHumanReview(workflow);
      } else {
        workflow.status = 'COMPLETED';
        workflow.completedAt = new Date().toISOString();
      }

      await this.updateComplianceWorkflow(workflow);

    } catch (error) {
      console.error('Error in quantitative validation:', error);
      workflow.status = 'FAILED';
      workflow.updatedAt = new Date().toISOString();
      await this.updateComplianceWorkflow(workflow);
      throw error;
    }
  }

  /**
   * Define quantitative thresholds for SFDR compliance
   */
  private defineQuantitativeThresholds(): any[] {
    return [
      {
        thresholdId: 'THRESHOLD_001',
        indicatorName: 'carbon_emissions',
        thresholdType: 'MAXIMUM',
        value: 500, // kg CO2e per million EUR
        unit: 'kg CO2e',
        confidenceLevel: 0.95,
        regulatoryReference: 'SFDR_ARTICLE_8',
        validationMethod: 'REGULATORY_BENCHMARK',
        lastUpdated: new Date().toISOString()
      },
      {
        thresholdId: 'THRESHOLD_002',
        indicatorName: 'energy_efficiency',
        thresholdType: 'MINIMUM',
        value: 70, // % of portfolio in energy-efficient companies
        unit: '%',
        confidenceLevel: 0.95,
        regulatoryReference: 'SFDR_ARTICLE_8',
        validationMethod: 'STATISTICAL_ANALYSIS',
        lastUpdated: new Date().toISOString()
      },
      {
        thresholdId: 'THRESHOLD_003',
        indicatorName: 'biodiversity',
        thresholdType: 'MINIMUM',
        value: 30, // % of portfolio with biodiversity protection
        unit: '%',
        confidenceLevel: 0.95,
        regulatoryReference: 'SFDR_ARTICLE_9',
        validationMethod: 'EXTERNAL_BENCHMARK',
        lastUpdated: new Date().toISOString()
      }
    ];
  }

  /**
   * Calculate overall compliance status
   */
  private async calculateOverallCompliance(workflow: ComplianceWorkflow): Promise<void> {
    const evidenceScore = this.calculateEvidenceScore(workflow.evidenceProvenance);
    const validationScore = this.calculateValidationScore(workflow.quantitativeValidation);

    const overallScore = (evidenceScore * 0.5) + (validationScore * 0.5);
    const confidence = this.calculateOverallConfidence(workflow);
    const riskLevel = this.calculateRiskLevel(overallScore, confidence);

    let status: 'COMPLIANT' | 'NON_COMPLIANT' | 'PARTIALLY_COMPLIANT' | 'UNDER_REVIEW';
    if (overallScore >= this.config.workflowSettings.complianceThreshold) {
      status = 'COMPLIANT';
    } else if (overallScore >= this.config.workflowSettings.complianceThreshold * 0.8) {
      status = 'PARTIALLY_COMPLIANT';
    } else {
      status = 'NON_COMPLIANT';
    }

    workflow.overallCompliance = {
      status,
      score: overallScore,
      confidence,
      riskLevel
    };
  }

  /**
   * Calculate evidence score
   */
  private calculateEvidenceScore(evidenceProvenance: any): number {
    let score = 0;
    
    if (evidenceProvenance.status === 'COMPLETED') score += 0.4;
    if (evidenceProvenance.provenanceChains.length > 0) score += 0.3;
    if (evidenceProvenance.regulatoryMappings.length > 0) score += 0.3;
    
    return score;
  }

  /**
   * Calculate validation score
   */
  private calculateValidationScore(quantitativeValidation: any): number {
    if (quantitativeValidation.status !== 'COMPLETED') return 0;
    
    const validationResults = quantitativeValidation.validationResults;
    const passCount = validationResults.filter((r: any) => r.status === 'PASS').length;
    
    return validationResults.length > 0 ? passCount / validationResults.length : 0;
  }

  /**
   * Calculate overall confidence
   */
  private calculateOverallConfidence(workflow: ComplianceWorkflow): number {
    const evidenceConfidence = workflow.evidenceProvenance.provenanceChains.reduce(
      (sum, chain) => sum + (chain.documentProvenance.confidence || 0), 0
    ) / Math.max(workflow.evidenceProvenance.provenanceChains.length, 1);

    const validationConfidence = workflow.quantitativeValidation.validationResults.reduce(
      (sum, result) => sum + result.confidence, 0
    ) / Math.max(workflow.quantitativeValidation.validationResults.length, 1);

    return (evidenceConfidence + validationConfidence) / 2;
  }

  /**
   * Calculate risk level
   */
  private calculateRiskLevel(score: number, confidence: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    if (score >= 0.8 && confidence >= 0.8) return 'LOW';
    if (score >= 0.6 && confidence >= 0.6) return 'MEDIUM';
    if (score >= 0.4 && confidence >= 0.4) return 'HIGH';
    return 'CRITICAL';
  }

  /**
   * Start human review phase
   */
  private async startHumanReview(workflow: ComplianceWorkflow): Promise<void> {
    workflow.status = 'HUMAN_REVIEW';
    workflow.currentStep = 'REVIEW_ASSIGNMENT';
    workflow.humanReview.status = 'IN_PROGRESS';
    workflow.updatedAt = new Date().toISOString();

    // Create human review workflows for critical items
    if (workflow.overallCompliance.riskLevel === 'HIGH' || workflow.overallCompliance.riskLevel === 'CRITICAL') {
      await this.createHumanReviewWorkflows(workflow);
    } else {
      workflow.humanReview.status = 'SKIPPED';
      workflow.status = 'COMPLETED';
      workflow.completedAt = new Date().toISOString();
    }
  }

  /**
   * Create human review workflows
   */
  private async createHumanReviewWorkflows(workflow: ComplianceWorkflow): Promise<void> {
    // Create review workflow for evidence provenance
    if (workflow.evidenceProvenance.status === 'COMPLETED') {
      const evidenceReview = await this.evidenceProvenanceService.createHumanReviewWorkflow(
        workflow.workflowId,
        'INITIAL',
        'REVIEWER_001',
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days from now
      );
      workflow.humanReview.reviews.push(evidenceReview);
    }

    // Create review workflow for quantitative validation
    if (workflow.quantitativeValidation.status === 'COMPLETED') {
      const validationReview = await this.evidenceProvenanceService.createHumanReviewWorkflow(
        workflow.workflowId,
        'PEER_REVIEW',
        'REVIEWER_002',
        new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString() // 5 days from now
      );
      workflow.humanReview.reviews.push(validationReview);
    }
  }

  /**
   * Generate comprehensive compliance report
   */
  async generateComplianceReport(workflowId: string): Promise<ComplianceReport> {
    const workflow = await this.getComplianceWorkflow(workflowId);
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const fund = await this.getFund(workflow.fundId);
    if (!fund) {
      throw new Error(`Fund ${workflow.fundId} not found`);
    }

    const report: ComplianceReport = {
      reportId: `REPORT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      fundId: workflow.fundId,
      fundName: fund.name,
      classification: fund.classification,
      evidenceProvenance: {
        totalEvidence: workflow.evidenceProvenance.provenanceChains.length,
        documentCount: workflow.evidenceProvenance.documentEvidence.length,
        regulatoryMappings: workflow.evidenceProvenance.regulatoryMappings.length,
        humanReviews: workflow.humanReview.reviews.length,
        auditTrailLength: workflow.auditTrail.length,
        blockchainVerified: this.config.evidenceProvenance.blockchainEnabled,
        overallScore: this.calculateEvidenceScore(workflow.evidenceProvenance)
      },
      quantitativeValidation: {
        totalIndicators: workflow.quantitativeValidation.scores.length,
        compliantIndicators: workflow.quantitativeValidation.validationResults.filter(r => r.status === 'PASS').length,
        averageScore: workflow.quantitativeValidation.scores.reduce((sum, s) => sum + s.normalizedValue, 0) / Math.max(workflow.quantitativeValidation.scores.length, 1),
        thresholdCompliance: this.calculateValidationScore(workflow.quantitativeValidation),
        statisticalValidation: workflow.quantitativeValidation.validationResults.filter(r => r.validationType === 'STATISTICAL').length,
        externalBenchmarks: workflow.quantitativeValidation.validationResults.filter(r => r.validationType === 'EXTERNAL_BENCHMARK').length,
        overallScore: this.calculateValidationScore(workflow.quantitativeValidation)
      },
      regulatoryCompliance: {
        esmaCompliance: this.config.regulatoryCompliance.esma,
        sfdrCompliance: this.config.regulatoryCompliance.sfdr,
        overallStatus: workflow.overallCompliance.status,
        complianceScore: workflow.overallCompliance.score,
        riskAssessment: workflow.overallCompliance.riskLevel,
        recommendations: this.generateRecommendations(workflow)
      },
      summary: {
        overallStatus: workflow.overallCompliance.status,
        overallScore: workflow.overallCompliance.score,
        confidence: workflow.overallCompliance.confidence,
        riskLevel: workflow.overallCompliance.riskLevel,
        nextSteps: this.generateNextSteps(workflow),
        auditRequirements: this.generateAuditRequirements(workflow)
      },
      generatedAt: new Date().toISOString()
    };

    // Store report
    await this.storeComplianceReport(report);

    return report;
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(workflow: ComplianceWorkflow): string[] {
    const recommendations: string[] = [];

    if (workflow.overallCompliance.score < 0.8) {
      recommendations.push('Improve overall compliance score through enhanced evidence collection and validation');
    }

    if (workflow.evidenceProvenance.status !== 'COMPLETED') {
      recommendations.push('Complete evidence provenance collection for all PAI indicators');
    }

    if (workflow.quantitativeValidation.status !== 'COMPLETED') {
      recommendations.push('Complete quantitative validation for all PAI indicators');
    }

    if (workflow.overallCompliance.riskLevel === 'HIGH' || workflow.overallCompliance.riskLevel === 'CRITICAL') {
      recommendations.push('Implement risk mitigation strategies for high-risk areas');
    }

    return recommendations;
  }

  /**
   * Generate next steps
   */
  private generateNextSteps(workflow: ComplianceWorkflow): string[] {
    const nextSteps: string[] = [];

    if (workflow.status === 'COMPLETED') {
      nextSteps.push('Schedule periodic compliance review');
      nextSteps.push('Monitor regulatory changes and update compliance framework');
      nextSteps.push('Implement continuous improvement processes');
    } else if (workflow.status === 'HUMAN_REVIEW') {
      nextSteps.push('Complete human review workflows');
      nextSteps.push('Address any review comments or concerns');
      nextSteps.push('Finalize compliance assessment');
    } else {
      nextSteps.push('Complete current workflow phase');
      nextSteps.push('Address any identified issues');
      nextSteps.push('Proceed to next workflow phase');
    }

    return nextSteps;
  }

  /**
   * Generate audit requirements
   */
  private generateAuditRequirements(workflow: ComplianceWorkflow): string[] {
    const auditRequirements: string[] = [];

    if (this.config.workflowSettings.auditLevel === 'enterprise') {
      auditRequirements.push('External audit by Big 4 firm');
      auditRequirements.push('Regulatory compliance review');
      auditRequirements.push('Data lineage verification');
    } else if (this.config.workflowSettings.auditLevel === 'comprehensive') {
      auditRequirements.push('Internal audit review');
      auditRequirements.push('Peer review validation');
      auditRequirements.push('Documentation review');
    } else {
      auditRequirements.push('Basic compliance check');
      auditRequirements.push('Documentation review');
    }

    return auditRequirements;
  }

  /**
   * Store compliance workflow
   */
  private async storeComplianceWorkflow(workflow: ComplianceWorkflow): Promise<void> {
    const { error } = await this.supabase
      .from('compliance_workflows')
      .insert({
        workflow_id: workflow.workflowId,
        fund_id: workflow.fundId,
        status: workflow.status,
        current_step: workflow.currentStep,
        evidence_provenance: workflow.evidenceProvenance,
        quantitative_validation: workflow.quantitativeValidation,
        human_review: workflow.humanReview,
        overall_compliance: workflow.overallCompliance,
        audit_trail: workflow.auditTrail,
        created_at: workflow.createdAt,
        updated_at: workflow.updatedAt,
        completed_at: workflow.completedAt
      });

    if (error) {
      throw new Error(`Failed to store compliance workflow: ${error.message}`);
    }
  }

  /**
   * Update compliance workflow
   */
  private async updateComplianceWorkflow(workflow: ComplianceWorkflow): Promise<void> {
    const { error } = await this.supabase
      .from('compliance_workflows')
      .update({
        status: workflow.status,
        current_step: workflow.currentStep,
        evidence_provenance: workflow.evidenceProvenance,
        quantitative_validation: workflow.quantitativeValidation,
        human_review: workflow.humanReview,
        overall_compliance: workflow.overallCompliance,
        audit_trail: workflow.auditTrail,
        updated_at: workflow.updatedAt,
        completed_at: workflow.completedAt
      })
      .eq('workflow_id', workflow.workflowId);

    if (error) {
      throw new Error(`Failed to update compliance workflow: ${error.message}`);
    }
  }

  /**
   * Get compliance workflow
   */
  private async getComplianceWorkflow(workflowId: string): Promise<ComplianceWorkflow | null> {
    const { data, error } = await this.supabase
      .from('compliance_workflows')
      .select('*')
      .eq('workflow_id', workflowId)
      .single();

    if (error) {
      console.error('Error retrieving workflow:', error);
      return null;
    }

    return data;
  }

  /**
   * Get fund information
   */
  private async getFund(fundId: string): Promise<Fund | null> {
    const { data, error } = await this.supabase
      .from('funds')
      .select('*')
      .eq('isin', fundId)
      .single();

    if (error) {
      console.error('Error retrieving fund:', error);
      return null;
    }

    return data;
  }

  /**
   * Store compliance report
   */
  private async storeComplianceReport(report: ComplianceReport): Promise<void> {
    const { error } = await this.supabase
      .from('compliance_reports')
      .insert({
        report_id: report.reportId,
        fund_id: report.fundId,
        fund_name: report.fundName,
        classification: report.classification,
        evidence_provenance: report.evidenceProvenance,
        quantitative_validation: report.quantitativeValidation,
        regulatory_compliance: report.regulatoryCompliance,
        summary: report.summary,
        generated_at: report.generatedAt
      });

    if (error) {
      throw new Error(`Failed to store compliance report: ${error.message}`);
    }
  }

  /**
   * Get workflow status
   */
  async getWorkflowStatus(workflowId: string): Promise<ComplianceWorkflow | null> {
    return await this.getComplianceWorkflow(workflowId);
  }

  /**
   * Get all workflows for a fund
   */
  async getFundWorkflows(fundId: string): Promise<ComplianceWorkflow[]> {
    const { data, error } = await this.supabase
      .from('compliance_workflows')
      .select('*')
      .eq('fund_id', fundId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to retrieve fund workflows: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get compliance statistics
   */
  async getComplianceStatistics(): Promise<{
    totalWorkflows: number;
    completedWorkflows: number;
    failedWorkflows: number;
    averageComplianceScore: number;
    riskDistribution: Record<string, number>;
  }> {
    const { data, error } = await this.supabase
      .from('compliance_workflows')
      .select('status, overall_compliance');

    if (error) {
      throw new Error(`Failed to retrieve compliance statistics: ${error.message}`);
    }

    const totalWorkflows = data.length;
    const completedWorkflows = data.filter(w => w.status === 'COMPLETED').length;
    const failedWorkflows = data.filter(w => w.status === 'FAILED').length;
    
    const completedScores = data
      .filter(w => w.status === 'COMPLETED' && w.overall_compliance?.score)
      .map(w => w.overall_compliance.score);
    
    const averageComplianceScore = completedScores.length > 0 
      ? completedScores.reduce((sum, score) => sum + score, 0) / completedScores.length 
      : 0;

    const riskDistribution = data.reduce((acc, w) => {
      const riskLevel = w.overall_compliance?.riskLevel || 'UNKNOWN';
      acc[riskLevel] = (acc[riskLevel] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalWorkflows,
      completedWorkflows,
      failedWorkflows,
      averageComplianceScore,
      riskDistribution
    };
  }
}

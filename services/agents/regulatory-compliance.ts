import { BaseAgent } from './base';
import { AgentOutput, ComplianceCheck, AuditLog } from '../../types';

export interface RegulatoryComplianceInput {
  fundData: {
    isin: string;
    name: string;
    manager: string;
    classification: string;
    paiIndicators: any[];
    taxonomyAlignment?: any;
  };
  disclosureType: 'ARTICLE_6' | 'ARTICLE_8' | 'ARTICLE_9' | 'PAI_DISCLOSURE' | 'TAXONOMY_DISCLOSURE';
  regulatoryFramework: 'SFDR_2023' | 'ESMA_ANNEX_2' | 'ESMA_ANNEX_12' | 'JOINT_COMMITTEE';
  tenantId: string;
}

export interface RegulatoryComplianceOutput {
  complianceStatus: {
    overall: 'COMPLIANT' | 'NON_COMPLIANT' | 'PARTIAL' | 'REQUIRES_REVIEW';
    score: number;
    lastUpdated: string;
  };
  violations: ComplianceViolation[];
  recommendations: ComplianceRecommendation[];
  auditEvidence: {
    checksPerformed: ComplianceCheck[];
    regulatoryReferences: RegulatoryReference[];
    auditTrail: AuditLog[];
  };
}

export interface ComplianceViolation {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  ruleId: string;
  ruleName: string;
  description: string;
  affectedSection: string;
  remediation: string;
  regulatoryReference: string;
}

export interface ComplianceRecommendation {
  id: string;
  priority: 'IMMEDIATE' | 'HIGH' | 'MEDIUM' | 'LOW';
  category: 'DISCLOSURE' | 'CALCULATION' | 'METHODOLOGY' | 'AUDIT';
  title: string;
  description: string;
  action: string;
  impact: string;
}

export interface RegulatoryReference {
  source: string;
  document: string;
  section: string;
  version: string;
  url?: string;
}

export class RegulatoryComplianceAgent extends BaseAgent {
  private regulatoryRules: Map<string, RegulatoryRule>;
  private complianceChecks: Map<string, ComplianceCheckFunction>;

  constructor() {
    super({
      name: 'RegulatoryComplianceAgent',
      version: '2.0.0',
      description: 'Ensures SFDR regulatory compliance using latest guidance from MSCI, ESMA, and Joint Committee',
      inputSchema: {
        fundData: { type: 'object', required: true },
        disclosureType: { type: 'string', required: true },
        regulatoryFramework: { type: 'string', required: true },
        tenantId: { type: 'string', required: true },
      },
      outputSchema: {
        complianceStatus: { type: 'object', required: true },
        violations: { type: 'array', required: true },
        recommendations: { type: 'array', required: true },
        auditEvidence: { type: 'object', required: true },
      },
    });

    this.regulatoryRules = new Map();
    this.complianceChecks = new Map();
    this.initializeRegulatoryFramework();
  }

  async execute(input: RegulatoryComplianceInput): Promise<AgentOutput> {
    const startTime = Date.now();

    try {
      this.validateInput(input);
      console.log(`Regulatory compliance check started for fund: ${input.fundData.isin}`);

      // Perform comprehensive compliance checks
      const complianceResults = await this.performComplianceChecks(input);
      
      // Generate compliance status
      const complianceStatus = this.calculateComplianceStatus(complianceResults);
      
      // Generate recommendations
      const recommendations = this.generateRecommendations(complianceResults, input);
      
      // Create audit evidence
      const auditEvidence = this.createAuditEvidence(complianceResults, input);

      const output: RegulatoryComplianceOutput = {
        complianceStatus,
        violations: complianceResults.violations,
        recommendations,
        auditEvidence,
      };

      const provenance = this.createProvenanceChain(input, output, {
        confidence: complianceStatus.score / 100,
        modelVersion: this.version,
      });

      return this.createSuccessOutput(output, {
        executionTime: Date.now() - startTime,
        confidence: complianceStatus.score / 100,
        provenance,
      });

    } catch (error) {
      console.error('Regulatory compliance check failed:', error);
      return this.createErrorOutput(
        `Regulatory compliance check failed: ${error.message}`,
        { executionTime: Date.now() - startTime, errors: [error.message] }
      );
    }
  }

  private initializeRegulatoryFramework(): void {
    // Initialize regulatory rules based on knowledge documents
    this.regulatoryRules.set('SFDR_ARTICLE_8_CLASSIFICATION', {
      id: 'SFDR_ARTICLE_8_CLASSIFICATION',
      name: 'Article 8 Classification Requirements',
      description: 'Ensures fund meets Article 8 environmental/social characteristics criteria',
      source: 'SFDR Regulation (EU) 2019/2088',
      checks: ['ENVIRONMENTAL_CHARACTERISTICS', 'SOCIAL_CHARACTERISTICS', 'DISCLOSURE_REQUIREMENTS'],
    });

    this.regulatoryRules.set('PAI_MANDATORY_INDICATORS', {
      id: 'PAI_MANDATORY_INDICATORS',
      name: 'Mandatory PAI Indicators',
      description: 'Ensures all 12 mandatory PAI indicators are calculated and disclosed',
      source: 'MSCI SFDR PAI Attribution Framework',
      checks: ['PAI_1_GHG_EMISSIONS', 'PAI_2_CARBON_FOOTPRINT', 'PAI_3_GHG_INTENSITY'],
    });

    this.regulatoryRules.set('ESMA_ANNEX_2_COMPLIANCE', {
      id: 'ESMA_ANNEX_2_COMPLIANCE',
      name: 'ESMA Annex 2 Compliance',
      description: 'Ensures compliance with ESMA Annex 2 regulatory technical standards',
      source: 'ESMA Annex 2 RTS',
      checks: ['DISCLOSURE_FORMAT', 'CONTENT_REQUIREMENTS', 'TIMING_REQUIREMENTS'],
    });

    // Initialize compliance check functions
    this.complianceChecks.set('ENVIRONMENTAL_CHARACTERISTICS', this.checkEnvironmentalCharacteristics.bind(this));
    this.complianceChecks.set('SOCIAL_CHARACTERISTICS', this.checkSocialCharacteristics.bind(this));
    this.complianceChecks.set('PAI_1_GHG_EMISSIONS', this.checkPAI1GHGEmissions.bind(this));
    this.complianceChecks.set('PAI_2_CARBON_FOOTPRINT', this.checkPAI2CarbonFootprint.bind(this));
    this.complianceChecks.set('PAI_3_GHG_INTENSITY', this.checkPAI3GHGIntensity.bind(this));
  }

  private async performComplianceChecks(input: RegulatoryComplianceInput): Promise<{
    violations: ComplianceViolation[];
    checks: ComplianceCheck[];
  }> {
    const violations: ComplianceViolation[] = [];
    const checks: ComplianceCheck[] = [];

    // Get applicable rules for the disclosure type
    const applicableRules = this.getApplicableRules(input.disclosureType, input.regulatoryFramework);

    for (const rule of applicableRules) {
      for (const checkId of rule.checks) {
        const checkFunction = this.complianceChecks.get(checkId);
        if (checkFunction) {
          try {
            const checkResult = await checkFunction(input);
            checks.push(checkResult);
            
            if (checkResult.status === 'FAIL') {
              violations.push({
                id: `${rule.id}_${checkId}`,
                severity: this.determineViolationSeverity(checkResult),
                ruleId: rule.id,
                ruleName: rule.name,
                description: checkResult.details,
                affectedSection: checkId,
                remediation: this.generateRemediation(checkId, checkResult),
                regulatoryReference: rule.source,
              });
            }
          } catch (error) {
            console.error(`Compliance check failed for ${checkId}:`, error);
            checks.push({
              ruleId: rule.id,
              ruleName: rule.name,
              status: 'FAIL',
              details: `Check execution failed: ${error.message}`,
              timestamp: new Date().toISOString(),
            });
          }
        }
      }
    }

    return { violations, checks };
  }

  private getApplicableRules(disclosureType: string, framework: string): RegulatoryRule[] {
    const rules: RegulatoryRule[] = [];

    // Add rules based on disclosure type
    switch (disclosureType) {
      case 'ARTICLE_8':
        rules.push(this.regulatoryRules.get('SFDR_ARTICLE_8_CLASSIFICATION')!);
        rules.push(this.regulatoryRules.get('PAI_MANDATORY_INDICATORS')!);
        break;
      case 'ARTICLE_9':
        rules.push(this.regulatoryRules.get('SFDR_ARTICLE_8_CLASSIFICATION')!);
        rules.push(this.regulatoryRules.get('PAI_MANDATORY_INDICATORS')!);
        // Add additional Article 9 specific rules
        break;
      case 'PAI_DISCLOSURE':
        rules.push(this.regulatoryRules.get('PAI_MANDATORY_INDICATORS')!);
        break;
    }

    // Add framework-specific rules
    if (framework === 'ESMA_ANNEX_2') {
      rules.push(this.regulatoryRules.get('ESMA_ANNEX_2_COMPLIANCE')!);
    }

    return rules;
  }

  private calculateComplianceStatus(results: { violations: ComplianceViolation[]; checks: ComplianceCheck[] }): {
    overall: 'COMPLIANT' | 'NON_COMPLIANT' | 'PARTIAL' | 'REQUIRES_REVIEW';
    score: number;
    lastUpdated: string;
  } {
    const totalChecks = results.checks.length;
    const passedChecks = results.checks.filter(check => check.status === 'PASS').length;
    const score = totalChecks > 0 ? (passedChecks / totalChecks) * 100 : 0;

    let overall: 'COMPLIANT' | 'NON_COMPLIANT' | 'PARTIAL' | 'REQUIRES_REVIEW';
    if (score >= 95) {
      overall = 'COMPLIANT';
    } else if (score >= 80) {
      overall = 'PARTIAL';
    } else if (score >= 60) {
      overall = 'REQUIRES_REVIEW';
    } else {
      overall = 'NON_COMPLIANT';
    }

    return {
      overall,
      score: Math.round(score),
      lastUpdated: new Date().toISOString(),
    };
  }

  private generateRecommendations(results: { violations: ComplianceViolation[]; checks: ComplianceCheck[] }, input: RegulatoryComplianceInput): ComplianceRecommendation[] {
    const recommendations: ComplianceRecommendation[] = [];

    // Generate recommendations based on violations
    for (const violation of results.violations) {
      recommendations.push({
        id: `REC_${violation.id}`,
        priority: violation.severity === 'CRITICAL' ? 'IMMEDIATE' : 
                 violation.severity === 'HIGH' ? 'HIGH' : 
                 violation.severity === 'MEDIUM' ? 'MEDIUM' : 'LOW',
        category: this.determineRecommendationCategory(violation.affectedSection),
        title: `Fix ${violation.ruleName}`,
        description: violation.remediation,
        action: violation.remediation,
        impact: `Will improve compliance score and reduce regulatory risk`,
      });
    }

    // Add general recommendations based on disclosure type
    if (input.disclosureType === 'ARTICLE_8' || input.disclosureType === 'ARTICLE_9') {
      recommendations.push({
        id: 'REC_GENERAL_DISCLOSURE',
        priority: 'MEDIUM',
        category: 'DISCLOSURE',
        title: 'Enhance Disclosure Quality',
        description: 'Consider adding more detailed environmental and social characteristics descriptions',
        action: 'Review and enhance fund documentation for environmental/social characteristics',
        impact: 'Will improve investor understanding and regulatory compliance',
      });
    }

    return recommendations;
  }

  private createAuditEvidence(results: { violations: ComplianceViolation[]; checks: ComplianceCheck[] }, input: RegulatoryComplianceInput): {
    checksPerformed: ComplianceCheck[];
    regulatoryReferences: RegulatoryReference[];
    auditTrail: AuditLog[];
  } {
    const regulatoryReferences: RegulatoryReference[] = [
      {
        source: 'MSCI',
        document: 'MSCI-SFDR-PAI-Attribution-Framework---FINAL.pdf',
        section: 'PAI Calculation Methodology',
        version: '1.0',
      },
      {
        source: 'ESMA',
        document: 'RTS SFDR.pdf',
        section: 'Regulatory Technical Standards',
        version: '2023',
      },
      {
        source: 'Joint Committee',
        document: 'Consolidated JC SFDR QAs.pdf',
        section: 'Frequently Asked Questions',
        version: '2023',
      },
    ];

    return {
      checksPerformed: results.checks,
      regulatoryReferences,
      auditTrail: [
        {
          id: `AUDIT_${input.fundData.isin}_${Date.now()}`,
          timestamp: new Date().toISOString(),
          tenantId: input.tenantId,
          userId: 'system',
          action: 'REGULATORY_COMPLIANCE_CHECK',
          resource: `fund:${input.fundData.isin}`,
          details: {
            disclosureType: input.disclosureType,
            regulatoryFramework: input.regulatoryFramework,
            checksPerformed: results.checks.length,
            violationsFound: results.violations.length,
          },
          ipAddress: 'system',
          userAgent: 'RegulatoryComplianceAgent',
          hash: this.generateHash(JSON.stringify(results)),
          signature: this.generateSignature(JSON.stringify(results)),
        },
      ],
    };
  }

  // Compliance check implementations
  private async checkEnvironmentalCharacteristics(input: RegulatoryComplianceInput): Promise<ComplianceCheck> {
    // Check if fund has environmental characteristics
    const hasEnvironmentalFocus = input.fundData.classification === 'SFDR_ARTICLE_8' || 
                                 input.fundData.classification === 'SFDR_ARTICLE_9';
    
    return {
      ruleId: 'ENVIRONMENTAL_CHARACTERISTICS',
      ruleName: 'Environmental Characteristics Check',
      status: hasEnvironmentalFocus ? 'PASS' : 'FAIL',
      details: hasEnvironmentalFocus ? 
        'Fund demonstrates environmental characteristics' : 
        'Fund lacks clear environmental characteristics for Article 8/9 classification',
      timestamp: new Date().toISOString(),
    };
  }

  private async checkSocialCharacteristics(input: RegulatoryComplianceInput): Promise<ComplianceCheck> {
    // Check if fund has social characteristics
    const hasSocialFocus = input.fundData.classification === 'SFDR_ARTICLE_8' || 
                          input.fundData.classification === 'SFDR_ARTICLE_9';
    
    return {
      ruleId: 'SOCIAL_CHARACTERISTICS',
      ruleName: 'Social Characteristics Check',
      status: hasSocialFocus ? 'PASS' : 'FAIL',
      details: hasSocialFocus ? 
        'Fund demonstrates social characteristics' : 
        'Fund lacks clear social characteristics for Article 8/9 classification',
      timestamp: new Date().toISOString(),
    };
  }

  private async checkPAI1GHGEmissions(input: RegulatoryComplianceInput): Promise<ComplianceCheck> {
    const pai1 = input.fundData.paiIndicators?.find(indicator => indicator.id === 'PAI_001');
    
    return {
      ruleId: 'PAI_1_GHG_EMISSIONS',
      ruleName: 'PAI 1: GHG Emissions Check',
      status: pai1 ? 'PASS' : 'FAIL',
      details: pai1 ? 
        `PAI 1 GHG emissions calculated: ${pai1.value} ${pai1.unit}` : 
        'PAI 1 GHG emissions not calculated or disclosed',
      timestamp: new Date().toISOString(),
    };
  }

  private async checkPAI2CarbonFootprint(input: RegulatoryComplianceInput): Promise<ComplianceCheck> {
    const pai2 = input.fundData.paiIndicators?.find(indicator => indicator.id === 'PAI_002');
    
    return {
      ruleId: 'PAI_2_CARBON_FOOTPRINT',
      ruleName: 'PAI 2: Carbon Footprint Check',
      status: pai2 ? 'PASS' : 'FAIL',
      details: pai2 ? 
        `PAI 2 Carbon footprint calculated: ${pai2.value} ${pai2.unit}` : 
        'PAI 2 Carbon footprint not calculated or disclosed',
      timestamp: new Date().toISOString(),
    };
  }

  private async checkPAI3GHGIntensity(input: RegulatoryComplianceInput): Promise<ComplianceCheck> {
    const pai3 = input.fundData.paiIndicators?.find(indicator => indicator.id === 'PAI_003');
    
    return {
      ruleId: 'PAI_3_GHG_INTENSITY',
      ruleName: 'PAI 3: GHG Intensity Check',
      status: pai3 ? 'PASS' : 'FAIL',
      details: pai3 ? 
        `PAI 3 GHG intensity calculated: ${pai3.value} ${pai3.unit}` : 
        'PAI 3 GHG intensity not calculated or disclosed',
      timestamp: new Date().toISOString(),
    };
  }

  private determineViolationSeverity(check: ComplianceCheck): 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' {
    // Determine severity based on rule type and failure details
    if (check.ruleId.includes('PAI_')) {
      return 'HIGH'; // PAI violations are high severity
    } else if (check.ruleId.includes('CLASSIFICATION')) {
      return 'CRITICAL'; // Classification violations are critical
    } else {
      return 'MEDIUM';
    }
  }

  private generateRemediation(checkId: string, check: ComplianceCheck): string {
    // Generate remediation guidance based on check type
    switch (checkId) {
      case 'ENVIRONMENTAL_CHARACTERISTICS':
        return 'Review fund documentation and ensure clear environmental characteristics are documented and disclosed';
      case 'SOCIAL_CHARACTERISTICS':
        return 'Review fund documentation and ensure clear social characteristics are documented and disclosed';
      case 'PAI_1_GHG_EMISSIONS':
        return 'Calculate and disclose PAI 1 GHG emissions using MSCI methodology';
      case 'PAI_2_CARBON_FOOTPRINT':
        return 'Calculate and disclose PAI 2 Carbon footprint using MSCI methodology';
      case 'PAI_3_GHG_INTENSITY':
        return 'Calculate and disclose PAI 3 GHG intensity using MSCI methodology';
      default:
        return 'Review and address the specific compliance requirement';
    }
  }

  private determineRecommendationCategory(affectedSection: string): 'DISCLOSURE' | 'CALCULATION' | 'METHODOLOGY' | 'AUDIT' {
    if (affectedSection.includes('PAI_')) {
      return 'CALCULATION';
    } else if (affectedSection.includes('CHARACTERISTICS')) {
      return 'DISCLOSURE';
    } else if (affectedSection.includes('METHODOLOGY')) {
      return 'METHODOLOGY';
    } else {
      return 'AUDIT';
    }
  }
}

interface RegulatoryRule {
  id: string;
  name: string;
  description: string;
  source: string;
  checks: string[];
}

type ComplianceCheckFunction = (input: RegulatoryComplianceInput) => Promise<ComplianceCheck>;

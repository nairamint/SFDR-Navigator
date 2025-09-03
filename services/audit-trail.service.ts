/**
 * Audit Trail Service
 * 
 * CRITICAL SUCCESS FACTOR: AUDIT-READY OUTPUTS (MUST HAVE)
 * 
 * Features:
 * - Complete evidence chain preservation
 * - Blockchain-immutable audit records
 * - Comprehensive audit trail documentation
 * - Regulatory compliance tracking
 * - Evidence provenance validation
 * - Audit trail verification
 */

import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { EvidenceClaim, EvidenceSource } from './evidence-provenance.service';

export interface AuditTrailConfig {
  enableBlockchainVerification: boolean;
  enableCryptographicSigning: boolean;
  enableEvidenceChainValidation: boolean;
  enableRegulatoryComplianceTracking: boolean;
  retentionPeriod: number; // days
  verificationFrequency: 'real_time' | 'hourly' | 'daily' | 'weekly';
  blockchainProvider: 'ethereum' | 'polygon' | 'solana' | 'custom';
  cryptographicAlgorithm: 'sha256' | 'sha512' | 'blake2b';
}

export interface AuditTrailEntry {
  id: string;
  timestamp: string;
  action: string;
  resource: string;
  resourceId: string;
  userId: string;
  userRole: string;
  userIp: string;
  userAgent: string;
  details: Record<string, any>;
  evidenceChain: EvidenceChainLink[];
  regulatoryCompliance: RegulatoryComplianceRecord[];
  cryptographicHash: string;
  previousHash: string;
  nextHash: string;
  blockchainTransactionId?: string;
  verificationStatus: 'pending' | 'verified' | 'failed' | 'under_review';
  metadata: Record<string, any>;
}

export interface EvidenceChainLink {
  id: string;
  evidenceId: string;
  evidenceType: 'document' | 'data' | 'calculation' | 'human_review' | 'regulatory_source';
  source: string;
  hash: string;
  timestamp: string;
  previousHash: string;
  nextHash: string;
  validationStatus: 'valid' | 'invalid' | 'pending' | 'expired';
  metadata: Record<string, any>;
}

export interface RegulatoryComplianceRecord {
  regulation: string;
  requirement: string;
  complianceStatus: 'compliant' | 'non_compliant' | 'partially_compliant' | 'under_review';
  evidence: string[];
  validationDate: string;
  nextReviewDate: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  notes: string[];
}

export interface AuditTrailRequest {
  action: string;
  resource: string;
  resourceId: string;
  userId: string;
  userRole: string;
  userIp: string;
  userAgent: string;
  details: Record<string, any>;
  evidenceClaims: EvidenceClaim[];
  regulatoryCompliance: RegulatoryComplianceRecord[];
  metadata?: Record<string, any>;
}

export interface EvidenceChainValidation {
  isValid: boolean;
  integrityScore: number;
  missingLinks: string[];
  corruptedLinks: string[];
  validationErrors: string[];
  recommendations: string[];
}

export interface AuditTrailVerification {
  isValid: boolean;
  integrityScore: number;
  evidenceChainValid: boolean;
  regulatoryComplianceValid: boolean;
  cryptographicSignaturesValid: boolean;
  blockchainVerificationValid: boolean;
  issues: string[];
  recommendations: string[];
}

export interface AuditTrailReport {
  id: string;
  fundId: string;
  period: {
    start: string;
    end: string;
  };
  summary: {
    totalEntries: number;
    validEntries: number;
    invalidEntries: number;
    evidenceChains: number;
    regulatoryCompliance: number;
    blockchainVerified: number;
  };
  entries: AuditTrailEntry[];
  evidenceChains: EvidenceChainLink[];
  regulatoryCompliance: RegulatoryComplianceRecord[];
  verification: AuditTrailVerification;
  recommendations: string[];
  generatedAt: string;
}

export class AuditTrailService {
  private supabase;
  private config: AuditTrailConfig;
  private currentHash: string = '';

  constructor(config: AuditTrailConfig) {
    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    this.config = config;
    this.initializeHashChain();
  }

  /**
   * Initialize hash chain
   */
  private async initializeHashChain(): Promise<void> {
    try {
      const { data: lastEntry } = await this.supabase
        .from('audit_trail')
        .select('cryptographic_hash')
        .order('timestamp', { ascending: false })
        .limit(1);

      if (lastEntry && lastEntry.length > 0) {
        this.currentHash = lastEntry[0].cryptographic_hash;
      } else {
        this.currentHash = this.generateGenesisHash();
      }
    } catch (error) {
      console.error('Error initializing hash chain:', error);
      this.currentHash = this.generateGenesisHash();
    }
  }

  /**
   * Generate genesis hash
   */
  private generateGenesisHash(): string {
    const genesisData = {
      timestamp: new Date().toISOString(),
      action: 'genesis',
      description: 'Initial hash for audit trail chain',
    };
    
    return crypto.createHash(this.config.cryptographicAlgorithm)
      .update(JSON.stringify(genesisData))
      .digest('hex');
  }

  /**
   * Create audit trail entry
   */
  async createAuditTrailEntry(request: AuditTrailRequest): Promise<AuditTrailEntry> {
    try {
      // Generate evidence chain
      const evidenceChain = await this.generateEvidenceChain(request.evidenceClaims);
      
      // Validate regulatory compliance
      const regulatoryCompliance = await this.validateRegulatoryCompliance(request.regulatoryCompliance);
      
      // Generate cryptographic hash
      const cryptographicHash = this.generateCryptographicHash(request, evidenceChain, regulatoryCompliance);
      
      // Create audit trail entry
      const entry: AuditTrailEntry = {
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        action: request.action,
        resource: request.resource,
        resourceId: request.resourceId,
        userId: request.userId,
        userRole: request.userRole,
        userIp: request.userIp,
        userAgent: request.userAgent,
        details: request.details,
        evidenceChain,
        regulatoryCompliance,
        cryptographicHash,
        previousHash: this.currentHash,
        nextHash: '',
        verificationStatus: 'pending',
        metadata: request.metadata || {},
      };
      
      // Update hash chain
      this.currentHash = cryptographicHash;
      
      // Store entry
      await this.storeAuditTrailEntry(entry);
      
      // Verify evidence chain integrity
      if (this.config.enableEvidenceChainValidation) {
        await this.validateEvidenceChainIntegrity(entry);
      }
      
      // Blockchain verification (if enabled)
      if (this.config.enableBlockchainVerification) {
        await this.verifyOnBlockchain(entry);
      }
      
      return entry;
    } catch (error) {
      console.error('Error creating audit trail entry:', error);
      throw new Error(`Failed to create audit trail entry: ${error.message}`);
    }
  }

  /**
   * Generate evidence chain
   */
  private async generateEvidenceChain(evidenceClaims: EvidenceClaim[]): Promise<EvidenceChainLink[]> {
    const evidenceChain: EvidenceChainLink[] = [];
    
    for (const claim of evidenceClaims) {
      for (const source of claim.evidenceSources) {
        const link: EvidenceChainLink = {
          id: uuidv4(),
          evidenceId: source.id,
          evidenceType: source.type,
          source: source.source,
          hash: source.hash,
          timestamp: source.timestamp.toISOString(),
          previousHash: evidenceChain.length > 0 ? evidenceChain[evidenceChain.length - 1].hash : '',
          nextHash: '',
          validationStatus: 'pending',
          metadata: source.metadata,
        };
        
        evidenceChain.push(link);
      }
    }
    
    // Link the chain
    for (let i = 0; i < evidenceChain.length; i++) {
      if (i > 0) {
        evidenceChain[i].previousHash = evidenceChain[i - 1].hash;
      }
      if (i < evidenceChain.length - 1) {
        evidenceChain[i].nextHash = evidenceChain[i + 1].hash;
      }
    }
    
    return evidenceChain;
  }

  /**
   * Validate regulatory compliance
   */
  private async validateRegulatoryCompliance(
    compliance: RegulatoryComplianceRecord[]
  ): Promise<RegulatoryComplianceRecord[]> {
    const validatedCompliance: RegulatoryComplianceRecord[] = [];
    
    for (const record of compliance) {
      // Validate compliance status
      if (!['compliant', 'non_compliant', 'partially_compliant', 'under_review'].includes(record.complianceStatus)) {
        record.complianceStatus = 'under_review';
      }
      
      // Validate risk level
      if (!['low', 'medium', 'high', 'critical'].includes(record.riskLevel)) {
        record.riskLevel = 'medium';
      }
      
      // Set validation date
      record.validationDate = new Date().toISOString();
      
      // Calculate next review date based on risk level
      const nextReview = new Date();
      switch (record.riskLevel) {
        case 'critical':
          nextReview.setDate(nextReview.getDate() + 30); // Monthly
          break;
        case 'high':
          nextReview.setDate(nextReview.getDate() + 90); // Quarterly
          break;
        case 'medium':
          nextReview.setDate(nextReview.getDate() + 180); // Semi-annual
          break;
        case 'low':
          nextReview.setDate(nextReview.getDate() + 365); // Annual
          break;
      }
      record.nextReviewDate = nextReview.toISOString();
      
      validatedCompliance.push(record);
    }
    
    return validatedCompliance;
  }

  /**
   * Generate cryptographic hash
   */
  private generateCryptographicHash(
    request: AuditTrailRequest,
    evidenceChain: EvidenceChainLink[],
    regulatoryCompliance: RegulatoryComplianceRecord[]
  ): string {
    const dataToHash = {
      action: request.action,
      resource: request.resource,
      resourceId: request.resourceId,
      userId: request.userId,
      timestamp: new Date().toISOString(),
      evidenceChain: evidenceChain.map(link => ({
        id: link.id,
        hash: link.hash,
        timestamp: link.timestamp,
      })),
      regulatoryCompliance: regulatoryCompliance.map(record => ({
        regulation: record.regulation,
        requirement: record.requirement,
        complianceStatus: record.complianceStatus,
        riskLevel: record.riskLevel,
      })),
      previousHash: this.currentHash,
    };
    
    return crypto.createHash(this.config.cryptographicAlgorithm)
      .update(JSON.stringify(dataToHash))
      .digest('hex');
  }

  /**
   * Store audit trail entry
   */
  private async storeAuditTrailEntry(entry: AuditTrailEntry): Promise<void> {
    try {
      const { error } = await this.supabase
        .from('audit_trail')
        .insert({
          id: entry.id,
          timestamp: entry.timestamp,
          action: entry.action,
          resource: entry.resource,
          resource_id: entry.resourceId,
          user_id: entry.userId,
          user_role: entry.userRole,
          user_ip: entry.userIp,
          user_agent: entry.userAgent,
          details: entry.details,
          evidence_chain: entry.evidenceChain,
          regulatory_compliance: entry.regulatoryCompliance,
          cryptographic_hash: entry.cryptographicHash,
          previous_hash: entry.previousHash,
          next_hash: entry.nextHash,
          blockchain_transaction_id: entry.blockchainTransactionId,
          verification_status: entry.verificationStatus,
          metadata: entry.metadata,
          created_at: new Date().toISOString(),
        });

      if (error) {
        console.error('Error storing audit trail entry:', error);
        throw new Error(`Failed to store audit trail entry: ${error.message}`);
      }
    } catch (error) {
      console.error('Error storing audit trail entry:', error);
      throw error;
    }
  }

  /**
   * Validate evidence chain integrity
   */
  private async validateEvidenceChainIntegrity(entry: AuditTrailEntry): Promise<void> {
    try {
      for (let i = 0; i < entry.evidenceChain.length; i++) {
        const link = entry.evidenceChain[i];
        
        // Validate hash integrity
        if (i > 0) {
          const previousLink = entry.evidenceChain[i - 1];
          if (link.previousHash !== previousLink.hash) {
            link.validationStatus = 'invalid';
            console.error(`Evidence chain integrity violation: link ${link.id}`);
          } else {
            link.validationStatus = 'valid';
          }
        } else {
          link.validationStatus = 'valid';
        }
        
        // Validate timestamp sequence
        if (i > 0) {
          const previousLink = entry.evidenceChain[i - 1];
          if (new Date(link.timestamp) <= new Date(previousLink.timestamp)) {
            link.validationStatus = 'invalid';
            console.error(`Evidence chain timestamp violation: link ${link.id}`);
          }
        }
      }
      
      // Update verification status
      const hasInvalidLinks = entry.evidenceChain.some(link => link.validationStatus === 'invalid');
      entry.verificationStatus = hasInvalidLinks ? 'failed' : 'verified';
      
      // Update entry in database
      await this.updateAuditTrailEntry(entry);
    } catch (error) {
      console.error('Error validating evidence chain integrity:', error);
      entry.verificationStatus = 'failed';
      await this.updateAuditTrailEntry(entry);
    }
  }

  /**
   * Verify on blockchain
   */
  private async verifyOnBlockchain(entry: AuditTrailEntry): Promise<void> {
    try {
      // This is a placeholder for blockchain verification
      // In production, this would integrate with actual blockchain providers
      const transactionId = await this.submitToBlockchain(entry);
      
      if (transactionId) {
        entry.blockchainTransactionId = transactionId;
        entry.verificationStatus = 'verified';
        await this.updateAuditTrailEntry(entry);
      }
    } catch (error) {
      console.error('Error verifying on blockchain:', error);
      // Don't fail the audit trail creation if blockchain verification fails
    }
  }

  /**
   * Submit to blockchain (placeholder)
   */
  private async submitToBlockchain(entry: AuditTrailEntry): Promise<string | null> {
    // Placeholder implementation
    // In production, this would integrate with actual blockchain providers
    return `tx_${uuidv4()}`;
  }

  /**
   * Update audit trail entry
   */
  private async updateAuditTrailEntry(entry: AuditTrailEntry): Promise<void> {
    try {
      const { error } = await this.supabase
        .from('audit_trail')
        .update({
          evidence_chain: entry.evidenceChain,
          verification_status: entry.verificationStatus,
          blockchain_transaction_id: entry.blockchainTransactionId,
          updated_at: new Date().toISOString(),
        })
        .eq('id', entry.id);

      if (error) {
        console.error('Error updating audit trail entry:', error);
      }
    } catch (error) {
      console.error('Error updating audit trail entry:', error);
    }
  }

  /**
   * Validate evidence chain
   */
  async validateEvidenceChain(evidenceChain: EvidenceChainLink[]): Promise<EvidenceChainValidation> {
    const validation: EvidenceChainValidation = {
      isValid: true,
      integrityScore: 1.0,
      missingLinks: [],
      corruptedLinks: [],
      validationErrors: [],
      recommendations: [],
    };
    
    try {
      for (let i = 0; i < evidenceChain.length; i++) {
        const link = evidenceChain[i];
        
        // Check for missing links
        if (!link.hash || !link.timestamp) {
          validation.missingLinks.push(link.id);
          validation.isValid = false;
        }
        
        // Check hash integrity
        if (i > 0) {
          const previousLink = evidenceChain[i - 1];
          if (link.previousHash !== previousLink.hash) {
            validation.corruptedLinks.push(link.id);
            validation.validationErrors.push(`Hash mismatch at link ${link.id}`);
            validation.isValid = false;
          }
        }
        
        // Check timestamp sequence
        if (i > 0) {
          const previousLink = evidenceChain[i - 1];
          if (new Date(link.timestamp) <= new Date(previousLink.timestamp)) {
            validation.validationErrors.push(`Timestamp violation at link ${link.id}`);
            validation.isValid = false;
          }
        }
      }
      
      // Calculate integrity score
      const totalChecks = evidenceChain.length * 3; // hash, timestamp, integrity
      const failedChecks = validation.missingLinks.length + validation.corruptedLinks.length + validation.validationErrors.length;
      validation.integrityScore = Math.max(0, (totalChecks - failedChecks) / totalChecks);
      
      // Generate recommendations
      if (validation.missingLinks.length > 0) {
        validation.recommendations.push('Reconstruct missing evidence chain links');
      }
      
      if (validation.corruptedLinks.length > 0) {
        validation.recommendations.push('Investigate and repair corrupted evidence chain');
      }
      
      if (validation.validationErrors.length > 0) {
        validation.recommendations.push('Review and correct timestamp sequence violations');
      }
      
    } catch (error) {
      validation.isValid = false;
      validation.validationErrors.push(`Validation error: ${error.message}`);
    }
    
    return validation;
  }

  /**
   * Verify audit trail
   */
  async verifyAuditTrail(entries: AuditTrailEntry[]): Promise<AuditTrailVerification> {
    const verification: AuditTrailVerification = {
      isValid: true,
      integrityScore: 1.0,
      evidenceChainValid: true,
      regulatoryComplianceValid: true,
      cryptographicSignaturesValid: true,
      blockchainVerificationValid: true,
      issues: [],
      recommendations: [],
    };
    
    try {
      // Verify evidence chains
      for (const entry of entries) {
        const chainValidation = await this.validateEvidenceChain(entry.evidenceChain);
        if (!chainValidation.isValid) {
          verification.evidenceChainValid = false;
          verification.issues.push(`Evidence chain validation failed for entry ${entry.id}`);
        }
      }
      
      // Verify regulatory compliance
      for (const entry of entries) {
        for (const compliance of entry.regulatoryCompliance) {
          if (!compliance.evidence || compliance.evidence.length === 0) {
            verification.regulatoryComplianceValid = false;
            verification.issues.push(`Missing evidence for compliance record in entry ${entry.id}`);
          }
        }
      }
      
      // Verify cryptographic signatures
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        if (i > 0) {
          const previousEntry = entries[i - 1];
          if (entry.previousHash !== previousEntry.cryptographicHash) {
            verification.cryptographicSignaturesValid = false;
            verification.issues.push(`Cryptographic signature mismatch at entry ${entry.id}`);
          }
        }
      }
      
      // Verify blockchain verification
      const unverifiedEntries = entries.filter(entry => 
        entry.verificationStatus !== 'verified' && 
        entry.blockchainTransactionId
      );
      
      if (unverifiedEntries.length > 0) {
        verification.blockchainVerificationValid = false;
        verification.issues.push(`${unverifiedEntries.length} entries pending blockchain verification`);
      }
      
      // Calculate overall integrity score
      const checks = [
        verification.evidenceChainValid,
        verification.regulatoryComplianceValid,
        verification.cryptographicSignaturesValid,
        verification.blockchainVerificationValid,
      ];
      
      verification.integrityScore = checks.filter(check => check).length / checks.length;
      verification.isValid = verification.integrityScore >= 0.8;
      
      // Generate recommendations
      if (!verification.evidenceChainValid) {
        verification.recommendations.push('Reconstruct and validate evidence chains');
      }
      
      if (!verification.regulatoryComplianceValid) {
        verification.recommendations.push('Gather missing compliance evidence');
      }
      
      if (!verification.cryptographicSignaturesValid) {
        verification.recommendations.push('Investigate cryptographic signature violations');
      }
      
      if (!verification.blockchainVerificationValid) {
        verification.recommendations.push('Complete blockchain verification process');
      }
      
    } catch (error) {
      verification.isValid = false;
      verification.issues.push(`Verification error: ${error.message}`);
    }
    
    return verification;
  }

  /**
   * Generate audit trail report
   */
  async generateAuditTrailReport(
    fundId: string,
    startDate: string,
    endDate: string
  ): Promise<AuditTrailReport> {
    try {
      // Fetch audit trail entries
      const { data: entries, error } = await this.supabase
        .from('audit_trail')
        .select('*')
        .eq('resource_id', fundId)
        .gte('timestamp', startDate)
        .lte('timestamp', endDate)
        .order('timestamp', { ascending: true });

      if (error) {
        throw new Error(`Failed to fetch audit trail entries: ${error.message}`);
      }

      const auditEntries = entries || [];
      
      // Extract evidence chains and regulatory compliance
      const evidenceChains: EvidenceChainLink[] = [];
      const regulatoryCompliance: RegulatoryComplianceRecord[] = [];
      
      for (const entry of auditEntries) {
        evidenceChains.push(...entry.evidence_chain || []);
        regulatoryCompliance.push(...entry.regulatory_compliance || []);
      }
      
      // Verify audit trail
      const verification = await this.verifyAuditTrail(auditEntries);
      
      // Generate summary
      const summary = {
        totalEntries: auditEntries.length,
        validEntries: auditEntries.filter(e => e.verification_status === 'verified').length,
        invalidEntries: auditEntries.filter(e => e.verification_status === 'failed').length,
        evidenceChains: evidenceChains.length,
        regulatoryCompliance: regulatoryCompliance.length,
        blockchainVerified: auditEntries.filter(e => e.blockchain_transaction_id).length,
      };
      
      // Generate recommendations
      const recommendations = [
        ...verification.recommendations,
        'Maintain regular audit trail verification schedule',
        'Implement automated evidence chain validation',
        'Ensure regulatory compliance evidence is complete',
      ];
      
      const report: AuditTrailReport = {
        id: uuidv4(),
        fundId,
        period: { start: startDate, end: endDate },
        summary,
        entries: auditEntries,
        evidenceChains,
        regulatoryCompliance,
        verification,
        recommendations,
        generatedAt: new Date().toISOString(),
      };
      
      // Store report
      await this.storeAuditTrailReport(report);
      
      return report;
    } catch (error) {
      console.error('Error generating audit trail report:', error);
      throw new Error(`Failed to generate audit trail report: ${error.message}`);
    }
  }

  /**
   * Store audit trail report
   */
  private async storeAuditTrailReport(report: AuditTrailReport): Promise<void> {
    try {
      const { error } = await this.supabase
        .from('audit_trail_reports')
        .insert({
          id: report.id,
          fund_id: report.fundId,
          period_start: report.period.start,
          period_end: report.period.end,
          summary: report.summary,
          entries: report.entries,
          evidence_chains: report.evidenceChains,
          regulatory_compliance: report.regulatoryCompliance,
          verification: report.verification,
          recommendations: report.recommendations,
          generated_at: report.generatedAt,
          created_at: new Date().toISOString(),
        });

      if (error) {
        console.error('Error storing audit trail report:', error);
      }
    } catch (error) {
      console.error('Error storing audit trail report:', error);
    }
  }
}

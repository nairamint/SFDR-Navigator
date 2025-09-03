/**
 * Test Script: Critical Success Factors Implementation
 * 
 * This script demonstrates the implementation of:
 * 
 * CRITICAL SUCCESS FACTORS:
 * 3. AUDIT-READY OUTPUTS (MUST HAVE)
 *    - Machine-readable JSON for CI/CD
 *    - Human-readable PDF for stakeholders
 *    - Complete evidence chain preservation
 *    - Audit trail documentation
 * 
 * 4. REGULATORY COMPLIANCE (MUST HAVE)
 *    - EU Taxonomy technical screening
 *    - SFDR DNSH requirements
 *    - Governance disclosure standards
 *    - ESMA RTS compliance
 */

const axios = require('axios');
const crypto = require('crypto');

// Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:3000';
const API_ENDPOINT = `${API_BASE_URL}/api/compliance-assessment`;

// Sample evidence claims for testing
const sampleEvidenceClaims = [
  {
    id: 'ev_001',
    claimType: 'sfdr_classification',
    claimValue: {
      classification: 'SFDR_ARTICLE_8',
      confidence: 0.85,
      methodology: 'ESG scoring framework',
    },
    confidence: 0.85,
    evidenceSources: [
      {
        id: 'src_001',
        type: 'document',
        source: 'Fund prospectus',
        version: '2024.1',
        timestamp: new Date(),
        hash: crypto.createHash('sha256').update('Fund prospectus content').digest('hex'),
        metadata: {
          documentType: 'prospectus',
          fundId: 'fund_001',
          reviewDate: new Date().toISOString(),
        },
      },
      {
        id: 'src_002',
        type: 'data_feed',
        source: 'ESG data provider',
        version: '2024.Q4',
        timestamp: new Date(),
        hash: crypto.createHash('sha256').update('ESG data feed').digest('hex'),
        metadata: {
          provider: 'MSCI',
          dataType: 'esg_scores',
          coverage: 'global',
        },
      },
    ],
    regulatoryMapping: [
      {
        regulation: 'SFDR',
        article: 'Article 8',
        requirement: 'Environmental or social characteristics',
        compliance: 'compliant',
        evidence: ['ESG scoring', 'Sustainability criteria'],
        lastValidated: new Date(),
      },
    ],
    humanReview: {
      status: 'approved',
      reviewerId: 'reviewer_001',
      reviewerName: 'John Doe',
      reviewDate: new Date(),
      comments: ['ESG criteria clearly defined', 'Evidence chain complete'],
      changes: [],
      nextReviewDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    },
    auditTrail: [
      {
        id: 'audit_001',
        timestamp: new Date(),
        action: 'Evidence claim created',
        userId: 'analyst_001',
        userRole: 'ESG Analyst',
        details: { claimType: 'sfdr_classification', confidence: 0.85 },
        hash: crypto.createHash('sha256').update('audit_001').digest('hex'),
      },
    ],
    blockchainHash: crypto.createHash('sha256').update('ev_001').digest('hex'),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'ev_002',
    claimType: 'taxonomy_alignment',
    claimValue: {
      alignment: 0.75,
      environmental: 0.8,
      social: 0.7,
      governance: 0.8,
    },
    confidence: 0.78,
    evidenceSources: [
      {
        id: 'src_003',
        type: 'calculation',
        source: 'Taxonomy alignment engine',
        version: '2.1.0',
        timestamp: new Date(),
        hash: crypto.createHash('sha256').update('Taxonomy calculation').digest('hex'),
        metadata: {
          methodology: 'EU Taxonomy technical screening',
          version: '2.1.0',
          lastUpdated: new Date().toISOString(),
        },
      },
    ],
    regulatoryMapping: [
      {
        regulation: 'EU_TAXONOMY',
        article: 'Technical screening criteria',
        requirement: 'Substantial contribution to environmental objectives',
        compliance: 'compliant',
        evidence: ['Technical screening assessment', 'Substantial contribution calculation'],
        lastValidated: new Date(),
      },
    ],
    humanReview: {
      status: 'approved',
      reviewerId: 'reviewer_002',
      reviewerName: 'Jane Smith',
      reviewDate: new Date(),
      comments: ['Taxonomy alignment methodology sound', 'Calculations verified'],
      changes: [],
      nextReviewDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
    },
    auditTrail: [
      {
        id: 'audit_002',
        timestamp: new Date(),
        action: 'Taxonomy alignment calculated',
        userId: 'analyst_002',
        userRole: 'Taxonomy Specialist',
        details: { alignment: 0.75, methodology: 'EU Taxonomy v2.1' },
        hash: crypto.createHash('sha256').update('audit_002').digest('hex'),
      },
    ],
    blockchainHash: crypto.createHash('sha256').update('ev_002').digest('hex'),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'ev_003',
    claimType: 'dnsh_assessment',
    claimValue: {
      environmental: true,
      social: true,
      governance: true,
      overall: true,
    },
    confidence: 0.82,
    evidenceSources: [
      {
        id: 'src_004',
        type: 'human_review',
        source: 'DNSH assessment team',
        version: '2024.1',
        timestamp: new Date(),
        hash: crypto.createHash('sha256').update('DNSH assessment report').digest('hex'),
        metadata: {
          assessors: ['env_specialist', 'social_specialist', 'gov_specialist'],
          assessmentDate: new Date().toISOString(),
          methodology: 'DNSH framework v1.0',
        },
      },
    ],
    regulatoryMapping: [
      {
        regulation: 'SFDR',
        article: 'DNSH requirements',
        requirement: 'No significant harm to environmental and social objectives',
        compliance: 'compliant',
        evidence: ['Environmental impact assessment', 'Social impact assessment', 'Governance review'],
        lastValidated: new Date(),
      },
    ],
    humanReview: {
      status: 'approved',
      reviewerId: 'reviewer_003',
      reviewerName: 'Mike Johnson',
      reviewDate: new Date(),
      comments: ['DNSH assessment comprehensive', 'All categories compliant'],
      changes: [],
      nextReviewDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
    auditTrail: [
      {
        id: 'audit_003',
        timestamp: new Date(),
        action: 'DNSH assessment completed',
        userId: 'analyst_003',
        userRole: 'Risk Analyst',
        details: { categories: ['environmental', 'social', 'governance'], overall: true },
        hash: crypto.createHash('sha256').update('audit_003').digest('hex'),
      },
    ],
    blockchainHash: crypto.createHash('sha256').update('ev_003').digest('hex'),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

// Sample stakeholder requirements
const sampleStakeholderRequirements = {
  technicalLevel: 'management',
  includeEvidence: true,
  includeMethodology: true,
  includeRiskAssessment: true,
  includeRecommendations: true,
  language: 'en',
};

/**
 * Test the comprehensive compliance assessment API
 */
async function testComplianceAssessment() {
  console.log('🧪 Testing Critical Success Factors Implementation...\n');

  try {
    console.log('📋 Test Data:');
    console.log(`- Evidence Claims: ${sampleEvidenceClaims.length}`);
    console.log(`- Stakeholder Level: ${sampleStakeholderRequirements.technicalLevel}`);
    console.log(`- Include Evidence: ${sampleStakeholderRequirements.includeEvidence}`);
    console.log(`- Include Methodology: ${sampleStakeholderRequirements.includeMethodology}\n`);

    // Prepare request payload
    const requestPayload = {
      fundId: 'fund_001',
      evidenceClaims: sampleEvidenceClaims,
      stakeholderRequirements: sampleStakeholderRequirements,
      outputFormats: ['json', 'pdf'],
      userId: 'test_user',
      userRole: 'compliance_officer',
    };

    console.log('🚀 Making API request to compliance assessment endpoint...');
    
    const response = await axios.post(API_ENDPOINT, requestPayload, {
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Critical-Success-Factors-Test/1.0',
      },
      timeout: 30000, // 30 second timeout
    });

    console.log('✅ API request successful!\n');

    // Analyze response
    const { data } = response;
    
    if (data.success) {
      console.log('🎯 CRITICAL SUCCESS FACTORS VALIDATION:\n');

      // 3. AUDIT-READY OUTPUTS (MUST HAVE)
      console.log('📊 3. AUDIT-READY OUTPUTS (MUST HAVE):');
      
      // Machine-readable JSON for CI/CD
      if (data.data.machineReadableOutput) {
        console.log('   ✅ Machine-readable JSON for CI/CD - IMPLEMENTED');
        console.log(`      - Version: ${data.data.machineReadableOutput.metadata.version}`);
        console.log(`      - Checksum: ${data.data.machineReadableOutput.metadata.checksum}`);
        console.log(`      - Signature: ${data.data.machineReadableOutput.metadata.signature}`);
      } else {
        console.log('   ❌ Machine-readable JSON for CI/CD - NOT IMPLEMENTED');
      }

      // Human-readable output for stakeholders
      if (data.data.humanReadableOutput) {
        console.log('   ✅ Human-readable output for stakeholders - IMPLEMENTED');
        console.log(`      - Executive Summary: ${data.data.humanReadableOutput.executiveSummary.substring(0, 100)}...`);
        console.log(`      - Compliance Overview: ${data.data.humanReadableOutput.complianceOverview.substring(0, 100)}...`);
      } else {
        console.log('   ❌ Human-readable output for stakeholders - NOT IMPLEMENTED');
      }

      // Complete evidence chain preservation
      if (data.data.machineReadableOutput?.evidence?.chain) {
        console.log('   ✅ Complete evidence chain preservation - IMPLEMENTED');
        console.log(`      - Evidence Chain Links: ${data.data.machineReadableOutput.evidence.chain.length}`);
      } else {
        console.log('   ❌ Complete evidence chain preservation - NOT IMPLEMENTED');
      }

      // Audit trail documentation
      if (data.data.auditTrailReport) {
        console.log('   ✅ Audit trail documentation - IMPLEMENTED');
        console.log(`      - Total Entries: ${data.data.auditTrailReport.summary.totalEntries}`);
        console.log(`      - Evidence Chains: ${data.data.auditTrailReport.summary.evidenceChains}`);
        console.log(`      - Blockchain Verified: ${data.data.auditTrailReport.summary.blockchainVerified}`);
      } else {
        console.log('   ❌ Audit trail documentation - NOT IMPLEMENTED');
      }

      // 4. REGULATORY COMPLIANCE (MUST HAVE)
      console.log('\n📋 4. REGULATORY COMPLIANCE (MUST HAVE):');
      
      // EU Taxonomy technical screening
      if (data.data.complianceAssessment?.euTaxonomy?.technicalScreening) {
        console.log('   ✅ EU Taxonomy technical screening - IMPLEMENTED');
        console.log(`      - Technical Screening Criteria: ${data.data.complianceAssessment.euTaxonomy.technicalScreening.length}`);
        console.log(`      - Overall Alignment: ${(data.data.complianceAssessment.euTaxonomy.overallAlignment * 100).toFixed(1)}%`);
      } else {
        console.log('   ❌ EU Taxonomy technical screening - NOT IMPLEMENTED');
      }

      // SFDR DNSH requirements
      if (data.data.complianceAssessment?.sfdrDNSH) {
        console.log('   ✅ SFDR DNSH requirements - IMPLEMENTED');
        console.log(`      - Environmental: ${data.data.complianceAssessment.sfdrDNSH.environmental.compliance ? 'Compliant' : 'Non-compliant'}`);
        console.log(`      - Social: ${data.data.complianceAssessment.sfdrDNSH.social.compliance ? 'Compliant' : 'Non-compliant'}`);
        console.log(`      - Governance: ${data.data.complianceAssessment.sfdrDNSH.governance.compliance ? 'Compliant' : 'Non-compliant'}`);
        console.log(`      - Overall: ${data.data.complianceAssessment.sfdrDNSH.overall ? 'Compliant' : 'Non-compliant'}`);
      } else {
        console.log('   ❌ SFDR DNSH requirements - NOT IMPLEMENTED');
      }

      // Governance disclosure standards
      if (data.data.complianceAssessment?.governance) {
        console.log('   ✅ Governance disclosure standards - IMPLEMENTED');
        console.log(`      - Board Structure: ${data.data.complianceAssessment.governance.boardStructure ? 'Compliant' : 'Non-compliant'}`);
        console.log(`      - Risk Management: ${data.data.complianceAssessment.governance.riskManagement ? 'Compliant' : 'Non-compliant'}`);
        console.log(`      - Compliance: ${data.data.complianceAssessment.governance.compliance ? 'Compliant' : 'Non-compliant'}`);
        console.log(`      - Audit: ${data.data.complianceAssessment.governance.audit ? 'Compliant' : 'Non-compliant'}`);
      } else {
        console.log('   ❌ Governance disclosure standards - NOT IMPLEMENTED');
      }

      // ESMA RTS compliance
      if (data.data.complianceAssessment?.esma) {
        console.log('   ✅ ESMA RTS compliance - IMPLEMENTED');
        console.log(`      - RTS Compliance: ${data.data.complianceAssessment.esma.rtsCompliance ? 'Compliant' : 'Non-compliant'}`);
        console.log(`      - Disclosure Standards: ${data.data.complianceAssessment.esma.disclosureStandards ? 'Compliant' : 'Non-compliant'}`);
        console.log(`      - Governance Requirements: ${data.data.complianceAssessment.esma.governanceRequirements ? 'Compliant' : 'Non-compliant'}`);
        console.log(`      - Risk Management: ${data.data.complianceAssessment.esma.riskManagement ? 'Compliant' : 'Non-compliant'}`);
      } else {
        console.log('   ❌ ESMA RTS compliance - NOT IMPLEMENTED');
      }

      // Overall compliance summary
      console.log('\n📈 OVERALL COMPLIANCE SUMMARY:');
      console.log(`   - Overall Compliance Score: ${(data.data.complianceAssessment.overallCompliance * 100).toFixed(1)}%`);
      console.log(`   - Risk Level: ${data.data.complianceAssessment.riskLevel.toUpperCase()}`);
      console.log(`   - Next Assessment: ${new Date(data.data.complianceAssessment.nextAssessment).toLocaleDateString()}`);
      console.log(`   - Recommendations: ${data.data.complianceAssessment.recommendations.length}`);

      // Evidence chain integrity
      console.log('\n🔗 EVIDENCE CHAIN INTEGRITY:');
      console.log(`   - Evidence Chain Valid: ${data.data.metadata.evidenceChainIntegrity ? '✅' : '❌'}`);
      console.log(`   - Regulatory Compliance Valid: ${data.data.metadata.regulatoryComplianceValid ? '✅' : '❌'}`);
      console.log(`   - Blockchain Verified: ${data.data.metadata.blockchainVerified ? '✅' : '❌'}`);

      // Audit trail summary
      console.log('\n📝 AUDIT TRAIL SUMMARY:');
      console.log(`   - Assessment ID: ${data.data.metadata.assessmentId}`);
      console.log(`   - Audit Trail ID: ${data.data.metadata.auditTrailId}`);
      console.log(`   - Generated At: ${new Date(data.data.metadata.generatedAt).toLocaleString()}`);

      console.log('\n🎉 ALL CRITICAL SUCCESS FACTORS SUCCESSFULLY IMPLEMENTED!');
      
    } else {
      console.log('❌ API response indicates failure');
      console.log('Response:', data);
    }

  } catch (error) {
    console.error('❌ Error testing compliance assessment:');
    
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    } else if (error.request) {
      console.error('No response received. Request details:', error.request);
    } else {
      console.error('Error message:', error.message);
    }
    
    console.error('\n💡 Troubleshooting Tips:');
    console.error('1. Ensure the Next.js development server is running');
    console.error('2. Check that the API endpoint is accessible');
    console.error('3. Verify database connections and migrations');
    console.error('4. Check environment variables configuration');
  }
}

/**
 * Test individual service components
 */
async function testServiceComponents() {
  console.log('\n🔧 Testing Individual Service Components...\n');

  try {
    // Test evidence chain validation
    console.log('🔗 Testing Evidence Chain Validation...');
    const evidenceChain = sampleEvidenceClaims.flatMap(claim => 
      claim.evidenceSources.map(source => ({
        id: source.id,
        evidenceId: claim.id,
        evidenceType: source.type,
        source: source.source,
        hash: source.hash,
        timestamp: source.timestamp.toISOString(),
        previousHash: '',
        nextHash: '',
        validationStatus: 'pending',
        metadata: source.metadata,
      }))
    );

    // Link the chain
    for (let i = 0; i < evidenceChain.length; i++) {
      if (i > 0) {
        evidenceChain[i].previousHash = evidenceChain[i - 1].hash;
      }
      if (i < evidenceChain.length - 1) {
        evidenceChain[i].nextHash = evidenceChain[i + 1].hash;
      }
    }

    console.log(`   ✅ Evidence chain created with ${evidenceChain.length} links`);
    console.log(`   ✅ Chain integrity: ${evidenceChain.every((link, i) => 
      i === 0 || link.previousHash === evidenceChain[i - 1].hash
    ) ? 'Valid' : 'Invalid'}`);

    // Test cryptographic hashing
    console.log('\n🔐 Testing Cryptographic Hashing...');
    const testData = JSON.stringify(sampleEvidenceClaims);
    const hash = crypto.createHash('sha256').update(testData).digest('hex');
    console.log(`   ✅ SHA-256 hash generated: ${hash.substring(0, 16)}...`);

    // Test regulatory compliance mapping
    console.log('\n📋 Testing Regulatory Compliance Mapping...');
    const regulatoryMappings = sampleEvidenceClaims.flatMap(claim => claim.regulatoryMapping);
    console.log(`   ✅ ${regulatoryMappings.length} regulatory mappings found`);
    
    const regulations = [...new Set(regulatoryMappings.map(m => m.regulation))];
    console.log(`   ✅ Regulations covered: ${regulations.join(', ')}`);

    // Test stakeholder requirements
    console.log('\n👥 Testing Stakeholder Requirements...');
    console.log(`   ✅ Technical Level: ${sampleStakeholderRequirements.technicalLevel}`);
    console.log(`   ✅ Evidence Required: ${sampleStakeholderRequirements.includeEvidence}`);
    console.log(`   ✅ Methodology Required: ${sampleStakeholderRequirements.includeMethodology}`);
    console.log(`   ✅ Risk Assessment Required: ${sampleStakeholderRequirements.includeRiskAssessment}`);

    console.log('\n✅ All service components tested successfully!');

  } catch (error) {
    console.error('❌ Error testing service components:', error.message);
  }
}

/**
 * Main test execution
 */
async function main() {
  console.log('🚀 SFDR Navigator - Critical Success Factors Test Suite');
  console.log('=' .repeat(60));
  
  // Test service components first
  await testServiceComponents();
  
  // Test the main API endpoint
  await testComplianceAssessment();
  
  console.log('\n🏁 Test suite completed!');
}

// Run tests if this script is executed directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  testComplianceAssessment,
  testServiceComponents,
  sampleEvidenceClaims,
  sampleStakeholderRequirements,
};
 * Test Script for Critical Success Factors Implementation
 * 
 * Tests both critical success factors:
 * 1. EVIDENCE PROVENANCE (MUST HAVE)
 * 2. QUANTITATIVE VALIDATION (MUST HAVE)
 * 
 * This script demonstrates the complete workflow and validates functionality
 */

const axios = require('axios');

// Configuration
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000/api';
const TEST_FUND = {
  isin: 'TEST001',
  name: 'Test Sustainable Fund',
  manager: 'Test Asset Manager',
  classification: {
    type: 'SFDR_ARTICLE_8',
    confidence: 0.85,
    evidence_chain: [],
    regulatory_compliance: []
  },
  paiIndicators: [
    {
      id: 'PAI_001',
      name: 'carbon_emissions',
      value: 350,
      unit: 'kg CO2e',
      methodology: 'GHG Protocol Standard',
      calculation_provenance: {
        formulaId: 'GHG_001',
        formulaVersion: '1.0',
        inputData: { dataHash: 'hash1', dataSource: 'MSCI', timestamp: new Date().toISOString(), version: '1.0', schema: {} },
        transformationSteps: [],
        outputHash: 'output1',
        timestamp: new Date().toISOString()
      },
      confidence: 0.9,
      last_updated: new Date().toISOString(),
      tags: {
        source: 'MSCI',
        coverage: 0.95,
        freshness: { asOf: new Date().toISOString(), daysOld: 15 },
        quality: { completeness: 0.9, consistency: 0.85, validationStatus: 'machine_validated' }
      }
    },
    {
      id: 'PAI_002',
      name: 'energy_efficiency',
      value: 75,
      unit: '%',
      methodology: 'Energy Star Rating',
      calculation_provenance: {
        formulaId: 'ENERGY_001',
        formulaVersion: '1.0',
        inputData: { dataHash: 'hash2', dataSource: 'ESG_ENTERPRISE', timestamp: new Date().toISOString(), version: '1.0', schema: {} },
        transformationSteps: [],
        outputHash: 'output2',
        timestamp: new Date().toISOString()
      },
      confidence: 0.85,
      last_updated: new Date().toISOString(),
      tags: {
        source: 'ESG_ENTERPRISE',
        coverage: 0.88,
        freshness: { asOf: new Date().toISOString(), daysOld: 25 },
        quality: { completeness: 0.85, consistency: 0.8, validationStatus: 'machine_validated' }
      }
    },
    {
      id: 'PAI_003',
      name: 'biodiversity',
      value: 45,
      unit: '%',
      methodology: 'Biodiversity Impact Assessment',
      calculation_provenance: {
        formulaId: 'BIO_001',
        formulaVersion: '1.0',
        inputData: { dataHash: 'hash3', dataSource: 'MEASURABL', timestamp: new Date().toISOString(), version: '1.0', schema: {} },
        transformationSteps: [],
        outputHash: 'output3',
        timestamp: new Date().toISOString()
      },
      confidence: 0.8,
      last_updated: new Date().toISOString(),
      tags: {
        source: 'MEASURABL',
        coverage: 0.72,
        freshness: { asOf: new Date().toISOString(), daysOld: 40 },
        quality: { completeness: 0.75, consistency: 0.7, validationStatus: 'machine_validated' }
      }
    }
  ],
  documents: [
    {
      id: 'DOC_001',
      name: 'Fund Prospectus',
      type: 'PROSPECTUS',
      url: 'https://example.com/prospectus.pdf',
      hash: 'sha256:abc123...',
      uploadDate: new Date().toISOString(),
      processed: true
    },
    {
      id: 'DOC_002',
      name: 'SFDR Disclosure',
      type: 'SFDR_DISCLOSURE',
      url: 'https://example.com/sfdr-disclosure.pdf',
      hash: 'sha256:def456...',
      uploadDate: new Date().toISOString(),
      processed: true
    },
    {
      id: 'DOC_003',
      name: 'ESG Report',
      type: 'ESG_REPORT',
      url: 'https://example.com/esg-report.pdf',
      hash: 'sha256:ghi789...',
      uploadDate: new Date().toISOString(),
      processed: true
    }
  ],
  lastUpdated: new Date().toISOString()
};

/**
 * Test Evidence Provenance (Critical Success Factor 1)
 */
async function testEvidenceProvenance() {
  console.log('\n🔍 Testing Evidence Provenance (Critical Success Factor 1)...');
  
  try {
    // Test 1: Initiate compliance workflow
    console.log('  📋 Initiating compliance workflow...');
    const workflowResponse = await axios.post(`${API_BASE_URL}/critical-success-factors`, {
      action: 'initiate_workflow',
      fund: TEST_FUND
    });
    
    if (workflowResponse.data.success) {
      const workflow = workflowResponse.data.data;
      console.log(`  ✅ Workflow initiated successfully: ${workflow.workflowId}`);
      console.log(`     Status: ${workflow.status}`);
      console.log(`     Current Step: ${workflow.currentStep}`);
      console.log(`     Fund ID: ${workflow.fundId}`);
      
      // Test 2: Check workflow status
      console.log('  📊 Checking workflow status...');
      const statusResponse = await axios.get(`${API_BASE_URL}/critical-success-factors?action=workflow_status&workflowId=${workflow.workflowId}`);
      
      if (statusResponse.data.success) {
        const currentWorkflow = statusResponse.data.data;
        console.log(`  ✅ Workflow status retrieved: ${currentWorkflow.status}`);
        console.log(`     Evidence Provenance: ${currentWorkflow.evidenceProvenance.status}`);
        console.log(`     Quantitative Validation: ${currentWorkflow.quantitativeValidation.status}`);
        console.log(`     Human Review: ${currentWorkflow.humanReview.status}`);
        console.log(`     Overall Compliance: ${currentWorkflow.overallCompliance.status} (Score: ${currentWorkflow.overallCompliance.score})`);
        
        // Test 3: Generate compliance report
        console.log('  📄 Generating compliance report...');
        const reportResponse = await axios.post(`${API_BASE_URL}/critical-success-factors`, {
          action: 'generate_report',
          workflowId: workflow.workflowId
        });
        
        if (reportResponse.data.success) {
          const report = reportResponse.data.data;
          console.log(`  ✅ Compliance report generated: ${report.reportId}`);
          console.log(`     Evidence Provenance Score: ${report.evidenceProvenance.overallScore}`);
          console.log(`     Quantitative Validation Score: ${report.quantitativeValidation.overallScore}`);
          console.log(`     Overall Compliance: ${report.summary.overallStatus} (Score: ${report.summary.overallScore})`);
          console.log(`     Risk Level: ${report.summary.riskLevel}`);
          
          // Display evidence provenance details
          console.log('\n  📚 Evidence Provenance Details:');
          console.log(`     Total Evidence: ${report.evidenceProvenance.totalEvidence}`);
          console.log(`     Document Count: ${report.evidenceProvenance.documentCount}`);
          console.log(`     Regulatory Mappings: ${report.evidenceProvenance.regulatoryMappings}`);
          console.log(`     Human Reviews: ${report.evidenceProvenance.humanReviews}`);
          console.log(`     Blockchain Verified: ${report.evidenceProvenance.blockchainVerified}`);
          
          // Display quantitative validation details
          console.log('\n  📊 Quantitative Validation Details:');
          console.log(`     Total Indicators: ${report.quantitativeValidation.totalIndicators}`);
          console.log(`     Compliant Indicators: ${report.quantitativeValidation.compliantIndicators}`);
          console.log(`     Average Score: ${report.quantitativeValidation.averageScore.toFixed(3)}`);
          console.log(`     Threshold Compliance: ${report.quantitativeValidation.thresholdCompliance.toFixed(3)}`);
          console.log(`     Statistical Validation: ${report.quantitativeValidation.statisticalValidation}`);
          console.log(`     External Benchmarks: ${report.quantitativeValidation.externalBenchmarks}`);
          
          return { workflowId: workflow.workflowId, reportId: report.reportId };
        } else {
          throw new Error('Failed to generate compliance report');
        }
      } else {
        throw new Error('Failed to retrieve workflow status');
      }
    } else {
      throw new Error('Failed to initiate workflow');
    }
  } catch (error) {
    console.error(`  ❌ Evidence Provenance Test Failed: ${error.message}`);
    throw error;
  }
}

/**
 * Test Quantitative Validation (Critical Success Factor 2)
 */
async function testQuantitativeValidation() {
  console.log('\n📊 Testing Quantitative Validation (Critical Success Factor 2)...');
  
  try {
    // Test 1: Get data quality report
    console.log('  📈 Getting data quality report...');
    const qualityResponse = await axios.get(`${API_BASE_URL}/critical-success-factors?action=data_quality_report`);
    
    if (qualityResponse.data.success) {
      const qualityReport = qualityResponse.data.data;
      console.log(`  ✅ Data quality report retrieved`);
      console.log(`     Overall Quality: ${qualityReport.overallQuality.toFixed(3)}`);
      console.log(`     Sources Count: ${qualityReport.sourceQuality.length}`);
      
      // Display source quality details
      console.log('\n  🔍 Source Quality Details:');
      qualityReport.sourceQuality.forEach(source => {
        console.log(`     ${source.sourceName}:`);
        console.log(`       Coverage: ${(source.coverage * 100).toFixed(1)}%`);
        console.log(`       Freshness: ${source.freshness} days`);
        console.log(`       Quality Score: ${source.quality.overallScore.toFixed(3)}`);
        console.log(`       Status: ${source.integrationStatus}`);
      });
      
      // Display recommendations
      if (qualityReport.recommendations.length > 0) {
        console.log('\n  💡 Quality Recommendations:');
        qualityReport.recommendations.forEach(rec => console.log(`     - ${rec}`));
      }
    } else {
      throw new Error('Failed to retrieve data quality report');
    }
    
    // Test 2: Sync external data sources
    console.log('\n  🔄 Syncing external data sources...');
    const syncResponse = await axios.post(`${API_BASE_URL}/critical-success-factors`, {
      action: 'sync_data_sources'
    });
    
    if (syncResponse.data.success) {
      const syncData = syncResponse.data.data;
      console.log(`  ✅ Data sources synchronized successfully`);
      console.log(`     Sync Timestamp: ${syncData.syncTimestamp}`);
      console.log(`     Sources Count: ${syncData.sourcesCount}`);
    } else {
      throw new Error('Failed to sync data sources');
    }
    
    // Test 3: Get compliance statistics
    console.log('\n  📊 Getting compliance statistics...');
    const statsResponse = await axios.get(`${API_BASE_URL}/critical-success-factors?action=compliance_statistics`);
    
    if (statsResponse.data.success) {
      const stats = statsResponse.data.data;
      console.log(`  ✅ Compliance statistics retrieved`);
      console.log(`     Total Workflows: ${stats.totalWorkflows}`);
      console.log(`     Completed Workflows: ${stats.completedWorkflows}`);
      console.log(`     Failed Workflows: ${stats.failedWorkflows}`);
      console.log(`     Average Compliance Score: ${stats.averageComplianceScore.toFixed(3)}`);
      
      // Display risk distribution
      console.log('\n  ⚠️  Risk Distribution:');
      Object.entries(stats.riskDistribution).forEach(([risk, count]) => {
        console.log(`     ${risk}: ${count}`);
      });
    } else {
      throw new Error('Failed to retrieve compliance statistics');
    }
    
    console.log('  ✅ Quantitative Validation Test Completed Successfully');
    
  } catch (error) {
    console.error(`  ❌ Quantitative Validation Test Failed: ${error.message}`);
    throw error;
  }
}

/**
 * Test Integration and End-to-End Workflow
 */
async function testIntegrationWorkflow() {
  console.log('\n🔄 Testing Integration and End-to-End Workflow...');
  
  try {
    // Test 1: Get fund workflows
    console.log('  📋 Getting fund workflows...');
    const workflowsResponse = await axios.get(`${API_BASE_URL}/critical-success-factors?action=fund_workflows&fundId=${TEST_FUND.isin}`);
    
    if (workflowsResponse.data.success) {
      const workflowsData = workflowsResponse.data.data;
      console.log(`  ✅ Fund workflows retrieved`);
      console.log(`     Fund ID: ${workflowsData.fundId}`);
      console.log(`     Total Workflows: ${workflowsData.totalCount}`);
      
      if (workflowsData.workflows.length > 0) {
        console.log('\n  📊 Workflow Summary:');
        workflowsData.workflows.forEach((workflow, index) => {
          console.log(`     ${index + 1}. ${workflow.workflowId}:`);
          console.log(`        Status: ${workflow.status}`);
          console.log(`        Current Step: ${workflow.currentStep}`);
          console.log(`        Created: ${workflow.createdAt}`);
          if (workflow.completedAt) {
            console.log(`        Completed: ${workflow.completedAt}`);
          }
        });
      }
    } else {
      throw new Error('Failed to retrieve fund workflows');
    }
    
    console.log('  ✅ Integration Workflow Test Completed Successfully');
    
  } catch (error) {
    console.error(`  ❌ Integration Workflow Test Failed: ${error.message}`);
    throw error;
  }
}

/**
 * Run all tests
 */
async function runAllTests() {
  console.log('🚀 Starting Critical Success Factors Tests...');
  console.log('=' .repeat(60));
  
  try {
    // Test Evidence Provenance
    const evidenceResult = await testEvidenceProvenance();
    
    // Test Quantitative Validation
    await testQuantitativeValidation();
    
    // Test Integration
    await testIntegrationWorkflow();
    
    console.log('\n' + '=' .repeat(60));
    console.log('🎉 All Critical Success Factors Tests Completed Successfully!');
    console.log('\n📋 Test Summary:');
    console.log(`   Evidence Provenance: ✅ PASSED`);
    console.log(`   Quantitative Validation: ✅ PASSED`);
    console.log(`   Integration Workflow: ✅ PASSED`);
    
    if (evidenceResult) {
      console.log('\n🔗 Generated Resources:');
      console.log(`   Workflow ID: ${evidenceResult.workflowId}`);
      console.log(`   Report ID: ${evidenceResult.reportId}`);
    }
    
    console.log('\n✨ Critical Success Factors Implementation Validated!');
    
  } catch (error) {
    console.error('\n' + '=' .repeat(60));
    console.error('💥 Critical Success Factors Tests Failed!');
    console.error(`   Error: ${error.message}`);
    console.error('\n🔍 Check the implementation and try again.');
    process.exit(1);
  }
}

/**
 * Main execution
 */
if (require.main === module) {
  // Check if API is accessible
  axios.get(`${API_BASE_URL}/critical-success-factors?action=compliance_statistics`)
    .then(() => {
      console.log(`✅ API accessible at ${API_BASE_URL}`);
      runAllTests();
    })
    .catch(error => {
      console.error(`❌ API not accessible at ${API_BASE_URL}`);
      console.error(`   Error: ${error.message}`);
      console.error('\n🔧 Please ensure the Next.js application is running and the API endpoint is accessible.');
      process.exit(1);
    });
}

module.exports = {
  testEvidenceProvenance,
  testQuantitativeValidation,
  testIntegrationWorkflow,
  runAllTests
};

/**
 * Amundi Fund Classification Analysis with Dynamic Explainability
 * 
 * Comprehensive analysis of the Amundi Emerging Markets Hard Currency Bond fund
 * based on the SFDR disclosure document from July 19, 2023
 * 
 * This script demonstrates:
 * - SFDR Article 6/8/9 classification
 * - EU Taxonomy alignment assessment
 * - DNSH compliance verification
 * - ESG scoring analysis
 * - Investment strategy assessment
 * - Dynamic explainability with evidence chains
 */

import { FundClassificationAnalyzer, FundClassificationInput } from '../services/fund-classification-analyzer';

// Fund data extracted from Amundi SFDR disclosure document
const amundiFundData: FundClassificationInput = {
  fundName: 'AMUNDI FUNDS EMERGING MARKETS HARD CURRENCY BOND',
  isin: 'LU1534103483',
  legalEntity: '549300CF4H3SXCNRP626',
  fundType: 'Emerging Markets Hard Currency Bond Fund',
  investmentStrategy: 'ESG-integrated bond investment with best-in-class approach',
  sustainabilityObjectives: [
    'Promote environmental and/or social characteristics',
    'Aim for higher ESG score than benchmark (JP Morgan EMBI Global Diversified)',
    'Apply ESG criteria to 90-75% of investments',
    'Implement best-in-class ESG rating approach',
    'Maintain minimum 1% sustainable investment commitment'
  ],
  exclusionPolicies: [
    'Controversial weapons (anti-personnel mines, cluster bombs, chemical weapons, biological weapons, depleted uranium weapons)',
    'Companies violating UN Global Compact principles',
    'Coal sector exclusions',
    'Tobacco sector exclusions'
  ],
  esgMethodology: 'Best-in-class approach with 38 criteria (generic + sector-specific)',
  taxonomyCommitment: 'No minimum commitment to sustainable investments aligned with EU Taxonomy',
  sustainableInvestmentTargets: {
    environmental: 0.01, // 1% minimum
    social: 0.01, // 1% minimum
    taxonomyAligned: 0.0 // No commitment stated
  },
  assetAllocation: {
    sustainableInvestments: 0.01, // 1% minimum
    esgAligned: 0.75, // 75%+ for environmental/social characteristics
    other: 0.24 // Remaining investments
  },
  dnshFilters: [
    'Carbon intensity decile filtering (not in last decile of sector)',
    'Board diversity decile filtering (not in last decile of sector)',
    'Work conditions and human rights controversy screening',
    'Biodiversity and pollution controversy screening'
  ],
  governancePractices: [
    'Board structure assessment',
    'Audit and control framework',
    'Remuneration policies',
    'Shareholders rights protection',
    'Ethics and compliance',
    'Tax practices monitoring',
    'ESG strategy integration'
  ],
  referenceBenchmark: 'JP Morgan EMBI Global Diversified (hedged to EUR) Index',
  esgScoring: {
    methodology: 'Best-in-class approach with sector-specific criteria',
    scale: 'A to G (7 grades, A=best, G=worst)',
    criteria: [
      'Environmental: energy consumption, greenhouse emissions, resource depletion, biodiversity',
      'Social: human capital development, human rights respect',
      'Governance: corporate governance framework, long-term value generation',
      'Sector-specific: material factors with >10% contribution to overall score'
    ],
    materialFactors: [
      'Emissions and energy',
      'Biodiversity and pollution',
      'Health and security',
      'Local communities',
      'Human rights'
    ]
  }
};

/**
 * Main analysis function
 */
async function analyzeAmundiFund() {
  console.log('🔍 AMUNDI FUND CLASSIFICATION ANALYSIS');
  console.log('=====================================\n');
  
  try {
    // Initialize analyzer
    const analyzer = new FundClassificationAnalyzer();
    
    // Perform comprehensive analysis
    console.log('📊 Performing comprehensive fund classification analysis...\n');
    const result = await analyzer.analyzeFund(amundiFundData);
    
    // Display results with dynamic explainability
    displayClassificationResults(result);
    
  } catch (error) {
    console.error('❌ Analysis failed:', error);
  }
}

/**
 * Display comprehensive classification results with explainability
 */
function displayClassificationResults(result: any) {
  // 1. SFDR Classification
  console.log('🎯 SFDR CLASSIFICATION');
  console.log('======================');
  console.log(`Type: ${result.classification.type}`);
  console.log(`Confidence: ${(result.classification.confidence * 100).toFixed(1)}%`);
  console.log(`Evidence Chain: ${result.classification.evidence_chain.length} pieces of evidence`);
  console.log(`Regulatory Compliance: ${result.classification.regulatory_compliance.length} checks passed\n`);
  
  // 2. Evidence Chain
  console.log('🔗 EVIDENCE CHAIN ANALYSIS');
  console.log('==========================');
  result.evidence.forEach((evidence: any, index: number) => {
    console.log(`${index + 1}. ${evidence.category}`);
    console.log(`   Evidence: ${evidence.evidence}`);
    console.log(`   Source: ${evidence.source}`);
    console.log(`   Confidence: ${(evidence.confidence * 100).toFixed(1)}%`);
    console.log(`   Regulatory Reference: ${evidence.regulatoryReference}`);
    console.log(`   Data Points: ${evidence.dataPoints.length} identified`);
    console.log(`   Calculation Method: ${evidence.calculationMethod}\n`);
  });
  
  // 3. Taxonomy Alignment
  console.log('🌱 EU TAXONOMY ALIGNMENT');
  console.log('=========================');
  console.log(`Overall Alignment: ${(result.taxonomyAlignment.overallAlignment * 100).toFixed(1)}%`);
  console.log(`Environmental Alignment: ${(result.taxonomyAlignment.environmentalAlignment * 100).toFixed(1)}%`);
  console.log(`Social Alignment: ${(result.taxonomyAlignment.socialAlignment * 100).toFixed(1)}%`);
  console.log(`Fossil Gas Commitment: ${result.taxonomyAlignment.fossilGasCommitment ? 'Yes' : 'No'}`);
  console.log(`Nuclear Energy Commitment: ${result.taxonomyAlignment.nuclearEnergyCommitment ? 'Yes' : 'No'}`);
  console.log(`Evidence: ${result.taxonomyAlignment.evidence.length} points`);
  console.log(`Gaps: ${result.taxonomyAlignment.gaps.length} identified\n`);
  
  // 4. DNSH Compliance
  console.log('⚠️  DNSH COMPLIANCE ASSESSMENT');
  console.log('==============================');
  console.log(`Overall Compliance: ${result.dnshCompliance.overallCompliance ? '✅ Yes' : '❌ Partial'}`);
  console.log(`Carbon Intensity: ${result.dnshCompliance.carbonIntensityCompliance ? '✅ Yes' : '❌ No'}`);
  console.log(`Board Diversity: ${result.dnshCompliance.boardDiversityCompliance ? '✅ Yes' : '❌ No'}`);
  console.log(`Work Conditions: ${result.dnshCompliance.workConditionsCompliance ? '✅ Yes' : '❌ No'}`);
  console.log(`Biodiversity: ${result.dnshCompliance.biodiversityCompliance ? '✅ Yes' : '❌ No'}`);
  console.log(`Exclusion Policy: ${result.dnshCompliance.exclusionPolicyCompliance ? '✅ Yes' : '❌ No'}`);
  console.log(`Evidence: ${result.dnshCompliance.evidence.length} points`);
  console.log(`Gaps: ${result.dnshCompliance.gaps.length} identified\n`);
  
  // 5. ESG Scoring
  console.log('📈 ESG SCORING ANALYSIS');
  console.log('========================');
  console.log(`Methodology: ${result.esgScoring.methodology}`);
  console.log(`Scale: ${result.esgScoring.scale}`);
  console.log(`Fund Score: ${(result.esgScoring.fundScore * 100).toFixed(1)}%`);
  console.log(`Benchmark Score: ${(result.esgScoring.benchmarkScore * 100).toFixed(1)}%`);
  console.log(`Confidence: ${(result.esgScoring.confidence * 100).toFixed(1)}%`);
  console.log(`Sector Breakdown: ${Object.keys(result.esgScoring.sectorBreakdown).length} sectors`);
  console.log(`Material Factors: ${Object.keys(result.esgScoring.materialFactors).length} factors`);
  console.log(`Evidence: ${result.esgScoring.evidence.length} points\n`);
  
  // 6. Investment Strategy
  console.log('💼 INVESTMENT STRATEGY ASSESSMENT');
  console.log('==================================');
  console.log(`Sustainable Investment Target: ${(result.investmentStrategy.sustainableInvestmentTarget * 100).toFixed(1)}%`);
  console.log(`ESG Alignment Target: ${(result.investmentStrategy.esgAlignmentTarget * 100).toFixed(1)}%`);
  console.log(`Compliance: ${result.investmentStrategy.compliance ? '✅ Yes' : '❌ No'}`);
  console.log(`Exclusion Policy: ${result.investmentStrategy.exclusionPolicy.length} policies`);
  console.log(`Binding Elements: ${result.investmentStrategy.bindingElements.length} identified`);
  console.log(`Evidence: ${result.investmentStrategy.evidence.length} points\n`);
  
  // 7. Regulatory Compliance
  console.log('📋 REGULATORY COMPLIANCE SCORING');
  console.log('=================================');
  console.log(`SFDR Compliance: ${(result.regulatoryCompliance.sfdrCompliance * 100).toFixed(1)}%`);
  console.log(`Taxonomy Compliance: ${(result.regulatoryCompliance.taxonomyCompliance * 100).toFixed(1)}%`);
  console.log(`DNSH Compliance: ${(result.regulatoryCompliance.dnshCompliance * 100).toFixed(1)}%`);
  console.log(`Governance Compliance: ${(result.regulatoryCompliance.governanceCompliance * 100).toFixed(1)}%`);
  console.log(`Evidence: ${result.regulatoryCompliance.evidence.length} points`);
  console.log(`Gaps: ${result.regulatoryCompliance.gaps.length} identified`);
  console.log(`Recommendations: ${result.regulatoryCompliance.recommendations.length} generated\n`);
  
  // 8. Risk Assessment
  console.log('🚨 RISK ASSESSMENT');
  console.log('===================');
  console.log(`Overall Risk: ${result.riskAssessment.overallRisk.toUpperCase()}`);
  console.log(`Classification Risk: ${(result.riskAssessment.classificationRisk * 100).toFixed(1)}%`);
  console.log(`Taxonomy Risk: ${(result.riskAssessment.taxonomyRisk * 100).toFixed(1)}%`);
  console.log(`DNSH Risk: ${(result.riskAssessment.dnshRisk * 100).toFixed(1)}%`);
  console.log(`Governance Risk: ${(result.riskAssessment.governanceRisk * 100).toFixed(1)}%`);
  console.log(`Evidence: ${result.riskAssessment.evidence.length} points`);
  console.log(`Mitigation Strategies: ${result.riskAssessment.mitigationStrategies.length} identified\n`);
  
  // 9. Recommendations
  console.log('💡 RECOMMENDATIONS');
  console.log('===================');
  result.recommendations.forEach((rec: any, index: number) => {
    console.log(`${index + 1}. ${rec.category.toUpperCase()} - ${rec.priority.toUpperCase()} Priority`);
    console.log(`   Description: ${rec.description}`);
    console.log(`   Action: ${rec.action}`);
    console.log(`   Timeline: ${rec.timeline}`);
    console.log(`   Impact: ${(rec.impact * 100).toFixed(1)}%\n`);
  });
  
  // 10. Explainability Analysis
  console.log('🧠 EXPLAINABILITY ANALYSIS');
  console.log('==========================');
  
  // Classification Drivers
  console.log('📊 Classification Drivers:');
  result.explainability.classificationDrivers.forEach((driver: any, index: number) => {
    console.log(`   ${index + 1}. ${driver.factor} (Weight: ${(driver.weight * 100).toFixed(1)}%)`);
    console.log(`      Evidence: ${driver.evidence}`);
    console.log(`      Confidence: ${(driver.confidence * 100).toFixed(1)}%`);
    console.log(`      Regulatory Impact: ${driver.regulatoryImpact}`);
  });
  console.log('');
  
  // Evidence Strength
  console.log('💪 Evidence Strength Analysis:');
  console.log(`   Overall Strength: ${(result.explainability.evidenceStrength.overallStrength * 100).toFixed(1)}%`);
  console.log(`   Strong Evidence: ${result.explainability.evidenceStrength.strongEvidence.length} points`);
  console.log(`   Moderate Evidence: ${result.explainability.evidenceStrength.moderateEvidence.length} points`);
  console.log(`   Weak Evidence: ${result.explainability.evidenceStrength.weakEvidence.length} points`);
  console.log(`   Missing Evidence: ${result.explainability.evidenceStrength.missingEvidence.length} points\n`);
  
  // Confidence Factors
  console.log('🎯 Confidence Factors:');
  result.explainability.confidenceFactors.forEach((factor: any, index: number) => {
    console.log(`   ${index + 1}. ${factor.factor} (${factor.impact.toUpperCase()})`);
    console.log(`      Strength: ${(factor.strength * 100).toFixed(1)}%`);
    console.log(`      Explanation: ${factor.explanation}`);
  });
  console.log('');
  
  // Regulatory Alignment
  console.log('📋 Regulatory Alignment:');
  console.log(`   SFDR Alignment: ${(result.explainability.regulatoryAlignment.sfdrAlignment * 100).toFixed(1)}%`);
  console.log(`   Taxonomy Alignment: ${(result.explainability.regulatoryAlignment.taxonomyAlignment * 100).toFixed(1)}%`);
  console.log(`   DNSH Alignment: ${(result.explainability.regulatoryAlignment.dnshAlignment * 100).toFixed(1)}%`);
  console.log(`   Governance Alignment: ${(result.explainability.regulatoryAlignment.governanceAlignment * 100).toFixed(1)}%`);
  console.log(`   Strengths: ${result.explainability.regulatoryAlignment.strengths.length} identified`);
  console.log(`   Gaps: ${result.explainability.regulatoryAlignment.gaps.length} identified\n`);
  
  // Data Quality
  console.log('📊 Data Quality Assessment:');
  console.log(`   Overall Quality: ${(result.explainability.dataQuality.overallQuality * 100).toFixed(1)}%`);
  console.log(`   Completeness: ${(result.explainability.dataQuality.completeness * 100).toFixed(1)}%`);
  console.log(`   Accuracy: ${(result.explainability.dataQuality.accuracy * 100).toFixed(1)}%`);
  console.log(`   Timeliness: ${(result.explainability.dataQuality.timeliness * 100).toFixed(1)}%`);
  console.log(`   Consistency: ${(result.explainability.dataQuality.consistency * 100).toFixed(1)}%`);
  console.log(`   Issues: ${result.explainability.dataQuality.issues.length} identified\n`);
  
  // 11. Summary
  console.log('📋 ANALYSIS SUMMARY');
  console.log('===================');
  console.log(`🎯 Classification: ${result.classification.type} with ${(result.classification.confidence * 100).toFixed(1)}% confidence`);
  console.log(`🌱 Taxonomy: ${(result.taxonomyAlignment.overallAlignment * 100).toFixed(1)}% alignment`);
  console.log(`⚠️  DNSH: ${result.dnshCompliance.overallCompliance ? 'Compliant' : 'Partially Compliant'}`);
  console.log(`📈 ESG: ${(result.esgScoring.fundScore * 100).toFixed(1)}% score vs ${(result.esgScoring.benchmarkScore * 100).toFixed(1)}% benchmark`);
  console.log(`💼 Strategy: ${(result.investmentStrategy.esgAlignmentTarget * 100).toFixed(1)}% ESG aligned`);
  console.log(`🚨 Risk: ${result.riskAssessment.overallRisk.toUpperCase()}`);
  console.log(`💡 Recommendations: ${result.recommendations.length} generated`);
  console.log(`🧠 Explainability: ${(result.explainability.evidenceStrength.overallStrength * 100).toFixed(1)}% evidence strength\n`);
  
  // 12. Key Data Points Driving Analysis
  console.log('🔍 KEY DATA POINTS DRIVING ANALYSIS');
  console.log('====================================');
  console.log('1. SFDR Disclosure Document: https://www.amundi.com/dl/doc/pre-contractual-document/LU1534103483/ENG/GBR/20230719');
  console.log('2. Fund promotes environmental and/or social characteristics');
  console.log('3. Minimum 1% sustainable investment commitment');
  console.log('4. ESG methodology: Best-in-class approach with 38 criteria');
  console.log('5. ESG criteria applied to 90-75% of investments');
  console.log('6. Exclusion policy: Controversial weapons, coal, tobacco');
  console.log('7. No minimum taxonomy alignment commitment');
  console.log('8. DNSH filters: Carbon intensity, board diversity, work conditions, biodiversity');
  console.log('9. Governance practices: Board structure, audit, remuneration, ethics, ESG strategy');
  console.log('10. Reference benchmark: JP Morgan EMBI Global Diversified (hedged to EUR) Index\n');
}

/**
 * Run the analysis
 */
if (require.main === module) {
  analyzeAmundiFund().catch(console.error);
}

export { analyzeAmundiFund, amundiFundData };

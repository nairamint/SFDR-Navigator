#!/usr/bin/env node

/**
 * MSCI PAI Integration Test Suite
 * Tests comprehensive coverage across all 18 mandatory PAIs
 */

const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

// Test configuration
const TEST_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  tenantId: '550e8400-e29b-41d4-a716-446655440000',
  userId: '550e8400-e29b-41d4-a716-446655440001',
  testFunds: [
    {
      isin: 'LU1234567890',
      name: 'Test Fund 1 - Technology Focus',
      manager: 'Test Manager 1',
      assets: 1000000000,
      holdings: [
        { isin: 'US0378331005', weight: 0.05, sector: 'Technology', country: 'US' }, // Apple
        { isin: 'US88160R1014', weight: 0.04, sector: 'Technology', country: 'US' }, // Tesla
        { isin: 'US02079K3059', weight: 0.03, sector: 'Technology', country: 'US' }, // Alphabet
        { isin: 'US30303M1027', weight: 0.03, sector: 'Technology', country: 'US' }, // Meta
        { isin: 'US5949181045', weight: 0.04, sector: 'Technology', country: 'US' }, // Microsoft
      ],
    },
    {
      isin: 'LU0987654321',
      name: 'Test Fund 2 - ESG Focus',
      manager: 'Test Manager 2',
      assets: 500000000,
      holdings: [
        { isin: 'US0378331005', weight: 0.08, sector: 'Technology', country: 'US' }, // Apple
        { isin: 'US88160R1014', weight: 0.07, sector: 'Technology', country: 'US' }, // Tesla
        { isin: 'US02079K3059', weight: 0.06, sector: 'Technology', country: 'US' }, // Alphabet
        { isin: 'US30303M1027', weight: 0.05, sector: 'Technology', country: 'US' }, // Meta
        { isin: 'US5949181045', weight: 0.06, sector: 'Technology', country: 'US' }, // Microsoft
      ],
    },
  ],
};

// PAI indicators to test
const PAI_INDICATORS = [
  // Environmental Indicators (PAI 1-9)
  'greenhouse_gas_emissions',
  'carbon_footprint',
  'ghg_intensity',
  'fossil_fuel_exposure',
  'non_renewable_energy',
  'energy_intensity',
  'biodiversity_impact',
  'water_emissions',
  'waste_ratio',
  
  // Social Indicators (PAI 10-12)
  'gender_pay_gap',
  'board_gender_diversity',
  'labor_rights_violations',
  
  // Governance Indicators (PAI 13-14)
  'controversies',
  'un_global_compact_violations',
  
  // Additional PAI indicators (15-18)
  'water_consumption',
  'land_use',
  'social_impact',
  'governance_quality',
];

// Test results tracking
const testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  errors: [],
  details: [],
};

/**
 * Log test results
 */
function logResult(testName, passed, details = null, error = null) {
  testResults.total++;
  
  if (passed) {
    testResults.passed++;
    console.log(`✅ ${testName}`);
  } else {
    testResults.failed++;
    console.log(`❌ ${testName}`);
    if (error) {
      testResults.errors.push({ test: testName, error: error.message });
    }
  }
  
  if (details) {
    testResults.details.push({ test: testName, details });
  }
}

/**
 * Test MSCI PAI Integration API
 */
async function testMSCIPAIIntegration() {
  console.log('\n🧪 Testing MSCI PAI Integration API...\n');
  
  for (const fund of TEST_CONFIG.testFunds) {
    console.log(`📊 Testing fund: ${fund.name} (${fund.isin})`);
    
    try {
      const response = await axios.post(
        `${TEST_CONFIG.baseUrl}/api/msci-pai-integration`,
        {
          fundData: fund,
          tenantId: TEST_CONFIG.tenantId,
          userId: TEST_CONFIG.userId,
          options: {
            includeHistoricalData: true,
            includeClimateData: true,
            includeFundData: true,
            benchmarkMode: true,
            dataSources: ['msci', 'esg-enterprise', 'measurabl'],
          },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-request-id': uuidv4(),
          },
          timeout: 30000,
        }
      );
      
      if (response.status === 200 && response.data.success) {
        logResult(`API Response Success - ${fund.name}`, true, {
          executionTime: response.data.metadata.executionTime,
          confidence: response.data.metadata.confidence,
          dataSources: response.data.metadata.dataSources,
        });
        
        // Test PAI indicators coverage
        await testPAIIndicatorsCoverage(response.data.data.paiIndicators, fund.name);
        
        // Test historical analysis
        if (response.data.data.historicalAnalysis) {
          await testHistoricalAnalysis(response.data.data.historicalAnalysis, fund.name);
        }
        
        // Test climate analysis
        if (response.data.data.climateAnalysis) {
          await testClimateAnalysis(response.data.data.climateAnalysis, fund.name);
        }
        
        // Test benchmark comparison
        if (response.data.data.benchmarkComparison) {
          await testBenchmarkComparison(response.data.data.benchmarkComparison, fund.name);
        }
        
        // Test data quality
        await testDataQuality(response.data.data.dataQuality, fund.name);
        
      } else {
        logResult(`API Response Success - ${fund.name}`, false, null, new Error('API returned error response'));
      }
      
    } catch (error) {
      logResult(`API Response Success - ${fund.name}`, false, null, error);
    }
  }
}

/**
 * Test PAI indicators coverage
 */
async function testPAIIndicatorsCoverage(paiIndicators, fundName) {
  console.log(`  📈 Testing PAI indicators coverage for ${fundName}...`);
  
  // Check if all 18 mandatory PAIs are present
  const foundIndicators = paiIndicators.map(indicator => indicator.id);
  const missingIndicators = PAI_INDICATORS.filter(indicator => !foundIndicators.includes(indicator));
  
  if (missingIndicators.length === 0) {
    logResult(`PAI Coverage - All 18 indicators present - ${fundName}`, true, {
      totalIndicators: paiIndicators.length,
      mandatoryIndicators: PAI_INDICATORS.length,
    });
  } else {
    logResult(`PAI Coverage - Missing indicators - ${fundName}`, false, {
      missingIndicators,
      foundIndicators,
    });
  }
  
  // Test indicator structure
  for (const indicator of paiIndicators) {
    const hasRequiredFields = indicator.id && 
                             indicator.name && 
                             typeof indicator.value === 'number' &&
                             indicator.unit &&
                             indicator.methodology &&
                             indicator.confidence &&
                             indicator.last_updated;
    
    logResult(`PAI Indicator Structure - ${indicator.id} - ${fundName}`, hasRequiredFields, {
      indicator: indicator.id,
      value: indicator.value,
      confidence: indicator.confidence,
    });
  }
  
  // Test confidence scores
  const avgConfidence = paiIndicators.reduce((sum, indicator) => sum + indicator.confidence, 0) / paiIndicators.length;
  const confidenceThreshold = 0.7;
  
  logResult(`PAI Confidence Score - ${fundName}`, avgConfidence >= confidenceThreshold, {
    averageConfidence: avgConfidence,
    threshold: confidenceThreshold,
    totalIndicators: paiIndicators.length,
  });
}

/**
 * Test historical analysis
 */
async function testHistoricalAnalysis(historicalAnalysis, fundName) {
  console.log(`  📊 Testing historical analysis for ${fundName}...`);
  
  // Test trends
  if (historicalAnalysis.trends && Array.isArray(historicalAnalysis.trends)) {
    logResult(`Historical Trends - ${fundName}`, true, {
      trendCount: historicalAnalysis.trends.length,
      trends: historicalAnalysis.trends.map(t => ({ indicator: t.indicator, trend: t.trend })),
    });
    
    // Test trend structure
    for (const trend of historicalAnalysis.trends) {
      const hasRequiredFields = trend.indicator && 
                               trend.trend && 
                               typeof trend.changePercentage === 'number' &&
                               trend.period;
      
      logResult(`Trend Structure - ${trend.indicator} - ${fundName}`, hasRequiredFields);
    }
  } else {
    logResult(`Historical Trends - ${fundName}`, false);
  }
  
  // Test volatility
  if (historicalAnalysis.volatility && Array.isArray(historicalAnalysis.volatility)) {
    logResult(`Historical Volatility - ${fundName}`, true, {
      volatilityCount: historicalAnalysis.volatility.length,
      volatility: historicalAnalysis.volatility.map(v => ({ indicator: v.indicator, riskLevel: v.riskLevel })),
    });
    
    // Test volatility structure
    for (const volatility of historicalAnalysis.volatility) {
      const hasRequiredFields = volatility.indicator && 
                               typeof volatility.volatility === 'number' &&
                               volatility.riskLevel;
      
      logResult(`Volatility Structure - ${volatility.indicator} - ${fundName}`, hasRequiredFields);
    }
  } else {
    logResult(`Historical Volatility - ${fundName}`, false);
  }
}

/**
 * Test climate analysis
 */
async function testClimateAnalysis(climateAnalysis, fundName) {
  console.log(`  🌍 Testing climate analysis for ${fundName}...`);
  
  const requiredFields = ['carbonIntensity', 'climateRiskScore', 'transitionReadiness', 'greenRevenuePercentage'];
  const hasAllFields = requiredFields.every(field => typeof climateAnalysis[field] === 'number');
  
  logResult(`Climate Analysis - ${fundName}`, hasAllFields, {
    carbonIntensity: climateAnalysis.carbonIntensity,
    climateRiskScore: climateAnalysis.climateRiskScore,
    transitionReadiness: climateAnalysis.transitionReadiness,
    greenRevenuePercentage: climateAnalysis.greenRevenuePercentage,
  });
  
  // Test value ranges
  const validRanges = {
    carbonIntensity: { min: 0, max: 1000 },
    climateRiskScore: { min: 0, max: 10 },
    transitionReadiness: { min: 0, max: 1 },
    greenRevenuePercentage: { min: 0, max: 100 },
  };
  
  for (const [field, range] of Object.entries(validRanges)) {
    const value = climateAnalysis[field];
    const isValid = value >= range.min && value <= range.max;
    
    logResult(`Climate ${field} Range - ${fundName}`, isValid, {
      field,
      value,
      range,
    });
  }
}

/**
 * Test benchmark comparison
 */
async function testBenchmarkComparison(benchmarkComparison, fundName) {
  console.log(`  📊 Testing benchmark comparison for ${fundName}...`);
  
  // Test sector averages
  if (benchmarkComparison.sectorAverage && typeof benchmarkComparison.sectorAverage === 'object') {
    const sectorCount = Object.keys(benchmarkComparison.sectorAverage).length;
    logResult(`Sector Averages - ${fundName}`, sectorCount > 0, {
      sectorCount,
      sectors: Object.keys(benchmarkComparison.sectorAverage),
    });
  } else {
    logResult(`Sector Averages - ${fundName}`, false);
  }
  
  // Test peer comparison
  if (benchmarkComparison.peerComparison && typeof benchmarkComparison.peerComparison === 'object') {
    const peerCount = Object.keys(benchmarkComparison.peerComparison).length;
    logResult(`Peer Comparison - ${fundName}`, peerCount > 0, {
      peerCount,
      peers: Object.keys(benchmarkComparison.peerComparison),
    });
  } else {
    logResult(`Peer Comparison - ${fundName}`, false);
  }
  
  // Test gap analysis
  if (benchmarkComparison.gapAnalysis && Array.isArray(benchmarkComparison.gapAnalysis)) {
    logResult(`Gap Analysis - ${fundName}`, true, {
      gapCount: benchmarkComparison.gapAnalysis.length,
      gaps: benchmarkComparison.gapAnalysis.map(g => ({ indicator: g.indicator, gapPercentage: g.gapPercentage })),
    });
    
    // Test gap analysis structure
    for (const gap of benchmarkComparison.gapAnalysis) {
      const hasRequiredFields = gap.indicator && 
                               typeof gap.fundValue === 'number' &&
                               typeof gap.benchmarkValue === 'number' &&
                               typeof gap.gap === 'number' &&
                               typeof gap.gapPercentage === 'number';
      
      logResult(`Gap Structure - ${gap.indicator} - ${fundName}`, hasRequiredFields);
    }
  } else {
    logResult(`Gap Analysis - ${fundName}`, false);
  }
}

/**
 * Test data quality
 */
async function testDataQuality(dataQuality, fundName) {
  console.log(`  🔍 Testing data quality for ${fundName}...`);
  
  const requiredFields = ['msci', 'esgEnterprise', 'measurabl', 'overall'];
  const hasAllFields = requiredFields.every(field => typeof dataQuality[field] === 'number');
  
  logResult(`Data Quality Structure - ${fundName}`, hasAllFields, {
    msci: dataQuality.msci,
    esgEnterprise: dataQuality.esgEnterprise,
    measurabl: dataQuality.measurabl,
    overall: dataQuality.overall,
  });
  
  // Test quality scores are within valid range
  const qualityThreshold = 0.5;
  const overallQuality = dataQuality.overall;
  
  logResult(`Data Quality Score - ${fundName}`, overallQuality >= qualityThreshold, {
    overallQuality,
    threshold: qualityThreshold,
  });
  
  // Test MSCI data quality details
  if (dataQuality.msci && typeof dataQuality.msci === 'object') {
    const msciFields = ['coverage', 'freshness', 'confidence', 'lastUpdated'];
    const hasMSCIFields = msciFields.every(field => dataQuality.msci[field] !== undefined);
    
    logResult(`MSCI Data Quality Details - ${fundName}`, hasMSCIFields, {
      coverage: dataQuality.msci.coverage,
      freshness: dataQuality.msci.freshness,
      confidence: dataQuality.msci.confidence,
      lastUpdated: dataQuality.msci.lastUpdated,
    });
  }
}

/**
 * Test API error handling
 */
async function testErrorHandling() {
  console.log('\n🚨 Testing error handling...\n');
  
  // Test missing required fields
  try {
    await axios.post(`${TEST_CONFIG.baseUrl}/api/msci-pai-integration`, {
      // Missing fundData
      tenantId: TEST_CONFIG.tenantId,
      userId: TEST_CONFIG.userId,
    });
    logResult('Error Handling - Missing fundData', false, null, new Error('Should have returned 400 error'));
  } catch (error) {
    if (error.response && error.response.status === 400) {
      logResult('Error Handling - Missing fundData', true);
    } else {
      logResult('Error Handling - Missing fundData', false, null, error);
    }
  }
  
  // Test invalid fund data
  try {
    await axios.post(`${TEST_CONFIG.baseUrl}/api/msci-pai-integration`, {
      fundData: {
        // Missing ISIN
        name: 'Invalid Fund',
        manager: 'Invalid Manager',
        assets: 1000000,
        holdings: [],
      },
      tenantId: TEST_CONFIG.tenantId,
      userId: TEST_CONFIG.userId,
    });
    logResult('Error Handling - Missing ISIN', false, null, new Error('Should have returned 400 error'));
  } catch (error) {
    if (error.response && error.response.status === 400) {
      logResult('Error Handling - Missing ISIN', true);
    } else {
      logResult('Error Handling - Missing ISIN', false, null, error);
    }
  }
  
  // Test invalid HTTP method
  try {
    await axios.get(`${TEST_CONFIG.baseUrl}/api/msci-pai-integration`);
    logResult('Error Handling - Invalid HTTP Method', false, null, new Error('Should have returned 405 error'));
  } catch (error) {
    if (error.response && error.response.status === 405) {
      logResult('Error Handling - Invalid HTTP Method', true);
    } else {
      logResult('Error Handling - Invalid HTTP Method', false, null, error);
    }
  }
}

/**
 * Print test summary
 */
function printTestSummary() {
  console.log('\n📊 Test Summary');
  console.log('===============');
  console.log(`Total Tests: ${testResults.total}`);
  console.log(`Passed: ${testResults.passed}`);
  console.log(`Failed: ${testResults.failed}`);
  console.log(`Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(2)}%`);
  
  if (testResults.errors.length > 0) {
    console.log('\n❌ Errors:');
    testResults.errors.forEach(error => {
      console.log(`  - ${error.test}: ${error.error}`);
    });
  }
  
  if (testResults.details.length > 0) {
    console.log('\n📋 Test Details:');
    testResults.details.forEach(detail => {
      console.log(`  - ${detail.test}:`, JSON.stringify(detail.details, null, 2));
    });
  }
  
  console.log('\n🎯 MSCI PAI Integration Test Results:');
  if (testResults.failed === 0) {
    console.log('✅ All tests passed! MSCI PAI Integration is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Please review the errors above.');
  }
}

/**
 * Main test execution
 */
async function runTests() {
  console.log('🚀 Starting MSCI PAI Integration Test Suite');
  console.log('==========================================');
  console.log(`Base URL: ${TEST_CONFIG.baseUrl}`);
  console.log(`Tenant ID: ${TEST_CONFIG.tenantId}`);
  console.log(`User ID: ${TEST_CONFIG.userId}`);
  console.log(`Test Funds: ${TEST_CONFIG.testFunds.length}`);
  console.log(`PAI Indicators: ${PAI_INDICATORS.length}`);
  
  try {
    await testMSCIPAIIntegration();
    await testErrorHandling();
    printTestSummary();
  } catch (error) {
    console.error('❌ Test suite failed:', error.message);
    process.exit(1);
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests().catch(error => {
    console.error('❌ Test suite failed:', error);
    process.exit(1);
  });
}

module.exports = {
  runTests,
  testResults,
  TEST_CONFIG,
  PAI_INDICATORS,
};

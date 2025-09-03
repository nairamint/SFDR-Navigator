#!/usr/bin/env node

/**
 * MSCI Integration Test Suite
 * Tests MSCI ESG & Climate Historical Data API integration
 */

const axios = require('axios');

const TEST_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  tenantId: '550e8400-e29b-41d4-a716-446655440000',
  userId: '550e8400-e29b-41d4-a716-446655440001',
};

const testResults = { total: 0, passed: 0, failed: 0, errors: [] };

function logResult(testName, passed, error = null) {
  testResults.total++;
  if (passed) {
    testResults.passed++;
    console.log(`✅ ${testName}`);
  } else {
    testResults.failed++;
    console.log(`❌ ${testName}`);
    if (error) testResults.errors.push({ test: testName, error });
  }
}

async function makeRequest(endpoint, data = null) {
  try {
    const config = {
      method: data ? 'POST' : 'GET',
      url: `${TEST_CONFIG.baseUrl}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
        'X-Tenant-ID': TEST_CONFIG.tenantId,
        'X-User-ID': TEST_CONFIG.userId,
      },
    };
    if (data) config.data = data;
    
    const response = await axios(config);
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
}

async function testMSCIHealthCheck() {
  const result = await makeRequest('/api/msci/health');
  logResult('MSCI Health Check', result.success, result.success ? null : result.error);
}

async function testMSCIESGData() {
  const result = await makeRequest('/api/msci/esg/US0378331005');
  const passed = result.success && result.data && result.data.isin;
  logResult('MSCI ESG Data', passed, result.success ? null : result.error);
}

async function testEnhancedPAICalculation() {
  const testFund = {
    isin: 'LU1234567890',
    name: 'Test Fund',
    holdings: [{ isin: 'US0378331005', weight: 0.1 }]
  };
  const result = await makeRequest('/api/enhanced-pai/calculate', testFund);
  const passed = result.success && result.data && result.data.paiIndicators;
  logResult('Enhanced PAI Calculation', passed, result.success ? null : result.error);
}

async function runAllTests() {
  console.log('🚀 MSCI Integration Test Suite\n');
  
  await testMSCIHealthCheck();
  await testMSCIESGData();
  await testEnhancedPAICalculation();
  
  console.log(`\n📊 Results: ${testResults.passed}/${testResults.total} passed`);
  if (testResults.failed === 0) {
    console.log('✅ All tests passed!');
    process.exit(0);
  } else {
    console.log('❌ Some tests failed');
    process.exit(1);
  }
}

if (require.main === module) {
  runAllTests();
}

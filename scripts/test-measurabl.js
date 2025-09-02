/**
 * Measurabl API Integration Test Suite
 * 
 * Tests the Measurabl API integration with comprehensive validation
 * and error reporting for SFDR Navigator.
 */

const axios = require('axios');

// Configuration
const CONFIG = {
  baseUrl: 'http://localhost:3000/api',
  measurablUrl: 'https://measurabl.nayaone.com/core/v0/portfolios',
  sandpitKey: 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw',
  testTenantId: '550e8400-e29b-41d4-a716-446655440000',
  testUserId: '550e8400-e29b-41d4-a716-446655440001',
};

// Test results tracking
const testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  errors: [],
};

/**
 * Log test results
 */
function logTest(name, passed, error = null) {
  testResults.total++;
  if (passed) {
    testResults.passed++;
    console.log(`✅ ${name}`);
  } else {
    testResults.failed++;
    testResults.errors.push({ name, error });
    console.log(`❌ ${name}: ${error}`);
  }
}

/**
 * Test direct Measurabl API connectivity
 */
async function testDirectMeasurablAPI() {
  console.log('\n🔗 Testing Direct Measurabl API Connectivity...');
  
  try {
    const response = await axios.get(CONFIG.measurablUrl, {
      headers: {
        'sandpit-key': CONFIG.sandpitKey,
      },
      timeout: 10000,
    });

    console.log('📊 Direct API Response Status:', response.status);
    console.log('📊 Direct API Response Headers:', Object.keys(response.headers));
    console.log('📊 Direct API Response Data Type:', typeof response.data);
    console.log('📊 Direct API Response Data Length:', Array.isArray(response.data) ? response.data.length : 'Not an array');
    
    if (Array.isArray(response.data) && response.data.length > 0) {
      console.log('📊 Sample Portfolio:', JSON.stringify(response.data[0], null, 2));
    }

    logTest('Direct Measurabl API Connectivity', true);
    return response.data;
  } catch (error) {
    const errorMessage = `Status: ${error.response?.status}, Message: ${error.response?.data?.message || error.message}`;
    logTest('Direct Measurabl API Connectivity', false, errorMessage);
    return null;
  }
}

/**
 * Test SFDR Navigator Measurabl API endpoint
 */
async function testSFDRNavigatorAPI() {
  console.log('\n🚀 Testing SFDR Navigator Measurabl API...');

  // Test health check
  try {
    const healthResponse = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
      operation: 'healthCheck',
      tenantId: CONFIG.testTenantId,
      userId: CONFIG.testUserId,
    });

    console.log('🏥 Health Check Response:', JSON.stringify(healthResponse.data, null, 2));
    logTest('SFDR Navigator Health Check', healthResponse.data.success);
  } catch (error) {
    const errorMessage = `Status: ${error.response?.status}, Message: ${error.response?.data?.error || error.message}`;
    logTest('SFDR Navigator Health Check', false, errorMessage);
  }

  // Test get portfolios
  try {
    const portfoliosResponse = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
      operation: 'getPortfolios',
      limit: 5,
      offset: 0,
      tenantId: CONFIG.testTenantId,
      userId: CONFIG.testUserId,
    });

    console.log('📊 Get Portfolios Response:', JSON.stringify(portfoliosResponse.data, null, 2));
    logTest('SFDR Navigator Get Portfolios', portfoliosResponse.data.success);
  } catch (error) {
    const errorMessage = `Status: ${error.response?.status}, Message: ${error.response?.data?.error || error.message}`;
    logTest('SFDR Navigator Get Portfolios', false, errorMessage);
  }
}

/**
 * Test original Python code pattern
 */
async function testOriginalCodePattern() {
  console.log('\n🐍 Testing Original Python Code Pattern...');
  
  try {
    const response = await axios.request({
      method: 'GET',
      url: CONFIG.measurablUrl,
      headers: {
        'sandpit-key': CONFIG.sandpitKey,
      },
      data: {},
    });

    console.log('🐍 Original Pattern Response Status:', response.status);
    console.log('🐍 Original Pattern Response Data:', JSON.stringify(response.data, null, 2));
    
    logTest('Original Python Code Pattern', true);
  } catch (error) {
    const errorMessage = `Status: ${error.response?.status}, Message: ${error.response?.data?.message || error.message}`;
    logTest('Original Python Code Pattern', false, errorMessage);
  }
}

/**
 * Test error handling
 */
async function testErrorHandling() {
  console.log('\n⚠️ Testing Error Handling...');

  // Test invalid operation
  try {
    await axios.post(`${CONFIG.baseUrl}/measurabl`, {
      operation: 'invalidOperation',
      tenantId: CONFIG.testTenantId,
      userId: CONFIG.testUserId,
    });
    logTest('Invalid Operation Error Handling', false, 'Should have returned an error');
  } catch (error) {
    if (error.response?.status === 400) {
      logTest('Invalid Operation Error Handling', true);
    } else {
      logTest('Invalid Operation Error Handling', false, `Unexpected status: ${error.response?.status}`);
    }
  }

  // Test missing required fields
  try {
    await axios.post(`${CONFIG.baseUrl}/measurabl`, {
      operation: 'getPortfolios',
      // Missing tenantId and userId
    });
    logTest('Missing Required Fields Error Handling', false, 'Should have returned an error');
  } catch (error) {
    if (error.response?.status === 400) {
      logTest('Missing Required Fields Error Handling', true);
    } else {
      logTest('Missing Required Fields Error Handling', false, `Unexpected status: ${error.response?.status}`);
    }
  }
}

/**
 * Test different HTTP methods
 */
async function testHTTPMethods() {
  console.log('\n🌐 Testing HTTP Methods...');

  // Test GET method (should not be allowed)
  try {
    await axios.get(`${CONFIG.baseUrl}/measurabl`);
    logTest('GET Method Not Allowed', false, 'Should have returned 405');
  } catch (error) {
    if (error.response?.status === 405) {
      logTest('GET Method Not Allowed', true);
    } else {
      logTest('GET Method Not Allowed', false, `Unexpected status: ${error.response?.status}`);
    }
  }

  // Test OPTIONS method (should be allowed for CORS)
  try {
    const response = await axios.options(`${CONFIG.baseUrl}/measurabl`);
    logTest('OPTIONS Method Allowed', response.status === 200);
  } catch (error) {
    logTest('OPTIONS Method Allowed', false, `Status: ${error.response?.status}`);
  }
}

/**
 * Print test summary
 */
function printTestSummary() {
  console.log('\n📊 Test Summary');
  console.log('==============');
  console.log(`Total Tests: ${testResults.total}`);
  console.log(`Passed: ${testResults.passed}`);
  console.log(`Failed: ${testResults.failed}`);
  console.log(`Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`);

  if (testResults.errors.length > 0) {
    console.log('\n❌ Failed Tests:');
    testResults.errors.forEach(({ name, error }) => {
      console.log(`  - ${name}: ${error}`);
    });
  }

  console.log('\n🎯 Recommendations:');
  if (testResults.failed === 0) {
    console.log('✅ All tests passed! The Measurabl integration is working correctly.');
  } else {
    console.log('⚠️ Some tests failed. Please check the error messages above.');
    console.log('🔧 Common issues:');
    console.log('  - Ensure the development server is running (npm run dev)');
    console.log('  - Check if the sandpit key is valid and not expired');
    console.log('  - Verify the Measurabl API endpoint is accessible');
    console.log('  - Check network connectivity and firewall settings');
  }
}

/**
 * Main test execution
 */
async function runTests() {
  console.log('🧪 Measurabl API Integration Test Suite');
  console.log('=====================================');
  console.log(`Base URL: ${CONFIG.baseUrl}`);
  console.log(`Measurabl URL: ${CONFIG.measurablUrl}`);
  console.log(`Test Tenant ID: ${CONFIG.testTenantId}`);
  console.log(`Test User ID: ${CONFIG.testUserId}`);

  // Run all tests
  await testDirectMeasurablAPI();
  await testOriginalCodePattern();
  await testSFDRNavigatorAPI();
  await testErrorHandling();
  await testHTTPMethods();

  // Print summary
  printTestSummary();
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = {
  runTests,
  testResults,
};

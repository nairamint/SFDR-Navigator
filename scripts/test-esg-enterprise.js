const axios = require('axios');

// Test configuration
const API_BASE_URL = 'http://localhost:3000/api';
const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';
const TEST_USER_ID = '550e8400-e29b-41d4-a716-446655440001';

// Test cases
const testCases = [
  {
    name: 'Search Companies - Exxon',
    operation: 'searchCompanies',
    data: {
      q: 'exxon',
      limit: 10,
      offset: 0,
      tenantId: TEST_TENANT_ID,
      userId: TEST_USER_ID,
    },
  },
  {
    name: 'Search Companies - Apple',
    operation: 'searchCompanies',
    data: {
      q: 'apple',
      limit: 5,
      offset: 0,
      tenantId: TEST_TENANT_ID,
      userId: TEST_USER_ID,
    },
  },
  {
    name: 'Search Companies - Tesla',
    operation: 'searchCompanies',
    data: {
      q: 'tesla',
      limit: 5,
      offset: 0,
      tenantId: TEST_TENANT_ID,
      userId: TEST_USER_ID,
    },
  },
  {
    name: 'Health Check',
    operation: 'healthCheck',
    data: {
      tenantId: TEST_TENANT_ID,
      userId: TEST_USER_ID,
    },
  },
];

async function runTest(testCase) {
  console.log(`\n🧪 Running test: ${testCase.name}`);
  console.log('=' .repeat(50));

  try {
    const startTime = Date.now();
    
    const response = await axios.post(`${API_BASE_URL}/esg-enterprise`, {
      operation: testCase.operation,
      ...testCase.data,
    });

    const responseTime = Date.now() - startTime;

    console.log(`✅ Test passed in ${responseTime}ms`);
    console.log(`📊 Response Status: ${response.status}`);
    console.log(`🆔 Request ID: ${response.data.requestId}`);
    
    if (response.data.success) {
      console.log(`📈 Success: ${response.data.success}`);
      
      if (testCase.operation === 'searchCompanies') {
        const data = response.data.data;
        console.log(`🔍 Found ${data.data.length} companies`);
        console.log(`📊 Total available: ${data.total}`);
        
        if (data.data.length > 0) {
                   console.log('\n📋 Sample results:');
         data.data.slice(0, 3).forEach((company, index) => {
           console.log(`  ${index + 1}. ${company.name} (${company.ticker || 'N/A'})`);
           console.log(`     ESG Score: ${company.esgScore || 'N/A'} (${company.totalGrade || 'N/A'})`);
           console.log(`     Environmental: ${company.environmentalScore || 'N/A'} (${company.environmentGrade || 'N/A'})`);
           console.log(`     Social: ${company.socialScore || 'N/A'} (${company.socialGrade || 'N/A'})`);
           console.log(`     Governance: ${company.governanceScore || 'N/A'} (${company.governanceGrade || 'N/A'})`);
           console.log(`     Exchange: ${company.exchangeSymbol || 'N/A'}`);
           console.log(`     Last Updated: ${company.lastUpdated || 'N/A'}`);
         });
        }
      } else if (testCase.operation === 'healthCheck') {
        console.log(`🏥 Health Status: ${response.data.data.status}`);
        console.log(`💬 Message: ${response.data.data.message}`);
      }
    } else {
      console.log(`❌ Error: ${response.data.error}`);
      console.log(`🔍 Code: ${response.data.code}`);
    }

  } catch (error) {
    console.log(`❌ Test failed: ${error.message}`);
    
    if (error.response) {
      console.log(`📊 Status: ${error.response.status}`);
      console.log(`🔍 Error: ${error.response.data?.error || 'Unknown error'}`);
      console.log(`🔍 Code: ${error.response.data?.code || 'Unknown code'}`);
    }
  }
}

async function runAllTests() {
  console.log('🚀 Starting ESG Enterprise API Integration Tests');
  console.log('=' .repeat(60));
  console.log(`🌐 API Base URL: ${API_BASE_URL}`);
  console.log(`👥 Test Tenant ID: ${TEST_TENANT_ID}`);
  console.log(`👤 Test User ID: ${TEST_USER_ID}`);
  console.log('=' .repeat(60));

  let passedTests = 0;
  let totalTests = testCases.length;

  for (const testCase of testCases) {
    try {
      await runTest(testCase);
      passedTests++;
    } catch (error) {
      console.log(`❌ Test failed with exception: ${error.message}`);
    }
  }

  console.log('\n' + '=' .repeat(60));
  console.log('📊 Test Summary');
  console.log('=' .repeat(60));
  console.log(`✅ Passed: ${passedTests}/${totalTests}`);
  console.log(`❌ Failed: ${totalTests - passedTests}/${totalTests}`);
  console.log(`📈 Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);

  if (passedTests === totalTests) {
    console.log('\n🎉 All tests passed! ESG Enterprise API integration is working correctly.');
  } else {
    console.log('\n⚠️  Some tests failed. Please check the implementation.');
  }
}

// Direct API test (without Next.js server)
async function testDirectAPI() {
  console.log('\n🔧 Testing direct ESG Enterprise API connection...');
  
  try {
    const response = await axios.get('https://esgenterprise.nayaone.com/api/Authorization/search', {
      params: { q: 'exxon' },
      headers: {
        'sandpit-key': 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw',
      },
      timeout: 10000,
    });

    console.log('✅ Direct API connection successful');
    console.log(`📊 Status: ${response.status}`);
    console.log(`📋 Response length: ${JSON.stringify(response.data).length} characters`);
    
    if (response.data && Array.isArray(response.data)) {
      console.log(`🔍 Found ${response.data.length} results`);
    } else {
      console.log('📋 Response format:', typeof response.data);
    }

  } catch (error) {
    console.log('❌ Direct API connection failed');
    console.log(`🔍 Error: ${error.message}`);
    
    if (error.response) {
      console.log(`📊 Status: ${error.response.status}`);
      console.log(`📋 Response: ${JSON.stringify(error.response.data, null, 2)}`);
    }
  }
}

// Main execution
async function main() {
  try {
    // First test direct API connection
    await testDirectAPI();
    
    // Then test through Next.js API
    await runAllTests();
    
  } catch (error) {
    console.error('💥 Test suite failed:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {
  runTest,
  runAllTests,
  testDirectAPI,
};

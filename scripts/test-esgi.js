const axios = require('axios');

// Test configuration based on official API documentation
const ESGI_CONFIG = {
  baseUrl: 'https://esgi.nayaone.com',
  apiKey: 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw',
  timeout: 30000,
};

// Test parameters based on the provided example
const TEST_PARAMS = {
  lei: 'IWUQB36BXD6OWD6X4T14',
  dataPoint: 'market-annual-revenue',
  year: '2020',
  documentName: 'iwuqb36bxd6owd6x4t14_market-annual-revenue_2020.pdf'
};

// Test endpoints based on official API documentation
const TEST_ENDPOINTS = [
  {
    name: 'Evidence Document',
    method: 'GET',
    url: `/esgi-data-api/v1/sfdr/evidence/${TEST_PARAMS.lei}/${TEST_PARAMS.dataPoint}/${TEST_PARAMS.year}/${TEST_PARAMS.documentName}`,
    headers: { 'sandpit-key': ESGI_CONFIG.apiKey }
  },
  {
    name: 'Company Available Data',
    method: 'POST',
    url: '/esgi-data-api/v1/sfdr/company-available-data',
    headers: { 'sandpit-key': ESGI_CONFIG.apiKey },
    data: { lei: [TEST_PARAMS.lei] }
  },
  {
    name: 'Company Access Data',
    method: 'POST',
    url: '/esgi-data-api/v1/sfdr/company-access-data',
    headers: { 'sandpit-key': ESGI_CONFIG.apiKey },
    data: {
      data: [{
        lei: TEST_PARAMS.lei,
        returnEvidence: true,
        dataElements: [{
          name: 'market-annual-revenue',
          period: '2020'
        }]
      }]
    }
  }
];

async function testESGiConnection() {
  console.log('🔍 Testing ESGi API Connection...\n');

  try {
    // Create axios instance with configuration
    const axiosInstance = axios.create({
      baseURL: ESGI_CONFIG.baseUrl,
      timeout: ESGI_CONFIG.timeout,
      headers: {
        'Content-Type': 'application/json',
        'sandpit-key': ESGI_CONFIG.apiKey,
      },
    });

    console.log('📡 Making request to ESGi API...');
    console.log(`Base URL: ${ESGI_CONFIG.baseUrl}`);
    console.log(`API Key: ${ESGI_CONFIG.apiKey.substring(0, 10)}...`);
    console.log(`Test LEI: ${TEST_PARAMS.lei}\n`);

    // Test the evidence endpoint
    const evidenceUrl = `/esgi-data-api/v1/sfdr/evidence/${TEST_PARAMS.lei}/${TEST_PARAMS.dataPoint}/${TEST_PARAMS.year}/${TEST_PARAMS.documentName}`;
    const response = await axiosInstance.get(evidenceUrl);

    console.log('✅ ESGi API Connection Successful!');
    console.log(`Status: ${response.status}`);
    console.log(`Content-Type: ${response.headers['content-type']}`);
    console.log(`Response Type: ${typeof response.data}`);

    if (response.data && response.data.name) {
      console.log(`Document Name: ${response.data.name}`);
      console.log(`Content Type: ${response.data.contentType}`);
      console.log(`Document Size: ${response.data.document ? (response.data.document.length / 1024).toFixed(2) + ' KB' : 'N/A'}`);
    }

    return {
      success: true,
      status: response.status,
      contentType: response.headers['content-type'],
      data: response.data,
    };

  } catch (error) {
    console.error('❌ ESGi API Connection Failed!');
    console.error(`Error: ${error.message}`);
    
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error(`Status Text: ${error.response.statusText}`);
      console.error(`Response Data: ${JSON.stringify(error.response.data, null, 2)}`);
    } else if (error.request) {
      console.error('No response received from server');
    }

    return {
      success: false,
      error: error.message,
      status: error.response?.status,
      details: error.response?.data,
    };
  }
}

async function testESGiEndpoints() {
  console.log('\n🔍 Testing ESGi API Endpoints...\n');

  const axiosInstance = axios.create({
    baseURL: ESGI_CONFIG.baseUrl,
    timeout: ESGI_CONFIG.timeout,
    headers: {
      'Content-Type': 'application/json',
      'sandpit-key': ESGI_CONFIG.apiKey,
    },
  });

  const results = [];

  for (let i = 0; i < TEST_ENDPOINTS.length; i++) {
    const endpoint = TEST_ENDPOINTS[i];
    console.log(`Testing endpoint ${i + 1}/${TEST_ENDPOINTS.length}: ${endpoint.name}`);

    try {
      let response;
      if (endpoint.method === 'GET') {
        response = await axiosInstance.get(endpoint.url);
      } else if (endpoint.method === 'POST') {
        response = await axiosInstance.post(endpoint.url, endpoint.data);
      }

      console.log(`✅ Success: ${response.status} - ${response.headers['content-type'] || 'No content type'}`);
      results.push({
        name: endpoint.name,
        success: true,
        status: response.status,
        contentType: response.headers['content-type'],
        data: response.data,
      });
    } catch (error) {
      console.log(`❌ Failed: ${error.response?.status || 'No response'} - ${error.message}`);
      results.push({
        name: endpoint.name,
        success: false,
        status: error.response?.status,
        error: error.message,
        details: error.response?.data,
      });
    }
  }

  console.log('\n📊 Endpoints Test Results:');
  results.forEach((result, index) => {
    const status = result.success ? '✅' : '❌';
    console.log(`${status} ${index + 1}. ${result.name} - ${result.status || result.error}`);
  });

  return results;
}

async function testESGiWithOriginalCode() {
  console.log('\n🔄 Testing with Original Code Pattern...\n');

  try {
    // Test the original URL format but with correct authentication
    const url = "https://esgi.nayaone.com/evidence/IWUQB36BXD6OWD6X4T14/market-annual-revenue/2020/iwuqb36bxd6owd6x4t14_market-annual-revenue_2020.pdf";
    const headers = {
      'sandpit-key': 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw'
    };

    console.log('📡 Making request with original code pattern...');
    console.log(`URL: ${url}`);
    console.log(`Headers: sandpit-key=${headers['sandpit-key'].substring(0, 10)}...\n`);

    const response = await axios.request({
      method: "GET",
      url: url,
      headers: headers,
      timeout: ESGI_CONFIG.timeout,
    });

    console.log('✅ Original Code Pattern Test Successful!');
    console.log(`Status: ${response.status}`);
    console.log(`Content-Type: ${response.headers['content-type']}`);
    console.log(`Content-Length: ${response.headers['content-length']} bytes`);
    console.log(`Response length: ${response.data.length} characters`);

    return {
      success: true,
      status: response.status,
      contentType: response.headers['content-type'],
      contentLength: response.headers['content-length'],
      dataLength: response.data.length,
    };

  } catch (error) {
    console.error('❌ Original Code Pattern Test Failed!');
    console.error(`Error: ${error.message}`);
    
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error(`Status Text: ${error.response.statusText}`);
      console.error(`Response Data: ${JSON.stringify(error.response.data, null, 2)}`);
    }

    return {
      success: false,
      error: error.message,
      status: error.response?.status,
      details: error.response?.data,
    };
  }
}

async function testESGiHealthCheck() {
  console.log('\n🏥 Testing ESGi Health Check...\n');

  try {
    const axiosInstance = axios.create({
      baseURL: ESGI_CONFIG.baseUrl,
      timeout: ESGI_CONFIG.timeout,
      headers: {
        'Content-Type': 'application/json',
        'sandpit-key': ESGI_CONFIG.apiKey,
      },
    });

    // Test with company available data endpoint
    const testRequest = {
      lei: [TEST_PARAMS.lei],
    };

    const response = await axiosInstance.post('/esgi-data-api/v1/sfdr/company-available-data', testRequest);

    console.log('✅ ESGi Health Check Successful!');
    console.log(`Status: ${response.status}`);
    console.log(`Content-Type: ${response.headers['content-type']}`);
    console.log(`Response Data: ${JSON.stringify(response.data, null, 2)}`);

    return {
      success: true,
      status: response.status,
      contentType: response.headers['content-type'],
      data: response.data,
    };

  } catch (error) {
    console.error('❌ ESGi Health Check Failed!');
    console.error(`Error: ${error.message}`);
    
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error(`Status Text: ${error.response.statusText}`);
      console.error(`Response Data: ${JSON.stringify(error.response.data, null, 2)}`);
    }

    return {
      success: false,
      error: error.message,
      status: error.response?.status,
      details: error.response?.data,
    };
  }
}

async function runAllTests() {
  console.log('🚀 Starting ESGi API Integration Tests\n');
  console.log('=' .repeat(60));

  const results = {
    connection: await testESGiConnection(),
    endpoints: await testESGiEndpoints(),
    healthCheck: await testESGiHealthCheck(),
    originalCode: await testESGiWithOriginalCode(),
  };

  console.log('\n' + '=' .repeat(60));
  console.log('📊 Test Results Summary:');
  console.log('=' .repeat(60));

  console.log(`Connection Test: ${results.connection.success ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`Endpoints Test: ${results.endpoints.some(r => r.success) ? '✅ SOME WORKING' : '❌ ALL FAILED'}`);
  console.log(`Health Check: ${results.healthCheck.success ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`Original Code: ${results.originalCode.success ? '✅ PASSED' : '❌ FAILED'}`);

  const allPassed = results.connection.success && results.healthCheck.success && results.originalCode.success;
  
  console.log('\n' + '=' .repeat(60));
  if (allPassed) {
    console.log('🎉 All tests passed! ESGi integration is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Please check the error messages above.');
  }
  console.log('=' .repeat(60));

  return results;
}

// Run the tests if this script is executed directly
if (require.main === module) {
  runAllTests()
    .then((results) => {
      process.exit(results.connection.success && results.healthCheck.success && results.originalCode.success ? 0 : 1);
    })
    .catch((error) => {
      console.error('Test execution failed:', error);
      process.exit(1);
    });
}

module.exports = {
  testESGiConnection,
  testESGiEndpoints,
  testESGiHealthCheck,
  testESGiWithOriginalCode,
  runAllTests,
};

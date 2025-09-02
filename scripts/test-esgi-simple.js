const axios = require('axios');

/**
 * Simple ESGi API Test
 * 
 * This script replicates the exact code provided by the user
 * to test the ESGi API connection.
 */

async function testESGiSimple() {
  console.log('🚀 Testing ESGi API with Original Code\n');
  console.log('=' .repeat(60));

  try {
    const url = "https://esgi.nayaone.com/evidence/IWUQB36BXD6OWD6X4T14/market-annual-revenue/2020/iwuqb36bxd6owd6x4t14_market-annual-revenue_2020.pdf";
    const payload = {};
    const headers = {
      'sandpit-key': 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw'
    };

    console.log('📡 Making request to ESGi API...');
    console.log(`URL: ${url}`);
    console.log(`Headers: sandpit-key=${headers['sandpit-key'].substring(0, 10)}...`);
    console.log(`Payload: ${JSON.stringify(payload)}\n`);

    const response = await axios.request({
      method: "GET",
      url: url,
      headers: headers,
      timeout: 30000,
    });

    console.log('✅ ESGi API Request Successful!');
    console.log(`Status: ${response.status}`);
    console.log(`Status Text: ${response.statusText}`);
    console.log(`Content-Type: ${response.headers['content-type']}`);
    console.log(`Content-Length: ${response.headers['content-length']} bytes`);
    console.log(`Response Type: ${typeof response.data}`);
    console.log(`Response Length: ${response.data.length} characters`);

    // Check if response contains PDF content
    if (response.headers['content-type']?.includes('pdf') || 
        response.headers['content-type']?.includes('application/octet-stream')) {
      console.log('📄 PDF document received successfully');
      console.log(`Document size: ${(response.data.length / 1024).toFixed(2)} KB`);
    } else {
      console.log('📄 Response received (may not be PDF)');
      console.log(`Response preview: ${response.data.substring(0, 200)}...`);
    }

    return {
      success: true,
      status: response.status,
      contentType: response.headers['content-type'],
      contentLength: response.headers['content-length'],
      dataLength: response.data.length,
    };

  } catch (error) {
    console.error('❌ ESGi API Request Failed!');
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

// Test different URL variations
async function testESGiVariations() {
  console.log('\n🔍 Testing Different URL Variations\n');
  console.log('=' .repeat(60));

  const baseUrl = 'https://esgi.nayaone.com';
  const headers = {
    'sandpit-key': 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw'
  };

  const testUrls = [
    '/evidence/IWUQB36BXD6OWD6X4T14/market-annual-revenue/2020/iwuqb36bxd6owd6x4t14_market-annual-revenue_2020.pdf',
    '/esgi-data-api/v1/sfdr/evidence/IWUQB36BXD6OWD6X4T14/market-annual-revenue/2020/iwuqb36bxd6owd6x4t14_market-annual-revenue_2020.pdf',
    '/esgi-data-api/v1/sfdr/evidence/IWUQB36BXD6OWD6X4T14/market-annual-revenue/2020/',
    '/esgi-data-api/v1/sfdr/company-available-data',
    '/esgi-data-api/v1/sfdr/company-access-data',
    '/',
  ];

  const results = [];

  for (let i = 0; i < testUrls.length; i++) {
    const testUrl = testUrls[i];
    const fullUrl = `${baseUrl}${testUrl}`;
    
    console.log(`Testing ${i + 1}/${testUrls.length}: ${testUrl}`);

    try {
      let response;
      if (testUrl.includes('company-available-data')) {
        response = await axios.post(fullUrl, { lei: ['IWUQB36BXD6OWD6X4T14'] }, { headers });
      } else if (testUrl.includes('company-access-data')) {
        response = await axios.post(fullUrl, {
          data: [{
            lei: 'IWUQB36BXD6OWD6X4T14',
            returnEvidence: true,
            dataElements: [{ name: 'market-annual-revenue', period: '2020' }]
          }]
        }, { headers });
      } else {
        response = await axios.get(fullUrl, { headers });
      }

      console.log(`✅ Success: ${response.status} - ${response.headers['content-type'] || 'No content type'}`);
      results.push({
        url: testUrl,
        success: true,
        status: response.status,
        contentType: response.headers['content-type'],
      });
    } catch (error) {
      console.log(`❌ Failed: ${error.response?.status || 'No response'} - ${error.message}`);
      results.push({
        url: testUrl,
        success: false,
        status: error.response?.status,
        error: error.message,
      });
    }
  }

  console.log('\n📊 URL Variations Test Results:');
  results.forEach((result, index) => {
    const status = result.success ? '✅' : '❌';
    console.log(`${status} ${index + 1}. ${result.url} - ${result.status || result.error}`);
  });

  return results;
}

// Run the tests
async function runTests() {
  const simpleResult = await testESGiSimple();
  const variationsResult = await testESGiVariations();

  console.log('\n' + '=' .repeat(60));
  console.log('📊 Final Test Results:');
  console.log('=' .repeat(60));
  console.log(`Simple Test: ${simpleResult.success ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`Variations Test: ${variationsResult.some(r => r.success) ? '✅ SOME WORKING' : '❌ ALL FAILED'}`);
  console.log('=' .repeat(60));

  return { simpleResult, variationsResult };
}

// Run if this script is executed directly
if (require.main === module) {
  runTests()
    .then((results) => {
      process.exit(results.simpleResult.success ? 0 : 1);
    })
    .catch((error) => {
      console.error('Test execution failed:', error);
      process.exit(1);
    });
}

module.exports = {
  testESGiSimple,
  testESGiVariations,
  runTests,
};

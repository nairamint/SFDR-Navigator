const axios = require('axios');

/**
 * ESG Enterprise API Integration Example
 * 
 * This script demonstrates how to use the ESG Enterprise API integration
 * with the NayaOne sandpit environment.
 */

// Configuration
const ESG_ENTERPRISE_CONFIG = {
  baseUrl: 'https://esgenterprise.nayaone.com/api',
  sandpitKey: 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw',
  timeout: 30000,
};

// Example 1: Direct API call (as provided by user)
async function directAPICall() {
  console.log('🔧 Example 1: Direct API Call');
  console.log('=' .repeat(50));

  try {
    const url = "https://esgenterprise.nayaone.com/api/Authorization/search?q=exxon";
    const payload = {};
    const headers = {
      'sandpit-key': 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw'
    };

    const response = await axios.get(url, {
      headers,
      timeout: 10000,
    });

    console.log('✅ Direct API call successful');
    console.log(`📊 Status: ${response.status}`);
    console.log(`📋 Response length: ${JSON.stringify(response.data).length} characters`);
    
    if (response.data && Array.isArray(response.data)) {
      console.log(`🔍 Found ${response.data.length} results for "exxon"`);
      
      if (response.data.length > 0) {
        console.log('\n📋 Sample result:');
        console.log(JSON.stringify(response.data[0], null, 2));
      }
    } else {
      console.log('📋 Response format:', typeof response.data);
      console.log('📋 Response preview:', JSON.stringify(response.data).substring(0, 500) + '...');
    }

  } catch (error) {
    console.log('❌ Direct API call failed');
    console.log(`🔍 Error: ${error.message}`);
    
    if (error.response) {
      console.log(`📊 Status: ${error.response.status}`);
      console.log(`📋 Response: ${JSON.stringify(error.response.data, null, 2)}`);
    }
  }
}

// Example 2: Using the integrated service
async function integratedServiceCall() {
  console.log('\n🔧 Example 2: Integrated Service Call');
  console.log('=' .repeat(50));

  try {
    const response = await axios.post('http://localhost:3000/api/esg-enterprise', {
      operation: 'searchCompanies',
      q: 'exxon',
      limit: 10,
      offset: 0,
      tenantId: '550e8400-e29b-41d4-a716-446655440000',
      userId: '550e8400-e29b-41d4-a716-446655440001',
    });

    console.log('✅ Integrated service call successful');
    console.log(`📊 Status: ${response.status}`);
    console.log(`🆔 Request ID: ${response.data.requestId}`);
    
    if (response.data.success) {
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
    } else {
      console.log(`❌ Error: ${response.data.error}`);
    }

  } catch (error) {
    console.log('❌ Integrated service call failed');
    console.log(`🔍 Error: ${error.message}`);
    
    if (error.response) {
      console.log(`📊 Status: ${error.response.status}`);
      console.log(`📋 Response: ${JSON.stringify(error.response.data, null, 2)}`);
    }
  }
}

// Example 3: Search multiple companies
async function searchMultipleCompanies() {
  console.log('\n🔧 Example 3: Search Multiple Companies');
  console.log('=' .repeat(50));

  const companies = ['apple', 'tesla', 'microsoft', 'google'];

  for (const company of companies) {
    try {
      console.log(`\n🔍 Searching for: ${company}`);
      
      const response = await axios.get(`${ESG_ENTERPRISE_CONFIG.baseUrl}/Authorization/search`, {
        params: { q: company, limit: 3 },
        headers: {
          'sandpit-key': ESG_ENTERPRISE_CONFIG.sandpitKey,
        },
        timeout: 10000,
      });

      if (response.data && Array.isArray(response.data)) {
        console.log(`✅ Found ${response.data.length} results`);
        
        if (response.data.length > 0) {
          const firstResult = response.data[0];
          console.log(`   Top result: ${firstResult.name || firstResult.companyName || 'Unknown'}`);
        }
      } else {
        console.log('⚠️  No results found');
      }

    } catch (error) {
      console.log(`❌ Search failed for ${company}: ${error.message}`);
    }
  }
}

// Example 4: Health check
async function healthCheck() {
  console.log('\n🔧 Example 4: Health Check');
  console.log('=' .repeat(50));

  try {
    const response = await axios.post('http://localhost:3000/api/esg-enterprise', {
      operation: 'healthCheck',
      tenantId: '550e8400-e29b-41d4-a716-446655440000',
      userId: '550e8400-e29b-41d4-a716-446655440001',
    });

    if (response.data.success) {
      console.log('✅ Health check successful');
      console.log(`🏥 Status: ${response.data.data.status}`);
      console.log(`💬 Message: ${response.data.data.message}`);
    } else {
      console.log(`❌ Health check failed: ${response.data.error}`);
    }

  } catch (error) {
    console.log('❌ Health check failed');
    console.log(`🔍 Error: ${error.message}`);
  }
}

// Main execution
async function main() {
  console.log('🚀 ESG Enterprise API Integration Examples');
  console.log('=' .repeat(60));
  console.log(`🌐 Base URL: ${ESG_ENTERPRISE_CONFIG.baseUrl}`);
  console.log(`🔑 Sandpit Key: ${ESG_ENTERPRISE_CONFIG.sandpitKey.substring(0, 10)}...`);
  console.log('=' .repeat(60));

  try {
    // Run examples
    await directAPICall();
    await integratedServiceCall();
    await searchMultipleCompanies();
    await healthCheck();

    console.log('\n' + '=' .repeat(60));
    console.log('✅ All examples completed successfully!');
    console.log('=' .repeat(60));

  } catch (error) {
    console.error('💥 Examples failed:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {
  directAPICall,
  integratedServiceCall,
  searchMultipleCompanies,
  healthCheck,
};

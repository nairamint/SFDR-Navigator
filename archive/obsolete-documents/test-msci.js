const { v4: uuidv4 } = require('uuid');

// Test configuration
const TEST_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  tenantId: '550e8400-e29b-41d4-a716-446655440000', // Test tenant ID
  userId: '550e8400-e29b-41d4-a716-446655440001',   // Test user ID
  testIsins: [
    'US0378331005', // Apple Inc.
    'US88160R1014', // Tesla Inc.
    'US02079K3059', // Alphabet Inc.
    'US30303M1027', // Meta Platforms Inc.
    'US5949181045', // Microsoft Corporation
  ],
};

// Test data for MSCI API operations
const TEST_DATA = {
  // Sample ESG data for testing
  sampleESGData: {
    isin: 'US0378331005',
    esgScore: 7.2,
    esgRating: 'A',
    esgCategory: 'Leader',
    climateScore: 6.8,
    climateRating: 'A',
    governanceScore: 8.1,
    governanceRating: 'A',
    socialScore: 6.5,
    socialRating: 'BBB',
    controversyScore: 2.3,
    controversyRating: 'Low',
    lastUpdated: new Date().toISOString(),
    dataSource: 'MSCI',
  },

  // Sample PAI indicators for SFDR compliance
  samplePAIIndicators: {
    greenhouse_gas_emissions: {
      scope_1: 1250000, // tonnes CO2 equivalent
      scope_2: 850000,
      scope_3: 45000000,
      intensity: 0.85, // tonnes CO2 equivalent per million EUR revenue
    },
    carbon_footprint: 0.92, // tonnes CO2 equivalent per million EUR invested
    fossil_fuel_exposure: 0.15, // percentage of revenue from fossil fuels
    energy_efficiency: 0.78, // energy efficiency score
    renewable_energy: 0.45, // percentage of renewable energy use
    biodiversity_impact: 0.32, // biodiversity impact score
    water_management: 0.67, // water management score
    waste_management: 0.73, // waste management score
    social_issues: {
      labor_rights: 0.81,
      human_rights: 0.76,
      community_relations: 0.69,
    },
    governance_issues: {
      board_independence: 0.88,
      executive_compensation: 0.72,
      business_ethics: 0.85,
    },
  },

  // Sample EU Taxonomy alignment data
  sampleTaxonomyAlignment: {
    climate_mitigation: {
      alignment_percentage: 0.23, // 23% aligned with climate mitigation objectives
      eligible_activities: [
        {
          activity: 'Renewable energy generation',
          alignment: 0.15,
          revenue_share: 0.12,
        },
        {
          activity: 'Energy efficiency improvements',
          alignment: 0.08,
          revenue_share: 0.11,
        },
      ],
    },
    climate_adaptation: {
      alignment_percentage: 0.18,
      eligible_activities: [
        {
          activity: 'Climate adaptation infrastructure',
          alignment: 0.18,
          revenue_share: 0.18,
        },
      ],
    },
    sustainable_use_of_water: {
      alignment_percentage: 0.12,
      eligible_activities: [],
    },
    circular_economy: {
      alignment_percentage: 0.08,
      eligible_activities: [],
    },
    pollution_prevention: {
      alignment_percentage: 0.05,
      eligible_activities: [],
    },
    biodiversity_protection: {
      alignment_percentage: 0.03,
      eligible_activities: [],
    },
    total_alignment: 0.69, // 69% total taxonomy alignment
  },
};

/**
 * Make API request to MSCI endpoint
 */
async function makeMSCIRequest(operation, data) {
  const response = await fetch(`${TEST_CONFIG.baseUrl}/api/msci`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      operation,
      ...data,
      tenantId: TEST_CONFIG.tenantId,
      userId: TEST_CONFIG.userId,
    }),
  });

  const result = await response.json();
  
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} - ${result.error}`);
  }

  return result;
}

/**
 * Test MSCI ESG data retrieval
 */
async function testGetESGData() {
  console.log('\n🧪 Testing MSCI ESG Data Retrieval...');
  
  try {
    const result = await makeMSCIRequest('getESGData', {
      isin: TEST_DATA.sampleESGData.isin,
    });

    console.log('✅ ESG Data retrieved successfully');
    console.log('📊 ESG Score:', result.data.esgScore);
    console.log('🏆 ESG Rating:', result.data.esgRating);
    console.log('📈 Climate Score:', result.data.climateScore);
    console.log('⚖️ Governance Score:', result.data.governanceScore);
    console.log('🤝 Social Score:', result.data.socialScore);
    console.log('⚠️ Controversy Score:', result.data.controversyScore);
    console.log('🕒 Last Updated:', result.data.lastUpdated);
    console.log('⏱️ Response Time:', result.duration + 'ms');

    return true;
  } catch (error) {
    console.error('❌ ESG Data retrieval failed:', error.message);
    return false;
  }
}

/**
 * Test MSCI company search
 */
async function testSearchCompanies() {
  console.log('\n🔍 Testing MSCI Company Search...');
  
  try {
    const result = await makeMSCIRequest('searchCompanies', {
      companyName: 'Apple',
      limit: 5,
    });

    console.log('✅ Company search completed successfully');
    console.log('📋 Found companies:', result.data.length);
    
    result.data.forEach((company, index) => {
      console.log(`  ${index + 1}. ${company.isin} - ${company.esgRating} (${company.esgScore})`);
    });

    console.log('⏱️ Response Time:', result.duration + 'ms');
    return true;
  } catch (error) {
    console.error('❌ Company search failed:', error.message);
    return false;
  }
}

/**
 * Test PAI indicators retrieval
 */
async function testGetPAIIndicators() {
  console.log('\n📊 Testing MSCI PAI Indicators...');
  
  try {
    const result = await makeMSCIRequest('getPAIIndicators', {
      isin: TEST_DATA.sampleESGData.isin,
    });

    console.log('✅ PAI Indicators retrieved successfully');
    console.log('🌍 Carbon Footprint:', result.data.carbon_footprint);
    console.log('🔥 Fossil Fuel Exposure:', result.data.fossil_fuel_exposure);
    console.log('⚡ Energy Efficiency:', result.data.energy_efficiency);
    console.log('🌱 Renewable Energy:', result.data.renewable_energy);
    console.log('💧 Water Management:', result.data.water_management);
    console.log('♻️ Waste Management:', result.data.waste_management);
    console.log('⏱️ Response Time:', result.duration + 'ms');

    return true;
  } catch (error) {
    console.error('❌ PAI Indicators retrieval failed:', error.message);
    return false;
  }
}

/**
 * Test EU Taxonomy alignment
 */
async function testGetTaxonomyAlignment() {
  console.log('\n🌱 Testing MSCI EU Taxonomy Alignment...');
  
  try {
    const result = await makeMSCIRequest('getTaxonomyAlignment', {
      isin: TEST_DATA.sampleESGData.isin,
    });

    console.log('✅ Taxonomy alignment retrieved successfully');
    console.log('🎯 Total Alignment:', result.data.total_alignment + '%');
    console.log('🌍 Climate Mitigation:', result.data.climate_mitigation.alignment_percentage + '%');
    console.log('🛡️ Climate Adaptation:', result.data.climate_adaptation.alignment_percentage + '%');
    console.log('💧 Water Management:', result.data.sustainable_use_of_water.alignment_percentage + '%');
    console.log('♻️ Circular Economy:', result.data.circular_economy.alignment_percentage + '%');
    console.log('⏱️ Response Time:', result.duration + 'ms');

    return true;
  } catch (error) {
    console.error('❌ Taxonomy alignment retrieval failed:', error.message);
    return false;
  }
}

/**
 * Test bulk ESG data retrieval
 */
async function testBulkESGData() {
  console.log('\n📦 Testing MSCI Bulk ESG Data...');
  
  try {
    const result = await makeMSCIRequest('getBulkESGData', {
      isins: TEST_CONFIG.testIsins.slice(0, 3), // Test with first 3 ISINs
    });

    console.log('✅ Bulk ESG data retrieved successfully');
    console.log('📊 Retrieved data for', result.data.length, 'companies');
    
    result.data.forEach((company, index) => {
      console.log(`  ${index + 1}. ${company.isin}: ${company.esgRating} (${company.esgScore})`);
    });

    console.log('⏱️ Response Time:', result.duration + 'ms');
    return true;
  } catch (error) {
    console.error('❌ Bulk ESG data retrieval failed:', error.message);
    return false;
  }
}

/**
 * Test error handling
 */
async function testErrorHandling() {
  console.log('\n🚨 Testing Error Handling...');
  
  try {
    // Test with invalid ISIN
    await makeMSCIRequest('getESGData', {
      isin: 'INVALID_ISIN',
    });
    
    console.log('❌ Expected error for invalid ISIN but got success');
    return false;
  } catch (error) {
    console.log('✅ Properly handled invalid ISIN error');
  }

  try {
    // Test with missing required fields
    await makeMSCIRequest('getESGData', {
      // Missing ISIN
    });
    
    console.log('❌ Expected validation error but got success');
    return false;
  } catch (error) {
    console.log('✅ Properly handled validation error');
  }

  try {
    // Test with unsupported operation
    await makeMSCIRequest('unsupportedOperation', {
      isin: TEST_DATA.sampleESGData.isin,
    });
    
    console.log('❌ Expected unsupported operation error but got success');
    return false;
  } catch (error) {
    console.log('✅ Properly handled unsupported operation error');
  }

  return true;
}

/**
 * Test caching behavior
 */
async function testCaching() {
  console.log('\n💾 Testing Caching Behavior...');
  
  try {
    const isin = TEST_DATA.sampleESGData.isin;
    
    // First request
    console.log('📡 Making first request...');
    const firstResult = await makeMSCIRequest('getESGData', { isin });
    const firstDuration = firstResult.duration;
    
    // Second request (should be cached)
    console.log('📡 Making second request (should be cached)...');
    const secondResult = await makeMSCIRequest('getESGData', { isin });
    const secondDuration = secondResult.duration;
    
    console.log('✅ Caching test completed');
    console.log('⏱️ First request:', firstDuration + 'ms');
    console.log('⏱️ Second request:', secondDuration + 'ms');
    console.log('🚀 Speed improvement:', Math.round((firstDuration - secondDuration) / firstDuration * 100) + '%');
    
    return true;
  } catch (error) {
    console.error('❌ Caching test failed:', error.message);
    return false;
  }
}

/**
 * Run all tests
 */
async function runAllTests() {
  console.log('🚀 Starting MSCI API Integration Tests...');
  console.log('📍 Base URL:', TEST_CONFIG.baseUrl);
  console.log('🏢 Tenant ID:', TEST_CONFIG.tenantId);
  console.log('👤 User ID:', TEST_CONFIG.userId);
  
  const startTime = Date.now();
  const results = {
    esgData: false,
    searchCompanies: false,
    paiIndicators: false,
    taxonomyAlignment: false,
    bulkData: false,
    errorHandling: false,
    caching: false,
  };

  try {
    results.esgData = await testGetESGData();
    results.searchCompanies = await testSearchCompanies();
    results.paiIndicators = await testGetPAIIndicators();
    results.taxonomyAlignment = await testGetTaxonomyAlignment();
    results.bulkData = await testBulkESGData();
    results.errorHandling = await testErrorHandling();
    results.caching = await testCaching();
  } catch (error) {
    console.error('❌ Test execution failed:', error);
  }

  // Summary
  const totalTime = Date.now() - startTime;
  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.keys(results).length;
  
  console.log('\n📋 Test Summary');
  console.log('==============');
  console.log('✅ Passed:', passedTests);
  console.log('❌ Failed:', totalTests - passedTests);
  console.log('📊 Success Rate:', Math.round(passedTests / totalTests * 100) + '%');
  console.log('⏱️ Total Time:', totalTime + 'ms');
  
  console.log('\n📝 Detailed Results:');
  Object.entries(results).forEach(([test, passed]) => {
    console.log(`  ${passed ? '✅' : '❌'} ${test}`);
  });

  if (passedTests === totalTests) {
    console.log('\n🎉 All tests passed! MSCI API integration is working correctly.');
    process.exit(0);
  } else {
    console.log('\n⚠️ Some tests failed. Please check the implementation.');
    process.exit(1);
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  runAllTests().catch(error => {
    console.error('❌ Test runner failed:', error);
    process.exit(1);
  });
}

module.exports = {
  makeMSCIRequest,
  testGetESGData,
  testSearchCompanies,
  testGetPAIIndicators,
  testGetTaxonomyAlignment,
  testBulkESGData,
  testErrorHandling,
  testCaching,
  runAllTests,
  TEST_CONFIG,
  TEST_DATA,
};

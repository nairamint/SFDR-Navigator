/**
 * Measurabl API Integration Example
 * 
 * Demonstrates how to use the Measurabl API integration with SFDR Navigator
 * for portfolio data retrieval and SFDR compliance.
 */

const axios = require('axios');

// Configuration
const CONFIG = {
  baseUrl: 'http://localhost:3000/api',
  testTenantId: '550e8400-e29b-41d4-a716-446655440000',
  testUserId: '550e8400-e29b-41d4-a716-446655440001',
};

/**
 * Example 1: Basic portfolio retrieval
 */
async function exampleBasicPortfolioRetrieval() {
  console.log('\n📊 Example 1: Basic Portfolio Retrieval');
  console.log('=====================================');

  try {
    const response = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
      operation: 'getPortfolios',
      limit: 10,
      offset: 0,
      tenantId: CONFIG.testTenantId,
      userId: CONFIG.testUserId,
    });

    console.log('✅ Success! Retrieved portfolios:');
    console.log(`Total portfolios: ${response.data.data.total}`);
    
    response.data.data.data.forEach((portfolio, index) => {
      console.log(`${index + 1}. ${portfolio.name} (ID: ${portfolio.id})`);
      if (portfolio.description) {
        console.log(`   Description: ${portfolio.description}`);
      }
      if (portfolio.type) {
        console.log(`   Type: ${portfolio.type}`);
      }
      console.log('');
    });

    return response.data.data.data;
  } catch (error) {
    console.log('❌ Error retrieving portfolios:');
    console.log(`Status: ${error.response?.status}`);
    console.log(`Message: ${error.response?.data?.error || error.message}`);
    return null;
  }
}

/**
 * Example 2: SFDR Navigator integration with error handling
 */
async function exampleSFDRNavigatorIntegration() {
  console.log('\n🚀 Example 2: SFDR Navigator Integration');
  console.log('=====================================');

  try {
    // Step 1: Health check
    console.log('🏥 Checking API health...');
    const healthResponse = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
      operation: 'healthCheck',
      tenantId: CONFIG.testTenantId,
      userId: CONFIG.testUserId,
    });

    if (healthResponse.data.success) {
      console.log('✅ API is healthy');
      console.log(`Status: ${healthResponse.data.data.status}`);
      console.log(`Response time: ${healthResponse.data.metadata.executionTime}ms`);
    } else {
      console.log('⚠️ API health check failed');
      return;
    }

    // Step 2: Get portfolios for SFDR analysis
    console.log('\n📊 Retrieving portfolios for SFDR analysis...');
    const portfoliosResponse = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
      operation: 'getPortfolios',
      limit: 5,
      offset: 0,
      filters: {
        // Add any specific filters for SFDR compliance
        status: 'active',
      },
      tenantId: CONFIG.testTenantId,
      userId: CONFIG.testUserId,
    });

    if (portfoliosResponse.data.success) {
      console.log('✅ Retrieved portfolios for SFDR analysis');
      console.log(`Total portfolios: ${portfoliosResponse.data.data.total}`);
      
      // Step 3: Process each portfolio for SFDR compliance
      const portfolios = portfoliosResponse.data.data.data;
      for (const portfolio of portfolios) {
        console.log(`\n🔍 Analyzing portfolio: ${portfolio.name}`);
        
        // Example SFDR compliance checks
        const sfdrAnalysis = await analyzePortfolioForSFDR(portfolio);
        console.log(`SFDR Compliance Score: ${sfdrAnalysis.complianceScore}%`);
        console.log(`PAI Indicators: ${sfdrAnalysis.paiIndicators.length} found`);
        console.log(`Taxonomy Alignment: ${sfdrAnalysis.taxonomyAlignment}%`);
      }
    }

  } catch (error) {
    console.log('❌ Error in SFDR Navigator integration:');
    console.log(`Status: ${error.response?.status}`);
    console.log(`Message: ${error.response?.data?.error || error.message}`);
    
    // Example retry logic
    if (error.response?.status === 429) {
      console.log('🔄 Rate limited, implementing retry logic...');
      await retryWithBackoff(() => exampleSFDRNavigatorIntegration(), 3);
    }
  }
}

/**
 * Example 3: Advanced usage with retry logic
 */
async function exampleAdvancedUsage() {
  console.log('\n⚡ Example 3: Advanced Usage with Retry Logic');
  console.log('==========================================');

  const retryConfig = {
    maxRetries: 3,
    baseDelay: 1000,
    maxDelay: 10000,
  };

  try {
    const result = await retryWithBackoff(
      async () => {
        const response = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
          operation: 'getPortfolios',
          limit: 20,
          offset: 0,
          tenantId: CONFIG.testTenantId,
          userId: CONFIG.testUserId,
        });
        return response.data;
      },
      retryConfig.maxRetries,
      retryConfig.baseDelay,
      retryConfig.maxDelay
    );

    console.log('✅ Success with retry logic!');
    console.log(`Retrieved ${result.data.total} portfolios`);
    
    // Process portfolios in batches
    const batchSize = 5;
    const portfolios = result.data.data;
    
    for (let i = 0; i < portfolios.length; i += batchSize) {
      const batch = portfolios.slice(i, i + batchSize);
      console.log(`\n📦 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(portfolios.length / batchSize)}`);
      
      await Promise.all(batch.map(async (portfolio) => {
        try {
          const detailedPortfolio = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
            operation: 'getPortfolio',
            portfolioId: portfolio.id,
            tenantId: CONFIG.testTenantId,
            userId: CONFIG.testUserId,
          });
          
          console.log(`✅ ${portfolio.name}: ${detailedPortfolio.data.data.metrics ? 'Has metrics' : 'No metrics'}`);
        } catch (error) {
          console.log(`❌ ${portfolio.name}: Failed to get details`);
        }
      }));
    }

  } catch (error) {
    console.log('❌ All retry attempts failed:');
    console.log(`Final error: ${error.message}`);
  }
}

/**
 * Mock SFDR analysis function
 */
async function analyzePortfolioForSFDR(portfolio) {
  // This would integrate with the actual SFDR Navigator services
  return {
    complianceScore: Math.floor(Math.random() * 40) + 60, // 60-100%
    paiIndicators: ['GHG emissions', 'Carbon footprint', 'Water consumption'],
    taxonomyAlignment: Math.floor(Math.random() * 30) + 70, // 70-100%
    recommendations: [
      'Improve data collection for Scope 3 emissions',
      'Enhance biodiversity impact assessment',
      'Strengthen governance oversight'
    ]
  };
}

/**
 * Retry function with exponential backoff
 */
async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000, maxDelay = 10000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries) {
        throw error;
      }
      
      const delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay);
      console.log(`🔄 Attempt ${attempt} failed, retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

/**
 * Example 4: Error handling and fallback strategies
 */
async function exampleErrorHandling() {
  console.log('\n🛡️ Example 4: Error Handling and Fallback Strategies');
  console.log('==================================================');

  try {
    // Try to get portfolios
    const response = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
      operation: 'getPortfolios',
      limit: 10,
      offset: 0,
      tenantId: CONFIG.testTenantId,
      userId: CONFIG.testUserId,
    });

    console.log('✅ Successfully retrieved portfolios');
    return response.data.data.data;

  } catch (error) {
    console.log('❌ Error occurred, implementing fallback strategy...');
    
    // Fallback 1: Try with different parameters
    try {
      console.log('🔄 Fallback 1: Trying with reduced limit...');
      const fallbackResponse = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
        operation: 'getPortfolios',
        limit: 1,
        offset: 0,
        tenantId: CONFIG.testTenantId,
        userId: CONFIG.testUserId,
      });
      
      console.log('✅ Fallback 1 successful');
      return fallbackResponse.data.data.data;
      
    } catch (fallbackError) {
      console.log('❌ Fallback 1 failed, trying health check...');
      
      // Fallback 2: Health check
      try {
        const healthResponse = await axios.post(`${CONFIG.baseUrl}/measurabl`, {
          operation: 'healthCheck',
          tenantId: CONFIG.testTenantId,
          userId: CONFIG.testUserId,
        });
        
        console.log('✅ Health check successful, API is available');
        console.log('📋 Returning mock data for demonstration...');
        
        // Return mock data for demonstration
        return [
          {
            id: 'mock-portfolio-1',
            name: 'Mock Portfolio 1',
            description: 'Mock portfolio for demonstration purposes',
            type: 'mock',
            status: 'active',
            dataSource: 'Mock',
          }
        ];
        
      } catch (healthError) {
        console.log('❌ All fallback strategies failed');
        console.log('📋 Final error:', healthError.message);
        return [];
      }
    }
  }
}

/**
 * Main execution function
 */
async function runExamples() {
  console.log('🎯 Measurabl API Integration Examples');
  console.log('==================================');
  console.log(`Base URL: ${CONFIG.baseUrl}`);
  console.log(`Test Tenant ID: ${CONFIG.testTenantId}`);
  console.log(`Test User ID: ${CONFIG.testUserId}`);

  // Run all examples
  await exampleBasicPortfolioRetrieval();
  await exampleSFDRNavigatorIntegration();
  await exampleAdvancedUsage();
  await exampleErrorHandling();

  console.log('\n🎉 All examples completed!');
  console.log('\n📚 Next Steps:');
  console.log('1. Integrate with SFDR Navigator training pipeline');
  console.log('2. Connect with PAI calculation engine');
  console.log('3. Implement real-time portfolio monitoring');
  console.log('4. Add portfolio-specific SFDR compliance rules');
}

// Run examples if this file is executed directly
if (require.main === module) {
  runExamples().catch(console.error);
}

module.exports = {
  runExamples,
  exampleBasicPortfolioRetrieval,
  exampleSFDRNavigatorIntegration,
  exampleAdvancedUsage,
  exampleErrorHandling,
};

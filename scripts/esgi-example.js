const axios = require('axios');

/**
 * ESGi API Integration Example
 * 
 * This script demonstrates how to use the ESGi API integration
 * once the API connectivity issues are resolved.
 */

// Configuration
const ESGI_CONFIG = {
  baseUrl: 'https://esgi.nayaone.com',
  sandpitKey: 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw',
  timeout: 30000,
};

// Example evidence document
const EXAMPLE_EVIDENCE = {
  evidenceId: 'IWUQB36BXD6OWD6X4T14',
  category: 'market-annual-revenue',
  year: '2020',
  filename: 'iwuqb36bxd6owd6x4t14_market-annual-revenue_2020.pdf'
};

/**
 * Example 1: Get evidence document using the service pattern
 */
async function exampleGetEvidence() {
  console.log('📄 Example 1: Get Evidence Document\n');

  try {
    // This would be the actual service call once API is working
    const response = await axios.get(
      `${ESGI_CONFIG.baseUrl}/evidence/${EXAMPLE_EVIDENCE.evidenceId}/${EXAMPLE_EVIDENCE.category}/${EXAMPLE_EVIDENCE.year}/${EXAMPLE_EVIDENCE.filename}`,
      {
        headers: {
          'sandpit-key': ESGI_CONFIG.sandpitKey,
        },
        timeout: ESGI_CONFIG.timeout,
      }
    );

    console.log('✅ Evidence document retrieved successfully!');
    console.log(`Status: ${response.status}`);
    console.log(`Content-Type: ${response.headers['content-type']}`);
    console.log(`Content-Length: ${response.headers['content-length']} bytes`);
    console.log(`Document size: ${(response.data.length / 1024).toFixed(2)} KB`);

    return {
      success: true,
      data: response.data,
      metadata: {
        contentType: response.headers['content-type'],
        contentLength: response.headers['content-length'],
        lastModified: response.headers['last-modified'],
      }
    };

  } catch (error) {
    console.log('❌ API not available yet - this is expected during development');
    console.log(`Error: ${error.message}`);
    
    // Return mock data for demonstration
    return {
      success: false,
      error: error.message,
      mockData: {
        id: EXAMPLE_EVIDENCE.evidenceId,
        category: EXAMPLE_EVIDENCE.category,
        year: EXAMPLE_EVIDENCE.year,
        format: 'pdf',
        content: 'mock_pdf_content_base64_encoded',
        metadata: {
          contentType: 'application/pdf',
          contentLength: '123456',
          lastModified: new Date().toISOString(),
        },
        lastUpdated: new Date().toISOString(),
        dataSource: 'ESGi',
      }
    };
  }
}

/**
 * Example 2: Use the ESGi service in SFDR Navigator context
 */
async function exampleSFDRIntegration() {
  console.log('\n🔗 Example 2: SFDR Navigator Integration\n');

  // Mock tenant and user context
  const context = {
    tenantId: '550e8400-e29b-41d4-a716-446655440000',
    userId: '6ba7b810-9dad-11d1-80b4-00c04fd430c8'
  };

  try {
    // This would be the actual service call
    const evidence = await exampleGetEvidence();

    if (evidence.success) {
      console.log('✅ Evidence retrieved for SFDR compliance');
      
      // Example: Use in PAI calculations
      const paiData = {
        marketAnnualRevenue: {
          value: evidence.data,
          source: 'ESGi',
          confidence: 0.95,
          lastUpdated: evidence.metadata.lastModified
        }
      };

      console.log('📊 PAI Data prepared:');
      console.log(JSON.stringify(paiData, null, 2));

      // Example: Add to provenance chain
      const provenance = {
        source: 'ESGi',
        timestamp: evidence.metadata.lastModified,
        confidence: 0.95,
        dataQuality: 'high',
        methodology: 'ESGi Evidence Platform',
        evidenceId: EXAMPLE_EVIDENCE.evidenceId
      };

      console.log('🔍 Provenance chain updated:');
      console.log(JSON.stringify(provenance, null, 2));

    } else {
      console.log('⚠️  Using mock data for demonstration');
      console.log('📊 Mock PAI Data:');
      console.log(JSON.stringify({
        marketAnnualRevenue: {
          value: evidence.mockData.content,
          source: 'ESGi (Mock)',
          confidence: 0.95,
          lastUpdated: evidence.mockData.lastUpdated
        }
      }, null, 2));
    }

  } catch (error) {
    console.error('❌ Integration failed:', error.message);
  }
}

/**
 * Example 3: API endpoint usage
 */
async function exampleAPIEndpoint() {
  console.log('\n🌐 Example 3: API Endpoint Usage\n');

  const apiRequest = {
    operation: 'getEvidence',
    evidenceId: EXAMPLE_EVIDENCE.evidenceId,
    category: EXAMPLE_EVIDENCE.category,
    year: EXAMPLE_EVIDENCE.year,
    tenantId: '550e8400-e29b-41d4-a716-446655440000',
    userId: '6ba7b810-9dad-11d1-80b4-00c04fd430c8'
  };

  console.log('📤 API Request:');
  console.log(JSON.stringify(apiRequest, null, 2));

  try {
    // This would be the actual API call
    const response = await axios.post('http://localhost:3000/api/esgi', apiRequest, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: ESGI_CONFIG.timeout,
    });

    console.log('✅ API Response:');
    console.log(JSON.stringify(response.data, null, 2));

  } catch (error) {
    console.log('❌ API endpoint not available yet - this is expected during development');
    console.log(`Error: ${error.message}`);
    
    // Show expected response format
    console.log('📋 Expected API Response Format:');
    console.log(JSON.stringify({
      success: true,
      data: {
        id: EXAMPLE_EVIDENCE.evidenceId,
        url: `${ESGI_CONFIG.baseUrl}/evidence/${EXAMPLE_EVIDENCE.evidenceId}/${EXAMPLE_EVIDENCE.category}/${EXAMPLE_EVIDENCE.year}/${EXAMPLE_EVIDENCE.filename}`,
        category: EXAMPLE_EVIDENCE.category,
        year: EXAMPLE_EVIDENCE.year,
        format: 'pdf',
        content: 'base64_encoded_pdf_content',
        metadata: {
          contentType: 'application/pdf',
          contentLength: '123456',
          lastModified: new Date().toISOString(),
        },
        lastUpdated: new Date().toISOString(),
        dataSource: 'ESGi',
      },
      metadata: {
        requestId: 'uuid',
        operation: 'getEvidence',
        duration: 245,
        timestamp: new Date().toISOString(),
      },
    }, null, 2));
  }
}

/**
 * Example 4: Error handling and retry logic
 */
async function exampleErrorHandling() {
  console.log('\n🛡️ Example 4: Error Handling and Retry Logic\n');

  const maxRetries = 3;
  const retryDelay = 1000; // 1 second

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    console.log(`🔄 Attempt ${attempt}/${maxRetries}`);

    try {
      const evidence = await exampleGetEvidence();
      
      if (evidence.success) {
        console.log('✅ Success on attempt', attempt);
        return evidence;
      } else {
        throw new Error('API not available');
      }

    } catch (error) {
      console.log(`❌ Attempt ${attempt} failed: ${error.message}`);
      
      if (attempt < maxRetries) {
        console.log(`⏳ Waiting ${retryDelay}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      } else {
        console.log('💀 All retry attempts failed');
        throw error;
      }
    }
  }
}

/**
 * Main function to run all examples
 */
async function runExamples() {
  console.log('🚀 ESGi API Integration Examples\n');
  console.log('=' .repeat(60));

  try {
    await exampleGetEvidence();
    await exampleSFDRIntegration();
    await exampleAPIEndpoint();
    await exampleErrorHandling();

    console.log('\n' + '=' .repeat(60));
    console.log('✅ All examples completed successfully!');
    console.log('📝 Note: Some examples show mock data due to API connectivity issues');
    console.log('🔧 Once API issues are resolved, these examples will work with real data');
    console.log('=' .repeat(60));

  } catch (error) {
    console.error('\n❌ Examples failed:', error.message);
    process.exit(1);
  }
}

// Run examples if this script is executed directly
if (require.main === module) {
  runExamples();
}

module.exports = {
  exampleGetEvidence,
  exampleSFDRIntegration,
  exampleAPIEndpoint,
  exampleErrorHandling,
  runExamples,
};

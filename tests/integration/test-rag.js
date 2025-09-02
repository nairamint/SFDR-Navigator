const fetch = require('node-fetch');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:3000',
  tenantId: '550e8400-e29b-41d4-a716-446655440000',
  userId: '550e8400-e29b-41d4-a716-446655440001',
  testQueries: [
    {
      query: "What is the SFDR classification of this fund?",
      description: "Basic SFDR classification query"
    },
    {
      query: "Calculate the Principal Adverse Impact indicators for this fund",
      description: "PAI calculation query"
    },
    {
      query: "What environmental characteristics does this fund promote?",
      description: "Environmental characteristics query"
    },
    {
      query: "Provide evidence for Article 8 compliance",
      description: "Article 8 compliance evidence query"
    }
  ]
};

// Sample SFDR document content for testing
const SAMPLE_DOCUMENTS = [
  {
    id: 'doc-001',
    content: `SFDR Disclosure Statement

Fund Name: Amundi ESG Global Equity Fund
ISIN: FR0013412010
Manager: Amundi Asset Management

This fund promotes environmental and social characteristics as defined in Article 8 of the SFDR. The fund integrates ESG criteria into its investment process and excludes companies that do not meet minimum ESG standards.

Environmental Characteristics:
- Carbon footprint reduction of at least 30% compared to benchmark
- Investment in companies with strong environmental policies
- Exclusion of companies involved in fossil fuel extraction
- Support for renewable energy and clean technology

Social Characteristics:
- Respect for human rights and labor standards
- Gender diversity in leadership positions
- Community development initiatives
- Health and safety standards compliance

The fund applies a systematic ESG integration approach and engages with companies to improve their ESG practices.`,
    metadata: {
      source: 'amundi-esg-fund-prospectus.pdf',
      type: 'fund_document',
      isin: 'FR0013412010',
      tags: ['sfdr', 'fund', 'document', 'article8']
    }
  },
  {
    id: 'doc-002',
    content: `Principal Adverse Impact Indicators

Fund: Amundi ESG Global Equity Fund
Reporting Period: 2024

PAI 1: GHG emissions (Scope 1 + 2)
Value: 245.6 tCO2e/million EUR invested
Methodology: MSCI ESG Research methodology
Confidence: 0.92

PAI 2: GHG emissions (Scope 3)
Value: 1,234.8 tCO2e/million EUR invested
Methodology: MSCI ESG Research methodology
Confidence: 0.87

PAI 3: Carbon footprint
Value: 156.3 tCO2e/million EUR invested
Methodology: MSCI ESG Research methodology
Confidence: 0.94

PAI 4: GHG intensity of investee companies
Value: 0.89 tCO2e/million EUR revenue
Methodology: MSCI ESG Research methodology
Confidence: 0.91

PAI 5: Exposure to companies active in the fossil fuel sector
Value: 2.3% of portfolio
Methodology: MSCI ESG Research methodology
Confidence: 0.96

PAI 6: Share of non-renewable energy consumption and production
Value: 8.7% of portfolio
Methodology: MSCI ESG Research methodology
Confidence: 0.89

PAI 7: Energy consumption intensity per high impact climate sector
Value: 0.67 GJ/million EUR revenue
Methodology: MSCI ESG Research methodology
Confidence: 0.85

PAI 8: Activities negatively affecting biodiversity-sensitive areas
Value: 0.0% of portfolio
Methodology: MSCI ESG Research methodology
Confidence: 0.98

PAI 9: Emissions to water
Value: 12.3 kg/million EUR revenue
Methodology: MSCI ESG Research methodology
Confidence: 0.83

PAI 10: Hazardous waste and radioactive waste ratio
Value: 0.45 kg/million EUR revenue
Methodology: MSCI ESG Research methodology
Confidence: 0.86

PAI 11: Violations of UN Global Compact principles and Organisation for Economic Cooperation and Development (OECD) Guidelines for Multinational Enterprises
Value: 0 violations
Methodology: MSCI ESG Research methodology
Confidence: 0.99

PAI 12: Lack of processes and compliance mechanisms to monitor compliance with UN Global Compact principles and OECD Guidelines for Multinational Enterprises
Value: 0.0% of portfolio
Methodology: MSCI ESG Research methodology
Confidence: 0.97`,
    metadata: {
      source: 'amundi-pai-report-2024.pdf',
      type: 'fund_document',
      isin: 'FR0013412010',
      tags: ['sfdr', 'pai', 'indicators', '2024']
    }
  }
];

/**
 * Test the RAG pipeline
 */
async function testRAGPipeline() {
  console.log('🚀 Starting SFDR Navigator RAG Pipeline Test\n');

  try {
    // Step 1: Store test documents in vector database
    console.log('📄 Step 1: Storing test documents...');
    for (const doc of SAMPLE_DOCUMENTS) {
      await storeDocument(doc);
    }
    console.log('✅ Documents stored successfully\n');

    // Step 2: Test queries
    console.log('🔍 Step 2: Testing RAG queries...\n');
    
    for (const testQuery of TEST_CONFIG.testQueries) {
      console.log(`📝 Testing: ${testQuery.description}`);
      console.log(`Query: "${testQuery.query}"`);
      
      const startTime = Date.now();
      const response = await makeRAGRequest(testQuery.query);
      const duration = Date.now() - startTime;
      
      console.log(`⏱️  Response time: ${duration}ms`);
      console.log(`📊 Performance: ${JSON.stringify(response.data.performance, null, 2)}`);
      console.log(`🔍 Search results: ${response.data.searchResults.length} found`);
      console.log(`📋 Evidence: ${response.data.evidence.length} pieces`);
      console.log(`🤖 LLM Response: ${response.data.response.substring(0, 200)}...`);
      console.log('---\n');
      
      // Performance validation
      if (response.data.performance.searchTime > 200) {
        console.warn(`⚠️  Warning: Search time (${response.data.performance.searchTime}ms) exceeded 200ms target`);
      }
      
      if (response.data.performance.totalTime > 5000) {
        console.warn(`⚠️  Warning: Total time (${response.data.performance.totalTime}ms) exceeded 5s target`);
      }
    }

    console.log('✅ RAG pipeline test completed successfully!');

  } catch (error) {
    console.error('❌ RAG pipeline test failed:', error);
    process.exit(1);
  }
}

/**
 * Store document in vector database
 */
async function storeDocument(document) {
  const response = await fetch(`${TEST_CONFIG.baseUrl}/api/llm-rag`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: 'Store document for testing',
      documentUrl: `data:text/plain;base64,${Buffer.from(document.content).toString('base64')}`,
      isin: document.metadata.isin,
      tenantId: TEST_CONFIG.tenantId,
      userId: TEST_CONFIG.userId,
      options: {
        maxResults: 5,
        confidenceThreshold: 0.7,
        temperature: 0.1,
        maxTokens: 2000,
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to store document: ${error}`);
  }

  return await response.json();
}

/**
 * Make RAG request
 */
async function makeRAGRequest(query) {
  const response = await fetch(`${TEST_CONFIG.baseUrl}/api/llm-rag`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      isin: 'FR0013412010',
      tenantId: TEST_CONFIG.tenantId,
      userId: TEST_CONFIG.userId,
      options: {
        maxResults: 10,
        confidenceThreshold: 0.7,
        temperature: 0.1,
        maxTokens: 4000,
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`RAG request failed: ${error}`);
  }

  return await response.json();
}

/**
 * Performance benchmark
 */
async function runPerformanceBenchmark() {
  console.log('🏃 Running performance benchmark...\n');
  
  const iterations = 10;
  const times = [];
  
  for (let i = 0; i < iterations; i++) {
    const startTime = Date.now();
    await makeRAGRequest("What is the SFDR classification of this fund?");
    const duration = Date.now() - startTime;
    times.push(duration);
    
    console.log(`Iteration ${i + 1}: ${duration}ms`);
    
    // Small delay between requests
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);
  
  console.log(`\n📊 Performance Results:`);
  console.log(`Average: ${avgTime.toFixed(2)}ms`);
  console.log(`Min: ${minTime}ms`);
  console.log(`Max: ${maxTime}ms`);
  console.log(`Target: <200ms search, <5s total`);
  
  if (avgTime > 5000) {
    console.warn('⚠️  Average response time exceeds 5s target');
  } else {
    console.log('✅ Performance targets met!');
  }
}

// Run tests
async function main() {
  console.log('🧪 SFDR Navigator RAG Pipeline Test Suite\n');
  
  // Check if server is running
  try {
    const healthCheck = await fetch(`${TEST_CONFIG.baseUrl}/api/health`);
    if (!healthCheck.ok) {
      throw new Error('Server not responding');
    }
  } catch (error) {
    console.error('❌ Server not running. Please start the development server with: npm run dev');
    process.exit(1);
  }
  
  await testRAGPipeline();
  await runPerformanceBenchmark();
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  testRAGPipeline,
  runPerformanceBenchmark,
  TEST_CONFIG,
  SAMPLE_DOCUMENTS,
};

#!/usr/bin/env node

/**
 * Test script for Knowledge Extraction Pipeline
 * Demonstrates automated regulatory framework updates from EU SFDR-related regulations
 */

const axios = require('axios');

// Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
const TEST_TENANT_ID = 'test-tenant-knowledge-extraction';
const TEST_USER_ID = 'test-user-knowledge-extraction';

// Test data
const testConfig = {
  sources: ['EUR_LEX', 'ESMA', 'ECB', 'EBA'],
  updateFrequency: 'WEEKLY',
  autoUpdate: true,
  notificationEmail: 'test@sfdr-navigator.com',
};

async function testKnowledgeExtractionPipeline() {
  console.log('🧠 Testing Knowledge Extraction Pipeline');
  console.log('==========================================\n');

  try {
    // Test 1: Get available regulatory sources
    console.log('1️⃣ Testing: Get Regulatory Sources');
    const sources = await testGetSources();
    console.log('✅ Sources retrieved successfully');
    console.log(`   Found ${sources.length} regulatory sources:\n`);
    sources.forEach(source => {
      console.log(`   - ${source.name} (${source.id})`);
      console.log(`     Type: ${source.type}, Jurisdiction: ${source.jurisdiction}`);
      console.log(`     URL: ${source.url}\n`);
    });

    // Test 2: Check for updates
    console.log('2️⃣ Testing: Check for Updates');
    const updates = await testCheckUpdates();
    console.log('✅ Updates check completed');
    console.log(`   Has updates: ${updates.hasUpdates}`);
    console.log(`   Sources with updates: ${updates.updates.filter(u => u.hasUpdates).length}\n`);

    // Test 3: Initialize pipeline
    console.log('3️⃣ Testing: Initialize Pipeline');
    const initResult = await testInitialize();
    console.log('✅ Pipeline initialized successfully');
    console.log(`   Status: ${initResult.status.isRunning ? 'Running' : 'Idle'}`);
    console.log(`   Sources: ${initResult.config.sources.join(', ')}`);
    console.log(`   Update frequency: ${initResult.config.updateFrequency}\n`);

    // Test 4: Get pipeline status
    console.log('4️⃣ Testing: Get Pipeline Status');
    const status = await testGetStatus();
    console.log('✅ Status retrieved successfully');
    console.log(`   Is running: ${status.status.isRunning}`);
    console.log(`   Last run: ${status.status.lastRun || 'Never'}`);
    console.log(`   Next run: ${status.status.nextRun || 'Not scheduled'}`);
    console.log(`   Documents processed: ${status.status.documentsProcessed}`);
    console.log(`   Entities extracted: ${status.status.entitiesExtracted}`);
    console.log(`   Relationships found: ${status.status.relationshipsFound}\n`);

    // Test 5: Run extraction (if not already running)
    if (!status.status.isRunning) {
      console.log('5️⃣ Testing: Run Knowledge Extraction');
      const extractionResult = await testRunExtraction();
      console.log('✅ Extraction completed successfully');
      console.log(`   Documents processed: ${extractionResult.metrics.totalDocuments}`);
      console.log(`   Entities extracted: ${extractionResult.metrics.totalEntities}`);
      console.log(`   Relationships found: ${extractionResult.metrics.totalRelationships}`);
      console.log(`   Average confidence: ${(extractionResult.metrics.averageConfidence * 100).toFixed(1)}%`);
      console.log(`   Processing time: ${extractionResult.metrics.processingTime}ms`);
      console.log(`   Success rate: ${(extractionResult.metrics.successRate * 100).toFixed(1)}%\n`);
    } else {
      console.log('5️⃣ Skipping: Pipeline is already running\n');
    }

    // Test 6: Update configuration
    console.log('6️⃣ Testing: Update Configuration');
    const updatedConfig = {
      ...testConfig,
      updateFrequency: 'DAILY',
      notificationEmail: 'updated@sfdr-navigator.com',
    };
    const configResult = await testUpdateConfig(updatedConfig);
    console.log('✅ Configuration updated successfully');
    console.log(`   New update frequency: ${configResult.config.updateFrequency}`);
    console.log(`   New notification email: ${configResult.config.notificationEmail}\n`);

    console.log('🎉 All tests completed successfully!');
    console.log('\n📊 Summary:');
    console.log('   - Regulatory sources: Connected to EU regulatory bodies');
    console.log('   - Update monitoring: Automated detection of regulatory changes');
    console.log('   - Knowledge extraction: Automated processing of regulatory documents');
    console.log('   - Entity extraction: SFDR requirements, PAI indicators, taxonomy alignment');
    console.log('   - Relationship mapping: Dependencies and conflicts between requirements');
    console.log('   - Compliance rules: Automated generation of validation logic');
    console.log('   - Audit requirements: Automated tracking of audit obligations');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('   Response:', error.response.data);
    }
    process.exit(1);
  }
}

async function testGetSources() {
  const response = await axios.post(`${API_BASE_URL}/knowledge-extraction`, {
    operation: 'getSources',
    tenantId: TEST_TENANT_ID,
    userId: TEST_USER_ID,
  });
  return response.data.sources;
}

async function testCheckUpdates() {
  const response = await axios.post(`${API_BASE_URL}/knowledge-extraction`, {
    operation: 'checkUpdates',
    tenantId: TEST_TENANT_ID,
    userId: TEST_USER_ID,
  });
  return response.data;
}

async function testInitialize() {
  const response = await axios.post(`${API_BASE_URL}/knowledge-extraction`, {
    operation: 'initialize',
    tenantId: TEST_TENANT_ID,
    userId: TEST_USER_ID,
    ...testConfig,
  });
  return response.data;
}

async function testGetStatus() {
  const response = await axios.post(`${API_BASE_URL}/knowledge-extraction`, {
    operation: 'getStatus',
    tenantId: TEST_TENANT_ID,
    userId: TEST_USER_ID,
  });
  return response.data;
}

async function testRunExtraction() {
  const response = await axios.post(`${API_BASE_URL}/knowledge-extraction`, {
    operation: 'runExtraction',
    tenantId: TEST_TENANT_ID,
    userId: TEST_USER_ID,
    forceRun: false,
  });
  return response.data;
}

async function testUpdateConfig(config) {
  const response = await axios.post(`${API_BASE_URL}/knowledge-extraction`, {
    operation: 'updateConfig',
    tenantId: TEST_TENANT_ID,
    userId: TEST_USER_ID,
    config,
  });
  return response.data;
}

// Run tests if this script is executed directly
if (require.main === module) {
  testKnowledgeExtractionPipeline()
    .then(() => {
      console.log('\n✨ Knowledge Extraction Pipeline test completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Test failed:', error);
      process.exit(1);
    });
}

module.exports = {
  testKnowledgeExtractionPipeline,
  testGetSources,
  testCheckUpdates,
  testInitialize,
  testGetStatus,
  testRunExtraction,
  testUpdateConfig,
};

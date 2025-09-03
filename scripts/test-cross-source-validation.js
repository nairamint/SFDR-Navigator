/**
 * Cross-Source Validation Framework Test Suite
 * 
 * Comprehensive testing for:
 * - Confidence interval calculations (Bootstrap, Parametric, Bayesian)
 * - Taxonomy alignment assessment (EU Taxonomy 2023)
 * - Explainability framework (SHAP, LIME, Integrated Gradients)
 * - Multi-source data validation (Bloomberg, Sustainalytics, Refinitiv)
 * - Statistical validation methods
 * - Quality metrics and audit trails
 * 
 * Priority: Enterprise-grade validation testing for SFDR compliance
 */

const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');

// ============================================================================
// CONFIGURATION
// ============================================================================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const TEST_TIMEOUT = 300000; // 5 minutes
const MAX_RETRIES = 3;

const TEST_CONFIG = {
  // Test entities
  entities: [
    {
      id: 'AAPL',
      name: 'Apple Inc.',
      type: 'company',
      sector: 'Technology',
      marketCap: 3000000000000
    },
    {
      id: 'MSFT',
      name: 'Microsoft Corporation',
      type: 'company',
      sector: 'Technology',
      marketCap: 2800000000000
    },
    {
      id: 'TSLA',
      name: 'Tesla Inc.',
      type: 'company',
      sector: 'Automotive',
      marketCap: 800000000000
    },
    {
      id: 'JPM',
      name: 'JPMorgan Chase & Co.',
      type: 'company',
      sector: 'Financial Services',
      marketCap: 450000000000
    },
    {
      id: 'NESTLE',
      name: 'Nestlé S.A.',
      type: 'company',
      sector: 'Consumer Goods',
      marketCap: 320000000000
    }
  ],

  // Test metrics
  metrics: [
    'esg_score',
    'environmental_score',
    'social_score',
    'governance_score',
    'climate_risk_score',
    'biodiversity_impact',
    'water_management',
    'labor_rights',
    'data_privacy',
    'corruption_risk'
  ],

  // Data sources
  sources: [
    'bloomberg_esg',
    'sustainalytics_esg',
    'refinitiv_esg',
    'msci_pai',
    'esg_enterprise',
    'measurabl_portfolio'
  ],

  // Confidence interval methods
  confidenceMethods: ['bootstrap', 'parametric', 'bayesian'],

  // Explainability methods
  explainabilityMethods: ['shap', 'lime', 'integrated_gradients', 'feature_importance']
};

// ============================================================================
// TEST SUITE
// ============================================================================

class CrossSourceValidationTestSuite {
  constructor() {
    this.results = {
      total: 0,
      passed: 0,
      failed: 0,
      errors: [],
      performance: {
        averageResponseTime: 0,
        totalProcessingTime: 0
      }
    };
    this.startTime = Date.now();
  }

  /**
   * Run all tests
   */
  async runAllTests() {
    console.log('🚀 Starting Cross-Source Validation Framework Test Suite');
    console.log('=' .repeat(80));
    
    try {
      // Test 1: Basic API connectivity
      await this.testAPIConnectivity();
      
      // Test 2: Single validation requests
      await this.testSingleValidationRequests();
      
      // Test 3: Confidence interval calculations
      await this.testConfidenceIntervalCalculations();
      
      // Test 4: Taxonomy alignment assessment
      await this.testTaxonomyAlignmentAssessment();
      
      // Test 5: Explainability framework
      await this.testExplainabilityFramework();
      
      // Test 6: Cross-source agreement analysis
      await this.testCrossSourceAgreement();
      
      // Test 7: Quality metrics validation
      await this.testQualityMetrics();
      
      // Test 8: Batch validation processing
      await this.testBatchValidation();
      
      // Test 9: Error handling and edge cases
      await this.testErrorHandling();
      
      // Test 10: Performance and scalability
      await this.testPerformanceAndScalability();
      
      // Generate test report
      await this.generateTestReport();
      
    } catch (error) {
      console.error('❌ Test suite execution failed:', error);
      this.results.errors.push({
        test: 'Test Suite Execution',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Test 1: Basic API connectivity
   */
  async testAPIConnectivity() {
    console.log('\n📡 Test 1: API Connectivity');
    console.log('-'.repeat(40));
    
    try {
      const response = await this.makeRequest('GET', '/api/cross-source-validation', {
        entityId: 'TEST',
        metric: 'test_metric'
      });
      
      this.assertResponse(response, 'API connectivity test');
      console.log('✅ API connectivity test passed');
      this.results.passed++;
      
    } catch (error) {
      console.error('❌ API connectivity test failed:', error.message);
      this.results.failed++;
      this.results.errors.push({
        test: 'API Connectivity',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
    
    this.results.total++;
  }

  /**
   * Test 2: Single validation requests
   */
  async testSingleValidationRequests() {
    console.log('\n🔍 Test 2: Single Validation Requests');
    console.log('-'.repeat(40));
    
    for (const entity of TEST_CONFIG.entities.slice(0, 3)) {
      for (const metric of TEST_CONFIG.metrics.slice(0, 3)) {
        for (const source of TEST_CONFIG.sources.slice(0, 3)) {
          try {
            const requestBody = {
              entityId: entity.id,
              entityType: entity.type,
              metric: metric,
              sources: [source],
              confidenceInterval: {
                method: 'bootstrap',
                confidenceLevel: 0.95,
                bootstrapIterations: 1000
              },
              taxonomyAlignment: {
                euTaxonomyVersion: '2023',
                environmentalObjectives: ['climate_mitigation', 'biodiversity'],
                minimumAlignmentThreshold: 0.1
              },
              explainability: {
                method: 'shap',
                maxFeatures: 5,
                confidenceThreshold: 0.8
              }
            };
            
            const response = await this.makeRequest('POST', '/api/cross-source-validation', requestBody);
            
            this.assertValidationResponse(response, `Single validation for ${entity.id} - ${metric} - ${source}`);
            console.log(`✅ Single validation passed: ${entity.id} - ${metric} - ${source}`);
            this.results.passed++;
            
          } catch (error) {
            console.error(`❌ Single validation failed: ${entity.id} - ${metric} - ${source}:`, error.message);
            this.results.failed++;
            this.results.errors.push({
              test: `Single Validation - ${entity.id} - ${metric} - ${source}`,
              error: error.message,
              timestamp: new Date().toISOString()
            });
          }
          
          this.results.total++;
        }
      }
    }
  }

  /**
   * Test 3: Confidence interval calculations
   */
  async testConfidenceIntervalCalculations() {
    console.log('\n📊 Test 3: Confidence Interval Calculations');
    console.log('-'.repeat(40));
    
    const testEntity = TEST_CONFIG.entities[0];
    const testMetric = TEST_CONFIG.metrics[0];
    
    for (const method of TEST_CONFIG.confidenceMethods) {
      try {
        const requestBody = {
          entityId: testEntity.id,
          entityType: testEntity.type,
          metric: testMetric,
          sources: TEST_CONFIG.sources.slice(0, 3),
          confidenceInterval: {
            method: method,
            confidenceLevel: 0.95,
            bootstrapIterations: method === 'bootstrap' ? 5000 : undefined,
            priorDistribution: method === 'bayesian' ? 'normal' : undefined
          }
        };
        
        const response = await this.makeRequest('POST', '/api/cross-source-validation', requestBody);
        
        this.assertConfidenceInterval(response, method);
        console.log(`✅ Confidence interval test passed: ${method}`);
        this.results.passed++;
        
      } catch (error) {
        console.error(`❌ Confidence interval test failed: ${method}:`, error.message);
        this.results.failed++;
        this.results.errors.push({
          test: `Confidence Interval - ${method}`,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
      
      this.results.total++;
    }
  }

  /**
   * Test 4: Taxonomy alignment assessment
   */
  async testTaxonomyAlignmentAssessment() {
    console.log('\n🌱 Test 4: Taxonomy Alignment Assessment');
    console.log('-'.repeat(40));
    
    const testEntity = TEST_CONFIG.entities[0];
    const testMetric = TEST_CONFIG.metrics[0];
    
    const taxonomyConfigs = [
      {
        name: 'Environmental Focus',
        config: {
          euTaxonomyVersion: '2023',
          environmentalObjectives: ['climate_mitigation', 'climate_adaptation', 'water', 'biodiversity'],
          socialObjectives: [],
          governanceObjectives: [],
          minimumAlignmentThreshold: 0.1,
          weightingScheme: 'market_cap'
        }
      },
      {
        name: 'Social Focus',
        config: {
          euTaxonomyVersion: '2023',
          environmentalObjectives: [],
          socialObjectives: ['decent_work', 'adequate_housing'],
          governanceObjectives: [],
          minimumAlignmentThreshold: 0.1,
          weightingScheme: 'equal'
        }
      },
      {
        name: 'Governance Focus',
        config: {
          euTaxonomyVersion: '2023',
          environmentalObjectives: [],
          socialObjectives: [],
          governanceObjectives: ['business_ethics', 'corporate_governance'],
          minimumAlignmentThreshold: 0.1,
          weightingScheme: 'revenue'
        }
      }
    ];
    
    for (const taxonomyConfig of taxonomyConfigs) {
      try {
        const requestBody = {
          entityId: testEntity.id,
          entityType: testEntity.type,
          metric: testMetric,
          sources: TEST_CONFIG.sources.slice(0, 3),
          taxonomyAlignment: taxonomyConfig.config
        };
        
        const response = await this.makeRequest('POST', '/api/cross-source-validation', requestBody);
        
        this.assertTaxonomyAlignment(response, taxonomyConfig.name);
        console.log(`✅ Taxonomy alignment test passed: ${taxonomyConfig.name}`);
        this.results.passed++;
        
      } catch (error) {
        console.error(`❌ Taxonomy alignment test failed: ${taxonomyConfig.name}:`, error.message);
        this.results.failed++;
        this.results.errors.push({
          test: `Taxonomy Alignment - ${taxonomyConfig.name}`,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
      
      this.results.total++;
    }
  }

  /**
   * Test 5: Explainability framework
   */
  async testExplainabilityFramework() {
    console.log('\n🔬 Test 5: Explainability Framework');
    console.log('-'.repeat(40));
    
    const testEntity = TEST_CONFIG.entities[0];
    const testMetric = TEST_CONFIG.metrics[0];
    
    for (const method of TEST_CONFIG.explainabilityMethods) {
      try {
        const requestBody = {
          entityId: testEntity.id,
          entityType: testEntity.type,
          metric: testMetric,
          sources: TEST_CONFIG.sources.slice(0, 3),
          explainability: {
            method: method,
            maxFeatures: 10,
            includeInteractions: true,
            confidenceThreshold: 0.8,
            evidenceRequirements: ['regulatory_compliance', 'data_quality', 'methodology']
          }
        };
        
        const response = await this.makeRequest('POST', '/api/cross-source-validation', requestBody);
        
        this.assertExplainability(response, method);
        console.log(`✅ Explainability test passed: ${method}`);
        this.results.passed++;
        
      } catch (error) {
        console.error(`❌ Explainability test failed: ${method}:`, error.message);
        this.results.failed++;
        this.results.errors.push({
          test: `Explainability - ${method}`,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
      
      this.results.total++;
    }
  }

  /**
   * Test 6: Cross-source agreement analysis
   */
  async testCrossSourceAgreement() {
    console.log('\n🤝 Test 6: Cross-Source Agreement Analysis');
    console.log('-'.repeat(40));
    
    const testEntity = TEST_CONFIG.entities[0];
    const testMetric = TEST_CONFIG.metrics[0];
    
    const sourceCombinations = [
      ['bloomberg_esg', 'sustainalytics_esg'],
      ['bloomberg_esg', 'refinitiv_esg'],
      ['sustainalytics_esg', 'refinitiv_esg'],
      ['bloomberg_esg', 'sustainalytics_esg', 'refinitiv_esg'],
      ['msci_pai', 'esg_enterprise', 'measurabl_portfolio']
    ];
    
    for (const sources of sourceCombinations) {
      try {
        const requestBody = {
          entityId: testEntity.id,
          entityType: testEntity.type,
          metric: testMetric,
          sources: sources
        };
        
        const response = await this.makeRequest('POST', '/api/cross-source-validation', requestBody);
        
        this.assertCrossSourceAgreement(response, sources);
        console.log(`✅ Cross-source agreement test passed: ${sources.join(', ')}`);
        this.results.passed++;
        
      } catch (error) {
        console.error(`❌ Cross-source agreement test failed: ${sources.join(', ')}:`, error.message);
        this.results.failed++;
        this.results.errors.push({
          test: `Cross-Source Agreement - ${sources.join(', ')}`,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
      
      this.results.total++;
    }
  }

  /**
   * Test 7: Quality metrics validation
   */
  async testQualityMetrics() {
    console.log('\n📈 Test 7: Quality Metrics Validation');
    console.log('-'.repeat(40));
    
    const testEntity = TEST_CONFIG.entities[0];
    const testMetric = TEST_CONFIG.metrics[0];
    
    try {
      const requestBody = {
        entityId: testEntity.id,
        entityType: testEntity.type,
        metric: testMetric,
        sources: TEST_CONFIG.sources.slice(0, 3)
      };
      
      const response = await this.makeRequest('POST', '/api/cross-source-validation', requestBody);
      
      this.assertQualityMetrics(response);
      console.log('✅ Quality metrics test passed');
      this.results.passed++;
      
    } catch (error) {
      console.error('❌ Quality metrics test failed:', error.message);
      this.results.failed++;
      this.results.errors.push({
        test: 'Quality Metrics',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
    
    this.results.total++;
  }

  /**
   * Test 8: Batch validation processing
   */
  async testBatchValidation() {
    console.log('\n📦 Test 8: Batch Validation Processing');
    console.log('-'.repeat(40));
    
    const batchRequests = TEST_CONFIG.entities.slice(0, 3).map(entity => ({
      entityId: entity.id,
      entityType: entity.type,
      metric: TEST_CONFIG.metrics[0],
      sources: TEST_CONFIG.sources.slice(0, 2)
    }));
    
    const batchConfigs = [
      { name: 'Parallel Processing', config: { parallelProcessing: true, maxConcurrent: 5 } },
      { name: 'Sequential Processing', config: { parallelProcessing: false } }
    ];
    
    for (const batchConfig of batchConfigs) {
      try {
        const requestBody = {
          validations: batchRequests,
          batchConfig: batchConfig.config
        };
        
        const response = await this.makeRequest('POST', '/api/cross-source-validation', requestBody);
        
        this.assertBatchValidation(response, batchConfig.name);
        console.log(`✅ Batch validation test passed: ${batchConfig.name}`);
        this.results.passed++;
        
      } catch (error) {
        console.error(`❌ Batch validation test failed: ${batchConfig.name}:`, error.message);
        this.results.failed++;
        this.results.errors.push({
          test: `Batch Validation - ${batchConfig.name}`,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
      
      this.results.total++;
    }
  }

  /**
   * Test 9: Error handling and edge cases
   */
  async testErrorHandling() {
    console.log('\n⚠️ Test 9: Error Handling and Edge Cases');
    console.log('-'.repeat(40));
    
    const errorTestCases = [
      {
        name: 'Invalid Entity ID',
        request: { entityId: '', metric: 'test', sources: ['bloomberg_esg'] },
        expectedError: 'Entity ID is required'
      },
      {
        name: 'Invalid Metric',
        request: { entityId: 'TEST', metric: '', sources: ['bloomberg_esg'] },
        expectedError: 'Metric is required'
      },
      {
        name: 'No Sources',
        request: { entityId: 'TEST', metric: 'test', sources: [] },
        expectedError: 'At least one source is required'
      },
      {
        name: 'Invalid Confidence Level',
        request: {
          entityId: 'TEST',
          metric: 'test',
          sources: ['bloomberg_esg'],
          confidenceInterval: { confidenceLevel: 1.5 }
        },
        expectedError: 'confidenceLevel'
      }
    ];
    
    for (const testCase of errorTestCases) {
      try {
        await this.makeRequest('POST', '/api/cross-source-validation', testCase.request);
        
        console.error(`❌ Error handling test failed: ${testCase.name} - Expected error but got success`);
        this.results.failed++;
        this.results.errors.push({
          test: `Error Handling - ${testCase.name}`,
          error: 'Expected error but got success',
          timestamp: new Date().toISOString()
        });
        
      } catch (error) {
        if (error.response?.status === 400) {
          console.log(`✅ Error handling test passed: ${testCase.name}`);
          this.results.passed++;
        } else {
          console.error(`❌ Error handling test failed: ${testCase.name}:`, error.message);
          this.results.failed++;
          this.results.errors.push({
            test: `Error Handling - ${testCase.name}`,
            error: error.message,
            timestamp: new Date().toISOString()
          });
        }
      }
      
      this.results.total++;
    }
  }

  /**
   * Test 10: Performance and scalability
   */
  async testPerformanceAndScalability() {
    console.log('\n⚡ Test 10: Performance and Scalability');
    console.log('-'.repeat(40));
    
    const performanceTests = [
      { name: 'Single Request Performance', count: 1 },
      { name: 'Small Batch Performance', count: 5 },
      { name: 'Medium Batch Performance', count: 10 },
      { name: 'Large Batch Performance', count: 20 }
    ];
    
    for (const test of performanceTests) {
      try {
        const startTime = Date.now();
        
        if (test.count === 1) {
          // Single request
          const requestBody = {
            entityId: TEST_CONFIG.entities[0].id,
            entityType: TEST_CONFIG.entities[0].type,
            metric: TEST_CONFIG.metrics[0],
            sources: TEST_CONFIG.sources.slice(0, 3)
          };
          
          await this.makeRequest('POST', '/api/cross-source-validation', requestBody);
        } else {
          // Batch request
          const batchRequests = Array.from({ length: test.count }, (_, i) => ({
            entityId: `TEST_${i}`,
            entityType: 'company',
            metric: TEST_CONFIG.metrics[0],
            sources: TEST_CONFIG.sources.slice(0, 2)
          }));
          
          const requestBody = {
            validations: batchRequests,
            batchConfig: { parallelProcessing: true, maxConcurrent: 5 }
          };
          
          await this.makeRequest('POST', '/api/cross-source-validation', requestBody);
        }
        
        const endTime = Date.now();
        const processingTime = endTime - startTime;
        
        console.log(`✅ ${test.name} passed: ${processingTime}ms for ${test.count} requests`);
        this.results.passed++;
        
        // Update performance metrics
        this.results.performance.totalProcessingTime += processingTime;
        
      } catch (error) {
        console.error(`❌ ${test.name} failed:`, error.message);
        this.results.failed++;
        this.results.errors.push({
          test: test.name,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
      
      this.results.total++;
    }
    
    // Calculate average response time
    this.results.performance.averageResponseTime = this.results.performance.totalProcessingTime / this.results.total;
  }

  // ============================================================================
  // ASSERTION METHODS
  // ============================================================================

  assertResponse(response, testName) {
    if (!response || response.status !== 200) {
      throw new Error(`${testName}: Invalid response status ${response?.status}`);
    }
    
    if (!response.data || typeof response.data !== 'object') {
      throw new Error(`${testName}: Invalid response data format`);
    }
  }

  assertValidationResponse(response, testName) {
    this.assertResponse(response, testName);
    
    const { result } = response.data;
    
    if (!result) {
      throw new Error(`${testName}: Missing validation result`);
    }
    
    // Validate required fields
    const requiredFields = ['id', 'entityId', 'entityType', 'dataSource', 'metric', 'value', 'confidence'];
    for (const field of requiredFields) {
      if (!(field in result)) {
        throw new Error(`${testName}: Missing required field '${field}'`);
      }
    }
    
    // Validate confidence interval
    if (!result.confidenceInterval || typeof result.confidenceInterval !== 'object') {
      throw new Error(`${testName}: Invalid confidence interval`);
    }
    
    // Validate taxonomy alignment
    if (!result.taxonomyAlignment || typeof result.taxonomyAlignment !== 'object') {
      throw new Error(`${testName}: Invalid taxonomy alignment`);
    }
    
    // Validate explainability
    if (!result.explainability || typeof result.explainability !== 'object') {
      throw new Error(`${testName}: Invalid explainability`);
    }
  }

  assertConfidenceInterval(response, method) {
    const { result } = response.data;
    
    if (!result.confidenceInterval) {
      throw new Error(`Confidence interval missing for method: ${method}`);
    }
    
    const { lower, upper, level } = result.confidenceInterval;
    
    if (typeof lower !== 'number' || typeof upper !== 'number' || typeof level !== 'number') {
      throw new Error(`Invalid confidence interval data types for method: ${method}`);
    }
    
    if (lower >= upper) {
      throw new Error(`Invalid confidence interval bounds for method: ${method}`);
    }
    
    if (level < 0.8 || level > 0.99) {
      throw new Error(`Invalid confidence level for method: ${method}`);
    }
  }

  assertTaxonomyAlignment(response, configName) {
    const { result } = response.data;
    
    if (!result.taxonomyAlignment) {
      throw new Error(`Taxonomy alignment missing for config: ${configName}`);
    }
    
    const { score, alignment, confidence } = result.taxonomyAlignment;
    
    if (typeof score !== 'number' || score < 0 || score > 1) {
      throw new Error(`Invalid taxonomy alignment score for config: ${configName}`);
    }
    
    if (!Array.isArray(alignment)) {
      throw new Error(`Invalid taxonomy alignment array for config: ${configName}`);
    }
    
    if (typeof confidence !== 'number' || confidence < 0 || confidence > 1) {
      throw new Error(`Invalid taxonomy alignment confidence for config: ${configName}`);
    }
  }

  assertExplainability(response, method) {
    const { result } = response.data;
    
    if (!result.explainability) {
      throw new Error(`Explainability missing for method: ${method}`);
    }
    
    const { factors, methodology, confidence } = result.explainability;
    
    if (!Array.isArray(factors)) {
      throw new Error(`Invalid explainability factors for method: ${method}`);
    }
    
    if (typeof methodology !== 'string' || methodology.length === 0) {
      throw new Error(`Invalid explainability methodology for method: ${method}`);
    }
    
    if (typeof confidence !== 'number' || confidence < 0 || confidence > 1) {
      throw new Error(`Invalid explainability confidence for method: ${method}`);
    }
  }

  assertCrossSourceAgreement(response, sources) {
    const { result } = response.data;
    
    if (!result.crossSourceValidation) {
      throw new Error(`Cross-source validation missing for sources: ${sources.join(', ')}`);
    }
    
    const { agreement, consensus, discrepancies } = result.crossSourceValidation;
    
    if (typeof agreement !== 'number' || agreement < 0 || agreement > 1) {
      throw new Error(`Invalid cross-source agreement for sources: ${sources.join(', ')}`);
    }
    
    if (typeof consensus !== 'number' || consensus < 0 || consensus > 1) {
      throw new Error(`Invalid cross-source consensus for sources: ${sources.join(', ')}`);
    }
    
    if (!Array.isArray(discrepancies)) {
      throw new Error(`Invalid cross-source discrepancies for sources: ${sources.join(', ')}`);
    }
  }

  assertQualityMetrics(response) {
    const { result } = response.data;
    
    if (!result.qualityMetrics) {
      throw new Error('Quality metrics missing');
    }
    
    const { dataFreshness, coverage, methodology, regulatoryCompliance } = result.qualityMetrics;
    
    if (typeof dataFreshness !== 'number' || dataFreshness < 0 || dataFreshness > 1) {
      throw new Error('Invalid data freshness metric');
    }
    
    if (typeof coverage !== 'number' || coverage < 0 || coverage > 1) {
      throw new Error('Invalid coverage metric');
    }
    
    if (typeof methodology !== 'string' || methodology.length === 0) {
      throw new Error('Invalid methodology metric');
    }
    
    if (!Array.isArray(regulatoryCompliance)) {
      throw new Error('Invalid regulatory compliance metric');
    }
  }

  assertBatchValidation(response, configName) {
    const { results, metadata } = response.data;
    
    if (!Array.isArray(results)) {
      throw new Error(`Invalid batch results for config: ${configName}`);
    }
    
    if (!metadata || typeof metadata !== 'object') {
      throw new Error(`Invalid batch metadata for config: ${configName}`);
    }
    
    const { totalValidations, successfulValidations, failedValidations } = metadata;
    
    if (typeof totalValidations !== 'number' || totalValidations < 0) {
      throw new Error(`Invalid total validations for config: ${configName}`);
    }
    
    if (typeof successfulValidations !== 'number' || successfulValidations < 0) {
      throw new Error(`Invalid successful validations for config: ${configName}`);
    }
    
    if (typeof failedValidations !== 'number' || failedValidations < 0) {
      throw new Error(`Invalid failed validations for config: ${configName}`);
    }
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  async makeRequest(method, endpoint, data = null, retries = 0) {
    try {
      const config = {
        method,
        url: `${API_BASE_URL}${endpoint}`,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.API_KEY || 'test-key'}`
        },
        timeout: TEST_TIMEOUT,
        ...(data && { data })
      };
      
      const response = await axios(config);
      return response;
      
    } catch (error) {
      if (retries < MAX_RETRIES && this.isRetryableError(error)) {
        console.log(`Retrying request (${retries + 1}/${MAX_RETRIES})...`);
        await this.delay(1000 * (retries + 1));
        return this.makeRequest(method, endpoint, data, retries + 1);
      }
      
      throw error;
    }
  }

  isRetryableError(error) {
    return error.code === 'ECONNRESET' || 
           error.code === 'ETIMEDOUT' || 
           error.response?.status >= 500;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async generateTestReport() {
    const endTime = Date.now();
    const totalTime = endTime - this.startTime;
    
    const report = {
      summary: {
        totalTests: this.results.total,
        passedTests: this.results.passed,
        failedTests: this.results.failed,
        successRate: ((this.results.passed / this.results.total) * 100).toFixed(2) + '%',
        totalExecutionTime: `${totalTime}ms`,
        averageResponseTime: `${this.results.performance.averageResponseTime.toFixed(2)}ms`
      },
      performance: this.results.performance,
      errors: this.results.errors,
      timestamp: new Date().toISOString(),
      testConfig: {
        entities: TEST_CONFIG.entities.length,
        metrics: TEST_CONFIG.metrics.length,
        sources: TEST_CONFIG.sources.length,
        confidenceMethods: TEST_CONFIG.confidenceMethods.length,
        explainabilityMethods: TEST_CONFIG.explainabilityMethods.length
      }
    };
    
    // Save report to file
    const reportPath = path.join(__dirname, '../test-reports/cross-source-validation-test-report.json');
    await fs.mkdir(path.dirname(reportPath), { recursive: true });
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
    
    // Print summary
    console.log('\n' + '='.repeat(80));
    console.log('📊 CROSS-SOURCE VALIDATION FRAMEWORK TEST REPORT');
    console.log('='.repeat(80));
    console.log(`Total Tests: ${report.summary.totalTests}`);
    console.log(`Passed: ${report.summary.passedTests}`);
    console.log(`Failed: ${report.summary.failedTests}`);
    console.log(`Success Rate: ${report.summary.successRate}`);
    console.log(`Total Execution Time: ${report.summary.totalExecutionTime}`);
    console.log(`Average Response Time: ${report.summary.averageResponseTime}`);
    console.log(`Report saved to: ${reportPath}`);
    
    if (report.errors.length > 0) {
      console.log('\n❌ ERRORS:');
      report.errors.forEach(error => {
        console.log(`- ${error.test}: ${error.error}`);
      });
    }
    
    console.log('\n' + '='.repeat(80));
  }
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

async function main() {
  const testSuite = new CrossSourceValidationTestSuite();
  
  try {
    await testSuite.runAllTests();
  } catch (error) {
    console.error('Test suite execution failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { CrossSourceValidationTestSuite, TEST_CONFIG };

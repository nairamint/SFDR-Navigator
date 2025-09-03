#!/usr/bin/env node

/**
 * Performance Monitoring and Data Quality Metrics
 * Monitors SFDR Navigator performance and data quality
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

const MONITORING_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  tenantId: '550e8400-e29b-41d4-a716-446655440000',
  userId: '550e8400-e29b-41d4-a716-446655440001',
  interval: 60000, // 1 minute
  metricsPath: './monitoring-metrics',
};

// Metrics storage
const metrics = {
  apiPerformance: [],
  dataQuality: [],
  errorRates: [],
  timestamp: new Date().toISOString(),
};

/**
 * Measure API performance
 */
async function measureAPIPerformance() {
  const endpoints = [
    '/api/health',
    '/api/msci/health',
    '/api/enhanced-pai/calculate',
    '/api/pai-parity/benchmark',
  ];
  
  const performanceData = [];
  
  for (const endpoint of endpoints) {
    const startTime = Date.now();
    try {
      const response = await axios.get(`${MONITORING_CONFIG.baseUrl}${endpoint}`, {
        timeout: 10000,
        headers: {
          'X-Tenant-ID': MONITORING_CONFIG.tenantId,
          'X-User-ID': MONITORING_CONFIG.userId,
        },
      });
      
      const responseTime = Date.now() - startTime;
      performanceData.push({
        endpoint,
        responseTime,
        status: response.status,
        success: true,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      const responseTime = Date.now() - startTime;
      performanceData.push({
        endpoint,
        responseTime,
        status: error.response?.status || 0,
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }
  
  return performanceData;
}

/**
 * Check data quality metrics
 */
async function checkDataQuality() {
  const qualityMetrics = [];
  
  try {
    // Test MSCI data quality
    const msciResponse = await axios.get(`${MONITORING_CONFIG.baseUrl}/api/msci/quality/US0378331005`, {
      headers: {
        'X-Tenant-ID': MONITORING_CONFIG.tenantId,
        'X-User-ID': MONITORING_CONFIG.userId,
      },
    });
    
    if (msciResponse.data && msciResponse.data.dataQuality) {
      qualityMetrics.push({
        source: 'MSCI',
        coverage: msciResponse.data.dataQuality.coverage,
        freshness: msciResponse.data.dataQuality.freshness,
        confidence: msciResponse.data.dataQuality.confidence,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error) {
    qualityMetrics.push({
      source: 'MSCI',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
  
  try {
    // Test enhanced PAI calculation quality
    const testFund = {
      isin: 'LU1234567890',
      name: 'Test Fund',
      holdings: [{ isin: 'US0378331005', weight: 0.1 }]
    };
    
    const paiResponse = await axios.post(`${MONITORING_CONFIG.baseUrl}/api/enhanced-pai/calculate`, testFund, {
      headers: {
        'Content-Type': 'application/json',
        'X-Tenant-ID': MONITORING_CONFIG.tenantId,
        'X-User-ID': MONITORING_CONFIG.userId,
      },
    });
    
    if (paiResponse.data && paiResponse.data.paiIndicators) {
      qualityMetrics.push({
        source: 'Enhanced PAI',
        indicatorCount: paiResponse.data.paiIndicators.length,
        dataSources: paiResponse.data.dataSources || [],
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error) {
    qualityMetrics.push({
      source: 'Enhanced PAI',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
  
  return qualityMetrics;
}

/**
 * Calculate error rates
 */
function calculateErrorRates(performanceData) {
  const totalRequests = performanceData.length;
  const failedRequests = performanceData.filter(req => !req.success).length;
  const errorRate = totalRequests > 0 ? (failedRequests / totalRequests) * 100 : 0;
  
  return {
    totalRequests,
    failedRequests,
    errorRate,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Save metrics to file
 */
function saveMetrics() {
  if (!fs.existsSync(MONITORING_CONFIG.metricsPath)) {
    fs.mkdirSync(MONITORING_CONFIG.metricsPath, { recursive: true });
  }
  
  const metricsFile = path.join(MONITORING_CONFIG.metricsPath, `metrics-${Date.now()}.json`);
  fs.writeFileSync(metricsFile, JSON.stringify(metrics, null, 2));
  
  console.log(`📊 Metrics saved to ${metricsFile}`);
}

/**
 * Generate performance report
 */
function generatePerformanceReport() {
  const apiPerformance = metrics.apiPerformance.flat();
  const avgResponseTime = apiPerformance.reduce((sum, req) => sum + req.responseTime, 0) / apiPerformance.length;
  const successRate = (apiPerformance.filter(req => req.success).length / apiPerformance.length) * 100;
  
  const dataQuality = metrics.dataQuality.flat();
  const avgCoverage = dataQuality
    .filter(q => q.coverage !== undefined)
    .reduce((sum, q) => sum + q.coverage, 0) / dataQuality.filter(q => q.coverage !== undefined).length;
  
  const report = {
    timestamp: new Date().toISOString(),
    performance: {
      avgResponseTime: Math.round(avgResponseTime),
      successRate: Math.round(successRate * 100) / 100,
      totalRequests: apiPerformance.length,
    },
    dataQuality: {
      avgCoverage: Math.round(avgCoverage * 100) / 100,
      sources: dataQuality.map(q => q.source),
    },
    errorRates: metrics.errorRates,
  };
  
  console.log('\n📈 Performance Report:');
  console.log(`Average Response Time: ${report.performance.avgResponseTime}ms`);
  console.log(`Success Rate: ${report.performance.successRate}%`);
  console.log(`Total Requests: ${report.performance.totalRequests}`);
  console.log(`Average Data Coverage: ${report.dataQuality.avgCoverage}%`);
  
  return report;
}

/**
 * Main monitoring function
 */
async function monitorPerformance() {
  console.log('📊 Starting performance monitoring...');
  
  const interval = setInterval(async () => {
    try {
      // Measure API performance
      const performanceData = await measureAPIPerformance();
      metrics.apiPerformance.push(performanceData);
      
      // Check data quality
      const qualityData = await checkDataQuality();
      metrics.dataQuality.push(qualityData);
      
      // Calculate error rates
      const errorRates = calculateErrorRates(performanceData);
      metrics.errorRates.push(errorRates);
      
      // Save metrics
      saveMetrics();
      
      // Generate report every 10 minutes
      if (metrics.apiPerformance.length % 10 === 0) {
        generatePerformanceReport();
      }
      
    } catch (error) {
      console.error('❌ Monitoring error:', error.message);
    }
  }, MONITORING_CONFIG.interval);
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    clearInterval(interval);
    console.log('\n🛑 Monitoring stopped');
    generatePerformanceReport();
    process.exit(0);
  });
}

// Run monitoring if this file is executed directly
if (require.main === module) {
  monitorPerformance();
}

module.exports = { monitorPerformance, generatePerformanceReport };

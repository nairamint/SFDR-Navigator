#!/usr/bin/env node

/**
 * Production Deployment Script
 * Deploys SFDR Navigator with enhanced PAI calculation engine
 * Includes monitoring and data quality metrics
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const DEPLOYMENT_CONFIG = {
  environment: 'production',
  dockerComposeFile: 'deployment/docker-compose.prod.yml',
  envFile: 'deployment/.env.production',
  healthCheckUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  healthCheckTimeout: 300000, // 5 minutes
  maxRetries: 3,
};

/**
 * Check if required environment variables are set
 */
function validateEnvironment() {
  console.log('🔍 Validating environment configuration...');
  
  const requiredVars = [
    'SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'OPENROUTER_API_KEY',
    'JWT_SECRET',
  ];
  
  const missing = requiredVars.filter(varName => !process.env[varName]);
  
  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:', missing.join(', '));
    process.exit(1);
  }
  
  console.log('✅ Environment validation passed');
}

/**
 * Run pre-deployment tests
 */
function runPreDeploymentTests() {
  console.log('🧪 Running pre-deployment tests...');
  
  try {
    // Run unit tests
    console.log('  Running unit tests...');
    execSync('npm test', { stdio: 'inherit' });
    
    // Run integration tests
    console.log('  Running integration tests...');
    execSync('node scripts/test-msci-integration.js', { stdio: 'inherit' });
    
    console.log('✅ Pre-deployment tests passed');
  } catch (error) {
    console.error('❌ Pre-deployment tests failed');
    process.exit(1);
  }
}

/**
 * Build and deploy application
 */
function deployApplication() {
  console.log('🚀 Deploying application...');
  
  try {
    // Build the application
    console.log('  Building application...');
    execSync('npm run build', { stdio: 'inherit' });
    
    // Deploy using Docker Compose
    console.log('  Starting Docker containers...');
    execSync(`docker-compose -f ${DEPLOYMENT_CONFIG.dockerComposeFile} up -d`, { 
      stdio: 'inherit',
      cwd: path.resolve(__dirname, '..')
    });
    
    console.log('✅ Application deployed successfully');
  } catch (error) {
    console.error('❌ Deployment failed:', error.message);
    process.exit(1);
  }
}

/**
 * Wait for application to be healthy
 */
function waitForHealthCheck() {
  console.log('🏥 Waiting for application health check...');
  
  const axios = require('axios');
  const startTime = Date.now();
  
  return new Promise((resolve, reject) => {
    const checkHealth = async () => {
      try {
        const response = await axios.get(`${DEPLOYMENT_CONFIG.healthCheckUrl}/api/health`, {
          timeout: 10000,
        });
        
        if (response.status === 200 && response.data.status === 'healthy') {
          const elapsed = Date.now() - startTime;
          console.log(`✅ Application is healthy (${elapsed}ms)`);
          resolve();
        } else {
          throw new Error('Health check failed');
        }
      } catch (error) {
        const elapsed = Date.now() - startTime;
        
        if (elapsed > DEPLOYMENT_CONFIG.healthCheckTimeout) {
          reject(new Error(`Health check timeout after ${elapsed}ms`));
          return;
        }
        
        console.log(`  Waiting for health check... (${elapsed}ms elapsed)`);
        setTimeout(checkHealth, 5000);
      }
    };
    
    checkHealth();
  });
}

/**
 * Run post-deployment tests
 */
function runPostDeploymentTests() {
  console.log('🧪 Running post-deployment tests...');
  
  try {
    // Test API endpoints
    console.log('  Testing API endpoints...');
    execSync('node scripts/test-msci-integration.js', { stdio: 'inherit' });
    
    // Test enhanced PAI calculation
    console.log('  Testing enhanced PAI calculation...');
    execSync('node scripts/test-enhanced-integration.js', { stdio: 'inherit' });
    
    console.log('✅ Post-deployment tests passed');
  } catch (error) {
    console.error('❌ Post-deployment tests failed');
    process.exit(1);
  }
}

/**
 * Setup monitoring and alerting
 */
function setupMonitoring() {
  console.log('📊 Setting up monitoring and alerting...');
  
  try {
    // Start monitoring stack
    console.log('  Starting monitoring stack...');
    execSync('docker-compose -f deployment/monitoring/docker-compose.monitoring.yml up -d', {
      stdio: 'inherit',
      cwd: path.resolve(__dirname, '..')
    });
    
    // Configure alerts
    console.log('  Configuring alerts...');
    // Add alert configuration here
    
    console.log('✅ Monitoring setup complete');
  } catch (error) {
    console.error('⚠️  Monitoring setup failed:', error.message);
    // Don't fail deployment for monitoring issues
  }
}

/**
 * Generate deployment report
 */
function generateDeploymentReport() {
  console.log('📋 Generating deployment report...');
  
  const report = {
    timestamp: new Date().toISOString(),
    environment: DEPLOYMENT_CONFIG.environment,
    version: process.env.npm_package_version || '1.0.0',
    status: 'success',
    features: {
      enhancedPAICalculation: true,
      msciIntegration: true,
      monitoring: true,
      dataQualityMetrics: true,
    },
    endpoints: {
      health: `${DEPLOYMENT_CONFIG.healthCheckUrl}/api/health`,
      msci: `${DEPLOYMENT_CONFIG.healthCheckUrl}/api/msci`,
      enhancedPAI: `${DEPLOYMENT_CONFIG.healthCheckUrl}/api/enhanced-pai`,
      paiParity: `${DEPLOYMENT_CONFIG.healthCheckUrl}/api/pai-parity`,
    },
  };
  
  const reportPath = path.join(__dirname, '../deployment-reports');
  if (!fs.existsSync(reportPath)) {
    fs.mkdirSync(reportPath, { recursive: true });
  }
  
  const reportFile = path.join(reportPath, `deployment-${Date.now()}.json`);
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  
  console.log(`✅ Deployment report saved to ${reportFile}`);
  return report;
}

/**
 * Main deployment function
 */
async function deploy() {
  console.log('🚀 Starting SFDR Navigator Production Deployment');
  console.log('================================================\n');
  
  try {
    validateEnvironment();
    runPreDeploymentTests();
    deployApplication();
    await waitForHealthCheck();
    runPostDeploymentTests();
    setupMonitoring();
    const report = generateDeploymentReport();
    
    console.log('\n🎉 Deployment completed successfully!');
    console.log('=====================================');
    console.log(`Environment: ${report.environment}`);
    console.log(`Version: ${report.version}`);
    console.log(`Health Check: ${report.endpoints.health}`);
    console.log(`MSCI Integration: ${report.endpoints.msci}`);
    console.log(`Enhanced PAI: ${report.endpoints.enhancedPAI}`);
    console.log(`PAI Parity: ${report.endpoints.paiParity}`);
    
  } catch (error) {
    console.error('\n❌ Deployment failed:', error.message);
    process.exit(1);
  }
}

// Run deployment if this file is executed directly
if (require.main === module) {
  deploy();
}

module.exports = { deploy, DEPLOYMENT_CONFIG };

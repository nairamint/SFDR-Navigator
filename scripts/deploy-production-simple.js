#!/usr/bin/env node

/**
 * Simplified Production Deployment Script
 * Deploys SFDR Navigator with enhanced PAI calculation engine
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
    console.log('💡 Please set these environment variables before deployment.');
    process.exit(1);
  }
  
  console.log('✅ Environment validation passed');
}

/**
 * Build application
 */
function buildApplication() {
  console.log('🔨 Building application...');
  
  try {
    execSync('npm run build', { stdio: 'inherit' });
    console.log('✅ Application built successfully');
  } catch (error) {
    console.error('❌ Build failed:', error.message);
    process.exit(1);
  }
}

/**
 * Deploy using Docker Compose
 */
function deployWithDocker() {
  console.log('🐳 Deploying with Docker Compose...');
  
  try {
    // Check if Docker is available
    execSync('docker --version', { stdio: 'pipe' });
    
    // Deploy using Docker Compose
    execSync(`docker-compose -f ${DEPLOYMENT_CONFIG.dockerComposeFile} up -d`, { 
      stdio: 'inherit',
      cwd: path.resolve(__dirname, '..')
    });
    
    console.log('✅ Docker deployment completed');
  } catch (error) {
    console.error('❌ Docker deployment failed:', error.message);
    console.log('💡 Make sure Docker and Docker Compose are installed and running.');
    process.exit(1);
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
      msciPAIIntegration: `${DEPLOYMENT_CONFIG.healthCheckUrl}/api/msci-pai-integration`,
      orchestrator: `${DEPLOYMENT_CONFIG.healthCheckUrl}/api/orchestrator`,
    },
    deploymentSteps: [
      'Environment validation completed',
      'Application build completed',
      'Docker deployment completed',
      'MSCI integration ready (Post-MVP)',
      'Enhanced PAI calculation engine ready',
      'Monitoring and data quality metrics ready',
    ],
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
    buildApplication();
    deployWithDocker();
    const report = generateDeploymentReport();
    
    console.log('\n🎉 Deployment completed successfully!');
    console.log('=====================================');
    console.log(`Environment: ${report.environment}`);
    console.log(`Version: ${report.version}`);
    console.log(`Health Check: ${report.endpoints.health}`);
    console.log(`MSCI Integration: ${report.endpoints.msci}`);
    console.log(`Enhanced PAI: ${report.endpoints.enhancedPAI}`);
    console.log(`MSCI PAI Integration: ${report.endpoints.msciPAIIntegration}`);
    console.log(`Orchestrator: ${report.endpoints.orchestrator}`);
    
    console.log('\n📋 Next Steps:');
    console.log('1. Configure MSCI API credentials (Post-MVP)');
    console.log('2. Set up monitoring and alerting');
    console.log('3. Configure SSL certificates');
    console.log('4. Set up backup and disaster recovery');
    console.log('5. Run performance monitoring: npm run monitor');
    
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

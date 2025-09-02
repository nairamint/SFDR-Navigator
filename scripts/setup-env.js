#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

/**
 * Environment Setup Script for SFDR Navigator
 * This script helps configure environment variables and validate the setup
 */

const REQUIRED_ENV_VARS = {
  // MSCI API Configuration
  MSCI_CLIENT_ID: {
    description: 'MSCI API Client ID',
    example: 'your_msci_client_id_here',
    required: true,
    source: 'Contact MSCI for API access: api-support@msci.com'
  },
  MSCI_CLIENT_SECRET: {
    description: 'MSCI API Client Secret',
    example: 'your_msci_client_secret_here',
    required: true,
    source: 'Contact MSCI for API access: api-support@msci.com'
  },
  MSCI_API_URL: {
    description: 'MSCI API Base URL',
    example: 'https://api.msci.com',
    required: true,
    default: 'https://api.msci.com'
  },
  
  // Supabase Configuration
  NEXT_PUBLIC_SUPABASE_URL: {
    description: 'Supabase Project URL',
    example: 'https://your-project.supabase.co',
    required: true,
    source: 'Get from Supabase dashboard'
  },
  NEXT_PUBLIC_SUPABASE_ANON_KEY: {
    description: 'Supabase Anonymous Key',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    required: true,
    source: 'Get from Supabase dashboard'
  },
  SUPABASE_SERVICE_ROLE_KEY: {
    description: 'Supabase Service Role Key',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    required: true,
    source: 'Get from Supabase dashboard'
  },
  
  // Optional Configuration
  NODE_ENV: {
    description: 'Node Environment',
    example: 'development',
    required: false,
    default: 'development'
  },
  LOG_LEVEL: {
    description: 'Logging Level',
    example: 'info',
    required: false,
    default: 'info'
  }
};

/**
 * Check if environment variable is set
 */
function isEnvVarSet(varName) {
  return process.env[varName] && process.env[varName].trim() !== '';
}

/**
 * Generate .env.local template
 */
function generateEnvTemplate() {
  let template = `# SFDR Navigator Environment Configuration
# Generated on: ${new Date().toISOString()}
# 
# MSCI API Configuration
# Contact MSCI for API access: api-support@msci.com
# Website: https://www.msci.com/api-access

`;
  
  Object.entries(REQUIRED_ENV_VARS).forEach(([varName, config]) => {
    template += `# ${config.description}\n`;
    if (config.source) {
      template += `# Source: ${config.source}\n`;
    }
    template += `${varName}=${config.example}\n\n`;
  });
  
  return template;
}

/**
 * Validate environment setup
 */
function validateEnvironment() {
  console.log('🔧 Validating Environment Setup...\n');
  
  let allValid = true;
  const missingVars = [];
  const setVars = [];
  
  Object.entries(REQUIRED_ENV_VARS).forEach(([varName, config]) => {
    if (config.required && !isEnvVarSet(varName)) {
      missingVars.push({ varName, config });
      allValid = false;
    } else if (isEnvVarSet(varName)) {
      setVars.push({ varName, config });
    }
  });
  
  // Display set variables
  if (setVars.length > 0) {
    console.log('✅ Configured Variables:');
    setVars.forEach(({ varName, config }) => {
      const value = process.env[varName];
      const displayValue = value.length > 20 ? value.substring(0, 20) + '...' : value;
      console.log(`  ${varName}: ${displayValue}`);
    });
    console.log('');
  }
  
  // Display missing variables
  if (missingVars.length > 0) {
    console.log('❌ Missing Required Variables:');
    missingVars.forEach(({ varName, config }) => {
      console.log(`  ${varName}: ${config.description}`);
      if (config.source) {
        console.log(`    Source: ${config.source}`);
      }
    });
    console.log('');
  }
  
  return allValid;
}

/**
 * Test MSCI integration structure
 */
function testIntegrationStructure() {
  console.log('🧪 Testing Integration Structure...\n');
  
  const requiredFiles = [
    'services/msci.ts',
    'pages/api/msci.ts',
    'scripts/test-msci.js',
    'doc/MSCI_INTEGRATION.md',
    'types/index.ts',
    'lib/database.types.ts',
    'supabase/migrations/001_initial_schema.sql'
  ];
  
  let allFilesExist = true;
  
  requiredFiles.forEach(file => {
    const filePath = path.join(process.cwd(), file);
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      console.log(`  ✅ ${file} (${stats.size} bytes)`);
    } else {
      console.log(`  ❌ ${file} - Missing`);
      allFilesExist = false;
    }
  });
  
  console.log('');
  return allFilesExist;
}

/**
 * Generate setup instructions
 */
function generateSetupInstructions() {
  console.log('📋 Setup Instructions:');
  console.log('======================\n');
  
  console.log('1. MSCI API Access:');
  console.log('   - Contact MSCI: api-support@msci.com');
  console.log('   - Website: https://www.msci.com/api-access');
  console.log('   - Provide: Company details, use case, expected volume');
  console.log('');
  
  console.log('2. Supabase Setup:');
  console.log('   - Create project at: https://supabase.com');
  console.log('   - Get URL and keys from dashboard');
  console.log('   - Run migrations: npm run db:migrate');
  console.log('');
  
  console.log('3. Environment Configuration:');
  console.log('   - Copy .env.example to .env.local');
  console.log('   - Fill in your API credentials');
  console.log('   - Run: node scripts/setup-env.js --validate');
  console.log('');
  
  console.log('4. Test Integration:');
  console.log('   - Start dev server: npm run dev');
  console.log('   - Test API: node scripts/test-msci.js');
  console.log('   - Validate: curl -X POST http://localhost:3000/api/msci');
  console.log('');
}

/**
 * Main function
 */
function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  console.log('🚀 SFDR Navigator - Environment Setup\n');
  
  switch (command) {
    case '--generate':
      const template = generateEnvTemplate();
      const envPath = path.join(process.cwd(), '.env.local');
      
      if (fs.existsSync(envPath)) {
        console.log('⚠️  .env.local already exists. Backup created as .env.local.backup');
        fs.copyFileSync(envPath, envPath + '.backup');
      }
      
      fs.writeFileSync(envPath, template);
      console.log('✅ Generated .env.local template');
      console.log('📝 Please edit .env.local with your actual credentials\n');
      break;
      
    case '--validate':
      const envValid = validateEnvironment();
      const structureValid = testIntegrationStructure();
      
      if (envValid && structureValid) {
        console.log('🎉 All checks passed! Environment is ready.');
        console.log('🚀 You can now start the development server: npm run dev');
      } else {
        console.log('⚠️  Some issues found. Please fix them before proceeding.');
        if (!envValid) {
          console.log('💡 Run: node scripts/setup-env.js --generate to create .env.local template');
        }
      }
      break;
      
    case '--help':
    default:
      console.log('Usage: node scripts/setup-env.js [command]');
      console.log('');
      console.log('Commands:');
      console.log('  --generate    Generate .env.local template');
      console.log('  --validate    Validate environment setup');
      console.log('  --help        Show this help message');
      console.log('');
      generateSetupInstructions();
      break;
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {
  validateEnvironment,
  testIntegrationStructure,
  generateEnvTemplate,
  REQUIRED_ENV_VARS
};

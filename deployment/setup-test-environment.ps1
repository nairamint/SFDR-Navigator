# SFDR Navigator Test Environment Setup Script (PowerShell)
# This script sets up the test environment for backend development in Cursor IDE

param(
    [string]$Action = "full"
)

# Configuration
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir
$EnvFile = Join-Path $ProjectRoot ".env.local"

function Write-Log {
    param([string]$Message)
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $Message" -ForegroundColor Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

# Check prerequisites
function Test-Prerequisites {
    Write-Log "Checking prerequisites..."
    
    # Check Node.js
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Write-Error "Node.js is not installed"
        exit 1
    }
    
    # Check npm
    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
        Write-Error "npm is not installed"
        exit 1
    }
    
    # Check Docker
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-Error "Docker is not installed"
        exit 1
    }
    
    # Check Docker Compose
    if (-not (Get-Command docker-compose -ErrorAction SilentlyContinue)) {
        Write-Error "Docker Compose is not installed"
        exit 1
    }
    
    Write-Success "Prerequisites check passed"
}

# Setup environment file
function Set-Environment {
    Write-Log "Setting up environment configuration..."
    
    if (-not (Test-Path $EnvFile)) {
        Copy-Item (Join-Path $ProjectRoot "env.example") $EnvFile
        Write-Success "Environment file created: $EnvFile"
    } else {
        Write-Warning "Environment file already exists: $EnvFile"
    }
    
    # Generate secure secrets for development
    $JWT_SECRET = -join ((48..57) + (97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})
    $REDIS_PASSWORD = -join ((48..57) + (97..122) | Get-Random -Count 16 | ForEach-Object {[char]$_})
    $POSTGRES_PASSWORD = -join ((48..57) + (97..122) | Get-Random -Count 16 | ForEach-Object {[char]$_})
    
    # Update environment file with generated secrets
    (Get-Content $EnvFile) -replace 'JWT_SECRET=.*', "JWT_SECRET=$JWT_SECRET" | Set-Content $EnvFile
    (Get-Content $EnvFile) -replace 'REDIS_PASSWORD=.*', "REDIS_PASSWORD=$REDIS_PASSWORD" | Set-Content $EnvFile
    (Get-Content $EnvFile) -replace 'POSTGRES_PASSWORD=.*', "POSTGRES_PASSWORD=$POSTGRES_PASSWORD" | Set-Content $EnvFile
    
    # Set development URLs
    (Get-Content $EnvFile) -replace 'NEXT_PUBLIC_APP_URL=.*', "NEXT_PUBLIC_APP_URL=http://localhost:3000" | Set-Content $EnvFile
    (Get-Content $EnvFile) -replace 'NEXT_PUBLIC_SUPABASE_URL=.*', "NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321" | Set-Content $EnvFile
    
    Write-Success "Environment configuration updated"
}

# Install dependencies
function Install-Dependencies {
    Write-Log "Installing Node.js dependencies..."
    
    Set-Location $ProjectRoot
    npm install
    
    Write-Success "Dependencies installed"
}

# Start development services
function Start-DevServices {
    Write-Log "Starting development services..."
    
    # Start PostgreSQL and Redis for development
    docker-compose -f (Join-Path $ScriptDir "docker-compose.dev.yml") up -d postgres redis eventstore
    
    Write-Success "Development services started"
}

# Setup Supabase local development
function Set-Supabase {
    Write-Log "Setting up Supabase local development..."
    
    Set-Location $ProjectRoot
    
    # Initialize Supabase if not already done
    if (-not (Test-Path "supabase")) {
        Write-Warning "Supabase directory not found, initializing..."
        supabase init
    }
    
    # Start Supabase local development
    supabase start
    
    Write-Success "Supabase local development started"
}

# Generate random fund classifications
function New-RandomFunds {
    Write-Log "Generating 20 random fund classifications..."
    
    Set-Location $ProjectRoot
    
    # Create the random funds generation script
    $generateScript = @'
const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Sample data for random generation
const assetManagers = [
  'BlackRock Asset Management',
  'Vanguard Group',
  'State Street Global Advisors',
  'Fidelity Investments',
  'J.P. Morgan Asset Management',
  'Goldman Sachs Asset Management',
  'Morgan Stanley Investment Management',
  'Allianz Global Investors',
  'Amundi Asset Management',
  'PIMCO',
  'T. Rowe Price',
  'Franklin Templeton',
  'Invesco',
  'Schroders',
  'M&G Investment Management',
  'Aberdeen Standard Investments',
  'Janus Henderson Investors',
  'Columbia Threadneedle Investments',
  'Robeco',
  'Impax Asset Management'
];

const assetClasses = [
  'Equity',
  'Fixed Income',
  'Multi-Asset',
  'Alternative Investments',
  'Real Estate',
  'Infrastructure',
  'Private Equity',
  'Venture Capital',
  'Green Bonds',
  'Social Bonds',
  'Sustainability Bonds',
  'Corporate Bonds',
  'Government Bonds',
  'High Yield Bonds',
  'Convertible Bonds',
  'Emerging Market Debt'
];

const geographicFocus = [
  'Global',
  'European Union',
  'United States',
  'United Kingdom',
  'Asia Pacific',
  'Emerging Markets',
  'Developed Markets',
  'Nordic Countries',
  'Switzerland',
  'Germany',
  'France',
  'Netherlands',
  'Japan',
  'China',
  'Latin America',
  'Middle East',
  'Africa'
];

const sustainabilityThemes = [
  'Climate Action',
  'Renewable Energy',
  'Clean Technology',
  'Biodiversity Conservation',
  'Circular Economy',
  'Sustainable Cities',
  'Water Management',
  'Air Quality',
  'Waste Management',
  'Sustainable Materials',
  'Digital Transformation',
  'Financial Inclusion',
  'Healthcare Access',
  'Education Equity',
  'Gender Equality',
  'Labor Standards',
  'Human Rights',
  'Anti-Corruption',
  'Data Privacy',
  'Cybersecurity',
  'Smart Energy',
  'Net Zero',
  'Carbon Neutral',
  'Decarbonization',
  'Climate Adaptation',
  'Resilient Infrastructure',
  'Green Real Estate',
  'Sustainable Transport',
  'Food Security',
  'Forest Conservation',
  'Ocean Conservation',
  'Just Transition',
  'Impact Investing',
  'Stakeholder Capitalism',
  'Responsible Governance',
  'UN SDG Aligned'
];

const sfdrArticles = ['SFDR_ARTICLE_6', 'SFDR_ARTICLE_8', 'SFDR_ARTICLE_9'];

const esgFocusLevels = ['Low', 'Medium', 'High'];

const thirdPartyRatings = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'CCC', 'CC', 'C'];

const currencies = ['EUR', 'USD', 'GBP', 'CHF', 'SEK', 'NOK', 'DKK'];

const distributionPolicies = ['Accumulating', 'Distributing', 'Both'];

const domiciles = [
  'Luxembourg',
  'Ireland',
  'Germany',
  'France',
  'Netherlands',
  'Switzerland',
  'United Kingdom',
  'United States'
];

const sdgs = [
  'SDG 1: No Poverty',
  'SDG 2: Zero Hunger',
  'SDG 3: Good Health and Well-being',
  'SDG 4: Quality Education',
  'SDG 5: Gender Equality',
  'SDG 6: Clean Water and Sanitation',
  'SDG 7: Affordable and Clean Energy',
  'SDG 8: Decent Work and Economic Growth',
  'SDG 9: Industry, Innovation and Infrastructure',
  'SDG 10: Reduced Inequalities',
  'SDG 11: Sustainable Cities and Communities',
  'SDG 12: Responsible Consumption and Production',
  'SDG 13: Climate Action',
  'SDG 14: Life Below Water',
  'SDG 15: Life on Land',
  'SDG 16: Peace, Justice and Strong Institutions',
  'SDG 17: Partnerships for the Goals'
];

function getRandomElement(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomElements(array, count) {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

function generateRandomFund(index) {
  const isin = `XX${String(index + 1).padStart(8, '0')}${Math.random().toString(36).substr(2, 2).toUpperCase()}`;
  const assetManager = getRandomElement(assetManagers);
  const assetClass = getRandomElement(assetClasses);
  const geographicFocus = getRandomElement(geographicFocus);
  const sustainabilityTheme = getRandomElement(sustainabilityThemes);
  const sfdrArticle = getRandomElement(sfdrArticles);
  const primarySDG = getRandomElement(sdgs);
  const secondarySDG = Math.random() > 0.5 ? getRandomElement(sdgs.filter(sdg => sdg !== primarySDG)) : null;
  
  return {
    isin: isin,
    name: `${assetManager} ${sustainabilityTheme} ${assetClass} Fund`,
    manager: assetManager,
    tenant_id: '550e8400-e29b-41d4-a716-446655440000', // Development tenant
    classification_type: sfdrArticle,
    classification_confidence: Math.random() * 0.3 + 0.7, // 0.7 to 1.0
    classification_evidence: JSON.stringify({
      source: 'AI Classification',
      confidence: Math.random() * 0.3 + 0.7,
      methodology: 'Machine Learning Model v2.1',
      features: ['fund_name', 'investment_objective', 'sustainability_theme'],
      timestamp: new Date().toISOString()
    }),
    regulatory_compliance: JSON.stringify({
      sfdr_article: sfdrArticle.replace('SFDR_', ''),
      taxonomy_alignment: Math.random() * 0.4 + 0.6, // 0.6 to 1.0
      esg_focus: {
        environmental: getRandomElement(esgFocusLevels),
        social: getRandomElement(esgFocusLevels),
        governance: getRandomElement(esgFocusLevels)
      },
      primary_sdg: primarySDG,
      secondary_sdg: secondarySDG,
      sustainability_theme: sustainabilityTheme,
      geographic_focus: geographicFocus,
      asset_class: assetClass
    }),
    human_attestation: JSON.stringify({
      attested: Math.random() > 0.3, // 70% attested
      attested_by: Math.random() > 0.5 ? 'compliance_officer' : 'ai_system',
      attested_at: new Date().toISOString(),
      review_notes: Math.random() > 0.7 ? 'Manual review completed' : null
    }),
    metadata: JSON.stringify({
      aum_million_eur: Math.floor(Math.random() * 5000) + 10,
      inception_date: new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 24 * 365 * 5).toISOString().split('T')[0],
      expense_ratio_percent: Math.random() * 2 + 0.1,
      third_party_esg_rating: getRandomElement(thirdPartyRatings),
      minimum_investment_eur: [1000, 5000, 10000, 25000, 50000, 100000][Math.floor(Math.random() * 6)],
      currency: getRandomElement(currencies),
      distribution_policy: getRandomElement(distributionPolicies),
      domicile: getRandomElement(domiciles),
      ucits_compliant: Math.random() > 0.3,
      impact_measurement: Math.random() > 0.4,
      data_collection_date: new Date().toISOString().split('T')[0],
      validation_status: Math.random() > 0.2 ? 'Validated' : 'Pending'
    })
  };
}

async function generateRandomFunds() {
  console.log('🎲 Generating 20 random fund classifications...');
  
  try {
    const funds = [];
    
    // Generate 20 random funds
    for (let i = 0; i < 20; i++) {
      const fund = generateRandomFund(i);
      funds.push(fund);
      console.log(`📊 Generated fund ${i + 1}/20: ${fund.name}`);
    }
    
    // Insert funds into database
    console.log('\n💾 Inserting funds into database...');
    
    const { data, error } = await supabase
      .from('funds')
      .insert(funds);
    
    if (error) {
      console.error('❌ Error inserting funds:', error);
      throw error;
    }
    
    console.log('✅ Successfully inserted 20 random fund classifications!');
    
    // Display summary
    console.log('\n📋 Fund Classification Summary:');
    console.log('==============================');
    
    const articleCounts = {};
    const themeCounts = {};
    const geographicCounts = {};
    
    funds.forEach(fund => {
      const article = fund.classification_type;
      const theme = JSON.parse(fund.regulatory_compliance).sustainability_theme;
      const geo = JSON.parse(fund.regulatory_compliance).geographic_focus;
      
      articleCounts[article] = (articleCounts[article] || 0) + 1;
      themeCounts[theme] = (themeCounts[theme] || 0) + 1;
      geographicCounts[geo] = (geographicCounts[geo] || 0) + 1;
    });
    
    console.log('\nSFDR Article Distribution:');
    Object.entries(articleCounts).forEach(([article, count]) => {
      console.log(`  ${article}: ${count} funds`);
    });
    
    console.log('\nTop Sustainability Themes:');
    Object.entries(themeCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .forEach(([theme, count]) => {
        console.log(`  ${theme}: ${count} funds`);
      });
    
    console.log('\nGeographic Distribution:');
    Object.entries(geographicCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .forEach(([geo, count]) => {
        console.log(`  ${geo}: ${count} funds`);
      });
    
  } catch (error) {
    console.error('❌ Error generating random funds:', error);
  }
}

generateRandomFunds();
'@

    # Create scripts directory if it doesn't exist
    if (-not (Test-Path "scripts")) {
        New-Item -ItemType Directory -Path "scripts"
    }
    
    # Write the script to file
    $generateScript | Out-File -FilePath "scripts/generate-random-funds.js" -Encoding UTF8
    
    Write-Success "Random funds generation script created"
}

# Seed database with random funds
function Seed-Database {
    Write-Log "Seeding database with 20 random fund classifications..."
    
    Set-Location $ProjectRoot
    
    # Run the random funds generation script
    node scripts/generate-random-funds.js
    
    Write-Success "Database seeded with 20 random fund classifications"
}

# Setup Cursor IDE hooks
function Set-CursorHooks {
    Write-Log "Setting up Cursor IDE hooks..."
    
    # Create .cursorrules file for project-specific rules
    $cursorRules = @'
# SFDR Navigator - Cursor IDE Rules

## Project Context
This is a Next.js application for SFDR (Sustainable Finance Disclosure Regulation) compliance.
The project uses TypeScript, Supabase, and various AI/ML services for document processing and compliance analysis.

## Code Style
- Use TypeScript for all new code
- Follow Next.js 14+ conventions
- Use functional components with hooks
- Implement proper error handling and logging
- Add JSDoc comments for complex functions

## Architecture
- Services are in /services directory
- API routes are in /pages/api
- Database types are in /lib/database.types.ts
- Use Supabase for database operations
- Implement proper tenant isolation

## Testing
- Write unit tests for services
- Write integration tests for API endpoints
- Use Jest for testing framework
- Mock external dependencies

## Security
- Always validate input data
- Implement proper authentication
- Use environment variables for secrets
- Follow OWASP guidelines

## Performance
- Optimize database queries
- Implement proper caching
- Use pagination for large datasets
- Monitor API response times

## Fund Classification
- Support SFDR Article 6, 8, and 9 classifications
- Implement ESG focus scoring (Environmental, Social, Governance)
- Track taxonomy alignment percentages
- Maintain audit trails for classification changes
- Support multiple sustainability themes and SDGs
'@

    $cursorRules | Out-File -FilePath (Join-Path $ProjectRoot ".cursorrules") -Encoding UTF8
    
    Write-Success "Cursor IDE hooks configured"
}

# Health check
function Test-Health {
    Write-Log "Performing health check..."
    
    # Check if services are running
    $containers = docker ps --format "table {{.Names}}" 2>$null
    
    if ($containers -match "sfdr-postgres-dev") {
        Write-Success "PostgreSQL is running"
    } else {
        Write-Error "PostgreSQL is not running"
    }
    
    if ($containers -match "sfdr-redis-dev") {
        Write-Success "Redis is running"
    } else {
        Write-Error "Redis is not running"
    }
    
    if ($containers -match "sfdr-eventstore-dev") {
        Write-Success "Event Store is running"
    } else {
        Write-Error "Event Store is not running"
    }
    
    # Check Supabase
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:54321/health" -UseBasicParsing -TimeoutSec 5
        Write-Success "Supabase is running"
    } catch {
        Write-Error "Supabase is not running"
    }
    
    # Check application
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3000/api/health" -UseBasicParsing -TimeoutSec 5
        Write-Success "Application is running"
    } catch {
        Write-Warning "Application is not running (start with: npm run dev)"
    }
}

# Display setup info
function Show-Info {
    Write-Host ""
    Write-Success "🎉 Test environment setup completed!"
    Write-Host ""
    Write-Log "Environment Information:"
    Write-Host "  - Application URL: http://localhost:3000"
    Write-Host "  - Supabase Studio: http://localhost:54323"
    Write-Host "  - PostgreSQL: localhost:5432"
    Write-Host "  - Event Store: localhost:5433"
    Write-Host "  - Redis: localhost:6379"
    Write-Host ""
    Write-Log "Fund Classifications:"
    Write-Host "  - 20 random funds generated with SFDR Article 6/8/9 classifications"
    Write-Host "  - Various sustainability themes and ESG focus levels"
    Write-Host "  - Geographic distribution across multiple regions"
    Write-Host "  - Taxonomy alignment percentages and SDG mappings"
    Write-Host ""
    Write-Log "Next Steps:"
    Write-Host "  1. Start the application: npm run dev"
    Write-Host "  2. Open Supabase Studio: http://localhost:54323"
    Write-Host "  3. View fund classifications in the database"
    Write-Host "  4. Run tests: npm run test"
    Write-Host "  5. Check health: http://localhost:3000/api/health"
    Write-Host ""
    Write-Log "Useful Commands:"
    Write-Host "  - View logs: docker-compose -f deployment/docker-compose.dev.yml logs -f"
    Write-Host "  - Stop services: docker-compose -f deployment/docker-compose.dev.yml down"
    Write-Host "  - Reset database: supabase db reset"
    Write-Host "  - Regenerate funds: node scripts/generate-random-funds.js"
    Write-Host ""
}

# Main setup function
function Start-Setup {
    Write-Host "🚀 SFDR Navigator Test Environment Setup" -ForegroundColor Cyan
    Write-Host "=======================================" -ForegroundColor Cyan
    Write-Host ""
    
    Test-Prerequisites
    Set-Environment
    Install-Dependencies
    Start-DevServices
    Set-Supabase
    New-RandomFunds
    Seed-Database
    Set-CursorHooks
    Test-Health
    Show-Info
}

# Handle script arguments
switch ($Action) {
    "env-only" {
        Set-Environment
    }
    "services" {
        Start-DevServices
        Set-Supabase
    }
    "seed" {
        Seed-Database
    }
    "funds" {
        New-RandomFunds
        Seed-Database
    }
    "full" {
        Start-Setup
    }
    default {
        Write-Host "Usage: .\setup-test-environment.ps1 [Action]"
        Write-Host ""
        Write-Host "Actions:"
        Write-Host "  full      - Complete setup (default)"
        Write-Host "  env-only  - Only setup environment"
        Write-Host "  services  - Only start services"
        Write-Host "  seed      - Only seed database"
        Write-Host "  funds     - Only generate random funds"
        Write-Host ""
    }
}

#!/bin/bash

# SFDR Navigator Test Environment Setup Script
# This script sets up the test environment for backend development in Cursor IDE

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_ROOT/.env.local"

log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check prerequisites
check_prerequisites() {
    log "Checking prerequisites..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        error "Node.js is not installed"
        exit 1
    fi
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        error "npm is not installed"
        exit 1
    fi
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        error "Docker is not installed"
        exit 1
    fi
    
    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        error "Docker Compose is not installed"
        exit 1
    fi
    
    success "Prerequisites check passed"
}

# Setup environment file
setup_environment() {
    log "Setting up environment configuration..."
    
    if [[ ! -f "$ENV_FILE" ]]; then
        cp "$PROJECT_ROOT/env.example" "$ENV_FILE"
        success "Environment file created: $ENV_FILE"
    else
        warning "Environment file already exists: $ENV_FILE"
    fi
    
    # Generate secure secrets for development
    JWT_SECRET=$(openssl rand -hex 32)
    REDIS_PASSWORD=$(openssl rand -hex 16)
    POSTGRES_PASSWORD=$(openssl rand -hex 16)
    
    # Update environment file with generated secrets
    sed -i.bak "s/JWT_SECRET=.*/JWT_SECRET=$JWT_SECRET/" "$ENV_FILE"
    sed -i.bak "s/REDIS_PASSWORD=.*/REDIS_PASSWORD=$REDIS_PASSWORD/" "$ENV_FILE"
    sed -i.bak "s/POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$POSTGRES_PASSWORD/" "$ENV_FILE"
    
    # Set development URLs
    sed -i.bak "s|NEXT_PUBLIC_APP_URL=.*|NEXT_PUBLIC_APP_URL=http://localhost:3000|" "$ENV_FILE"
    sed -i.bak "s|NEXT_PUBLIC_SUPABASE_URL=.*|NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321|" "$ENV_FILE"
    
    success "Environment configuration updated"
}

# Install dependencies
install_dependencies() {
    log "Installing Node.js dependencies..."
    
    cd "$PROJECT_ROOT"
    npm install
    
    success "Dependencies installed"
}

# Start development services
start_dev_services() {
    log "Starting development services..."
    
    # Start PostgreSQL and Redis for development
    docker-compose -f "$SCRIPT_DIR/docker-compose.dev.yml" up -d postgres redis eventstore
    
    success "Development services started"
}

# Setup Supabase local development
setup_supabase() {
    log "Setting up Supabase local development..."
    
    cd "$PROJECT_ROOT"
    
    # Initialize Supabase if not already done
    if [[ ! -d "supabase" ]]; then
        warning "Supabase directory not found, initializing..."
        supabase init
    fi
    
    # Start Supabase local development
    supabase start
    
    success "Supabase local development started"
}

# Generate random fund classifications
generate_random_funds() {
    log "Generating 20 random fund classifications..."
    
    cd "$PROJECT_ROOT"
    
    # Create the random funds generation script
    cat > scripts/generate-random-funds.js << 'EOF'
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
EOF

    success "Random funds generation script created"
}

# Seed database with random funds
seed_database() {
    log "Seeding database with 20 random fund classifications..."
    
    cd "$PROJECT_ROOT"
    
    # Run the random funds generation script
    node scripts/generate-random-funds.js
    
    success "Database seeded with 20 random fund classifications"
}

# Setup Cursor IDE hooks
setup_cursor_hooks() {
    log "Setting up Cursor IDE hooks..."
    
    # Create .cursorrules file for project-specific rules
    cat > "$PROJECT_ROOT/.cursorrules" << 'EOF'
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
EOF

    success "Cursor IDE hooks configured"
}

# Health check
health_check() {
    log "Performing health check..."
    
    # Check if services are running
    if docker ps | grep -q "sfdr-postgres-dev"; then
        success "PostgreSQL is running"
    else
        error "PostgreSQL is not running"
    fi
    
    if docker ps | grep -q "sfdr-redis-dev"; then
        success "Redis is running"
    else
        error "Redis is not running"
    fi
    
    if docker ps | grep -q "sfdr-eventstore-dev"; then
        success "Event Store is running"
    else
        error "Event Store is not running"
    fi
    
    # Check Supabase
    if curl -f http://localhost:54321/health >/dev/null 2>&1; then
        success "Supabase is running"
    else
        error "Supabase is not running"
    fi
    
    # Check application
    if curl -f http://localhost:3000/api/health >/dev/null 2>&1; then
        success "Application is running"
    else
        warning "Application is not running (start with: npm run dev)"
    fi
}

# Display setup info
display_info() {
    echo ""
    success "🎉 Test environment setup completed!"
    echo ""
    log "Environment Information:"
    echo "  - Application URL: http://localhost:3000"
    echo "  - Supabase Studio: http://localhost:54323"
    echo "  - PostgreSQL: localhost:5432"
    echo "  - Event Store: localhost:5433"
    echo "  - Redis: localhost:6379"
    echo ""
    log "Fund Classifications:"
    echo "  - 20 random funds generated with SFDR Article 6/8/9 classifications"
    echo "  - Various sustainability themes and ESG focus levels"
    echo "  - Geographic distribution across multiple regions"
    echo "  - Taxonomy alignment percentages and SDG mappings"
    echo ""
    log "Next Steps:"
    echo "  1. Start the application: npm run dev"
    echo "  2. Open Supabase Studio: http://localhost:54323"
    echo "  3. View fund classifications in the database"
    echo "  4. Run tests: npm run test"
    echo "  5. Check health: http://localhost:3000/api/health"
    echo ""
    log "Useful Commands:"
    echo "  - View logs: docker-compose -f deployment/docker-compose.dev.yml logs -f"
    echo "  - Stop services: docker-compose -f deployment/docker-compose.dev.yml down"
    echo "  - Reset database: supabase db reset"
    echo "  - Regenerate funds: node scripts/generate-random-funds.js"
    echo ""
}

# Main setup function
main() {
    echo "🚀 SFDR Navigator Test Environment Setup"
    echo "======================================="
    echo ""
    
    check_prerequisites
    setup_environment
    install_dependencies
    start_dev_services
    setup_supabase
    generate_random_funds
    seed_database
    setup_cursor_hooks
    health_check
    display_info
}

# Handle script arguments
case "${1:-}" in
    --help|-h)
        echo "Usage: $0 [OPTIONS]"
        echo ""
        echo "Options:"
        echo "  --help, -h     Show this help message"
        echo "  --env-only     Only setup environment"
        echo "  --services     Only start services"
        echo "  --seed         Only seed database"
        echo "  --funds        Only generate random funds"
        echo ""
        ;;
    --env-only)
        setup_environment
        ;;
    --services)
        start_dev_services
        setup_supabase
        ;;
    --seed)
        seed_database
        ;;
    --funds)
        generate_random_funds
        seed_database
        ;;
    "")
        main
        ;;
    *)
        error "Unknown option: $1"
        echo "Use --help for usage information"
        exit 1
        ;;
esac

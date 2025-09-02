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
  console.log('ðŸŽ² Generating 20 random fund classifications...');
  
  try {
    const funds = [];
    
    // Generate 20 random funds
    for (let i = 0; i < 20; i++) {
      const fund = generateRandomFund(i);
      funds.push(fund);
      console.log(`ðŸ“Š Generated fund ${i + 1}/20: ${fund.name}`);
    }
    
    // Insert funds into database
    console.log('\nðŸ’¾ Inserting funds into database...');
    
    const { data, error } = await supabase
      .from('funds')
      .insert(funds);
    
    if (error) {
      console.error('âŒ Error inserting funds:', error);
      throw error;
    }
    
    console.log('âœ… Successfully inserted 20 random fund classifications!');
    
    // Display summary
    console.log('\nðŸ“‹ Fund Classification Summary:');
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
    console.error('âŒ Error generating random funds:', error);
  }
}

generateRandomFunds();

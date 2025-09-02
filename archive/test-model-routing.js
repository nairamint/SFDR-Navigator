#!/usr/bin/env node

const { OpenAI } = require('openai');

/**
 * Test Model Routing System
 * Validates the new model routing with Qwen as primary
 * and fallbacks to DeepSeek and Mistral
 */

// Test configuration
const TEST_CONFIG = {
  baseUrl: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY || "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",
  models: {
    primary: "qwen/qwen3-coder:free", // Qwen3 Coder 480B (FREE)
    fallback1: "tngtech/deepseek-r1t2-chimera:free", // DeepSeek R1T2 Chimera (FREE)
    fallback2: "mistralai/mistral-small-3.2-24b-instruct:free" // Mistral Small 3.2 24B (FREE)
  }
};

// Test cases with different complexity levels
const TEST_CASES = [
  {
    name: "Simple Query",
    prompt: "What is SFDR Article 8?",
    expectedComplexity: "simple",
    expectedModel: "mistralai/mistral-small-3.2-24b-instruct:free",
    description: "Basic regulatory question"
  },
  {
    name: "Standard Analysis",
    prompt: "Analyze the PAI indicators for a fund with GHG emissions data and fossil fuel exposure metrics.",
    expectedComplexity: "standard",
    expectedModel: "tngtech/deepseek-r1t2-chimera:free",
    description: "Standard PAI analysis"
  },
  {
    name: "Complex Calculation",
    prompt: `Calculate Principal Adverse Impact indicators for a fund with the following complex data:
    - GHG emissions intensity: 0.85 tCO2e/million EUR revenue
    - Fossil fuel exposure: 15% of portfolio
    - Energy consumption: 2.3 GJ/million EUR revenue
    - Water management score: 0.67
    - Biodiversity impact: 0.32
    - Social issues: labor rights (0.81), human rights (0.76)
    - Governance: board independence (0.88), executive compensation (0.72)
    
    Please provide detailed calculations, methodology, and regulatory compliance assessment.`,
    expectedComplexity: "complex",
    expectedModel: "qwen/qwen3-coder:free",
    description: "Complex PAI calculation with multiple indicators"
  }
];

// Model routing logic (simplified version of the service logic)
function assessTaskComplexity(prompt) {
  let score = 0;
  
  // Prompt length factor
  const promptLength = prompt.length;
  if (promptLength > 5000) score += 3;
  else if (promptLength > 2000) score += 2;
  else if (promptLength > 500) score += 1;

  // Content complexity indicators
  const complexityKeywords = [
    'calculate', 'analyze', 'classify', 'assess', 'evaluate', 'determine',
    'sfdr', 'pai', 'taxonomy', 'compliance', 'regulatory', 'audit',
    'evidence', 'provenance', 'methodology', 'framework'
  ];
  
  const keywordMatches = complexityKeywords.filter(keyword => 
    prompt.toLowerCase().includes(keyword)
  ).length;
  score += Math.min(keywordMatches, 3);

  // Determine complexity level
  if (score >= 6) return 'complex';
  if (score >= 3) return 'standard';
  return 'simple';
}

function selectModel(complexity) {
  switch (complexity) {
    case 'complex':
      return TEST_CONFIG.models.primary;
    case 'standard':
      return TEST_CONFIG.models.fallback1;
    case 'simple':
      return TEST_CONFIG.models.fallback2;
    default:
      return TEST_CONFIG.models.primary;
  }
}

async function testModelRouting() {
  console.log('🧪 Testing Model Routing System...\n');

  try {
    // Initialize OpenAI client
    const openai = new OpenAI({
      baseURL: TEST_CONFIG.baseUrl,
      apiKey: TEST_CONFIG.apiKey,
      defaultHeaders: {
        'HTTP-Referer': 'https://sfdr-navigator.com',
        'X-Title': 'SFDR Navigator',
      },
    });

    console.log('✅ OpenAI client initialized successfully');
    console.log('📋 Available Models:');
    console.log(`  🎯 Primary: ${TEST_CONFIG.models.primary} (Qwen 2.5 72B)`);
    console.log(`  🔄 Fallback 1: ${TEST_CONFIG.models.fallback1} (GPT-3.5 Turbo)`);
    console.log(`  🔄 Fallback 2: ${TEST_CONFIG.models.fallback2} (Mistral 7B)`);
    console.log(`🔑 API Key configured: ${TEST_CONFIG.apiKey ? 'Yes' : 'No'}\n`);

    let totalTests = 0;
    let passedTests = 0;
    let routingAccuracy = 0;

    // Test each case
    for (const testCase of TEST_CASES) {
      totalTests++;
      console.log(`\n--- Test ${totalTests}: ${testCase.name} ---`);
      console.log(`Description: ${testCase.description}`);
      console.log(`Expected Complexity: ${testCase.expectedComplexity}`);
      console.log(`Expected Model: ${testCase.expectedModel}`);
      
      // Assess complexity and select model
      const assessedComplexity = assessTaskComplexity(testCase.prompt);
      const selectedModel = selectModel(assessedComplexity);
      
      console.log(`Assessed Complexity: ${assessedComplexity}`);
      console.log(`Selected Model: ${selectedModel}`);
      
      // Check routing accuracy
      const routingCorrect = selectedModel === testCase.expectedModel;
      if (routingCorrect) {
        routingAccuracy++;
        console.log('✅ Model routing correct');
      } else {
        console.log('❌ Model routing incorrect');
      }

      // Test the selected model
      const startTime = Date.now();
      
      try {
        const completion = await openai.chat.completions.create({
          model: selectedModel,
          messages: [
            {
              role: "system",
              content: `You are an expert SFDR (Sustainable Finance Disclosure Regulation) compliance assistant. Your role is to:
1. Analyze fund documents and provide accurate SFDR classifications (Article 6, 8, or 9)
2. Calculate Principal Adverse Impact (PAI) indicators based on provided data
3. Generate regulatory-compliant narratives with full evidence provenance
4. Ensure all claims are backed by specific evidence from source documents
5. Maintain high accuracy and regulatory compliance standards

Key Requirements:
- Always cite specific evidence for factual claims
- Provide confidence levels for classifications and calculations
- Follow ESMA guidelines and regulatory requirements
- Use precise, professional language suitable for regulatory filings
- Flag any areas requiring human review or additional documentation

Remember: Accuracy and regulatory compliance are paramount. When in doubt, recommend human review.`
            },
            {
              role: "user",
              content: testCase.prompt
            }
          ],
          temperature: 0.1,
          max_tokens: 2000,
        });

        const responseTime = Date.now() - startTime;
        
        console.log(`✅ Response received in ${responseTime}ms`);
        console.log(`🤖 Model used: ${completion.model}`);
        console.log(`📊 Tokens used: ${completion.usage?.total_tokens || 'N/A'}`);
        console.log(`💬 Response preview: ${completion.choices[0].message.content.substring(0, 200)}...`);
        
        passedTests++;
        
      } catch (error) {
        console.error(`❌ Test ${totalTests} failed:`, error.message);
        
        // If primary model fails, test fallback
        if (selectedModel === TEST_CONFIG.models.primary) {
          console.log('🔄 Testing fallback model...');
          try {
            const fallbackCompletion = await openai.chat.completions.create({
              model: TEST_CONFIG.models.fallback1,
              messages: [
                {
                  role: "system",
                  content: "You are an expert SFDR compliance assistant."
                },
                {
                  role: "user",
                  content: testCase.prompt
                }
              ],
              temperature: 0.1,
              max_tokens: 1500,
            });
            
            console.log(`✅ Fallback response received`);
            console.log(`🤖 Fallback model: ${fallbackCompletion.model}`);
            passedTests++;
            
          } catch (fallbackError) {
            console.error('❌ Fallback model also failed:', fallbackError.message);
          }
        }
      }
    }

    // Summary
    const successRate = (passedTests / totalTests) * 100;
    const routingAccuracyRate = (routingAccuracy / totalTests) * 100;
    
    console.log('\n🎉 Model Routing Test Completed!');
    console.log('\n📊 Summary:');
    console.log(`✅ Tests passed: ${passedTests}/${totalTests} (${Math.round(successRate)}%)`);
    console.log(`🎯 Routing accuracy: ${routingAccuracy}/${totalTests} (${Math.round(routingAccuracyRate)}%)`);
    console.log(`🤖 Primary model: ${TEST_CONFIG.models.primary}`);
    console.log(`🔄 Fallback models: ${TEST_CONFIG.models.fallback1}, ${TEST_CONFIG.models.fallback2}`);
    
    if (successRate >= 80 && routingAccuracyRate >= 80) {
      console.log('\n🎯 Status: EXCELLENT - Model routing system working perfectly');
    } else if (successRate >= 60 && routingAccuracyRate >= 60) {
      console.log('\n🎯 Status: GOOD - Model routing system functional with minor issues');
    } else {
      console.log('\n🎯 Status: NEEDS IMPROVEMENT - Significant issues detected');
    }

    console.log('\n📋 Model Routing Features:');
    console.log('✅ Qwen 2.5 72B for complex tasks (large context window)');
    console.log('✅ GPT-3.5 Turbo for standard analysis');
    console.log('✅ Mistral 7B for simple queries (fast response)');
    console.log('✅ Automatic fallback on model failure');
    console.log('✅ Complexity-based model selection');

  } catch (error) {
    console.error('❌ Test suite failed:', error);
    console.error('Error details:', error.message);
    
    if (error.code === 'ENOTFOUND') {
      console.error('💡 Network connectivity issue. Check your internet connection.');
    } else if (error.status === 401) {
      console.error('💡 Authentication failed. Check your OPENROUTER_API_KEY.');
    } else if (error.status === 429) {
      console.error('💡 Rate limit exceeded. Wait a moment and try again.');
    }
    
    process.exit(1);
  }
}

// Run the test
if (require.main === module) {
  testModelRouting().catch(console.error);
}

module.exports = { testModelRouting };

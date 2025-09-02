const { MCPOrchestrator } = require('../services/orchestrator');
const { PAICalculationEngine } = require('../services/agents/pai-engine');
const { MSCIService } = require('../services/msci');

// Mock audit logger
const mockAuditLogger = {
  log: async (tenantId, userId, action, resource, details) => {
    console.log(`[AUDIT] ${action} - ${resource}:`, details);
  }
};

// Mock MSCI service
const mockMSCIService = {
  getESGData: async (isin, context) => ({
    isin,
    esgScore: 75,
    esgRating: 'A',
    esgCategory: 'ESG Leader',
    climateScore: 80,
    climateRating: 'A',
    governanceScore: 70,
    governanceRating: 'A',
    socialScore: 75,
    socialRating: 'A',
    controversyScore: 2,
    controversyRating: 'Low',
    lastUpdated: new Date().toISOString(),
    dataSource: 'MSCI'
  })
};

async function testOrchestrator() {
  console.log('🚀 Testing MCP Orchestrator...\n');

  // Initialize orchestrator
  const orchestrator = new MCPOrchestrator({
    maxConcurrentExecutions: 5,
    maxRetries: 3,
    retryDelay: 1000,
    executionTimeout: 300000,
    auditEnabled: true,
  }, mockAuditLogger);

  // Create and register PAI Engine agent
  const paiEngine = new PAICalculationEngine(mockMSCIService);
  orchestrator.registerAgent(paiEngine);

  console.log('✅ Agents registered:', orchestrator.getRegisteredAgents().map(a => a.name));

  // Define a simple SFDR compliance pipeline
  const pipeline = {
    id: 'sfdr-compliance-v1',
    name: 'SFDR Compliance Pipeline',
    description: 'End-to-end SFDR compliance processing pipeline',
    version: '1.0.0',
    createdBy: 'system',
    createdAt: new Date().toISOString(),
    nodes: [
      {
        id: 'pai-calculation',
        agentId: paiEngine.id,
        name: 'PAI Calculation',
        dependencies: [],
        inputMapping: {
          fundData: 'input.fundData',
          msciData: 'input.msciData',
          tenantId: 'input.tenantId'
        },
        outputMapping: {
          paiIndicators: 'output.paiIndicators',
          calculations: 'output.calculations',
          confidence: 'output.confidence'
        },
        config: {
          methodology: 'MSCI SFDR PAI Framework v1.0'
        }
      }
    ]
  };

  // Sample input data
  const input = {
    fundData: {
      isin: 'US0378331005',
      name: 'Sample Fund',
      manager: 'Sample Asset Manager',
      assets: 1000000000,
      holdings: [
        {
          isin: 'US0378331005',
          weight: 0.05,
          sector: 'Technology',
          country: 'US'
        },
        {
          isin: 'US88160R1014',
          weight: 0.03,
          sector: 'Oil & Gas',
          country: 'US'
        },
        {
          isin: 'US0231351067',
          weight: 0.04,
          sector: 'Financial Services',
          country: 'US'
        }
      ]
    },
    msciData: {
      isin: 'US0378331005',
      esgScore: 75,
      esgRating: 'A',
      esgCategory: 'ESG Leader',
      climateScore: 80,
      climateRating: 'A',
      governanceScore: 70,
      governanceRating: 'A',
      socialScore: 75,
      socialRating: 'A',
      controversyScore: 2,
      controversyRating: 'Low',
      lastUpdated: new Date().toISOString(),
      dataSource: 'MSCI'
    },
    tenantId: 'test-tenant-123',
    userId: 'test-user-456'
  };

  console.log('📋 Pipeline Definition:');
  console.log(`- Name: ${pipeline.name}`);
  console.log(`- Version: ${pipeline.version}`);
  console.log(`- Nodes: ${pipeline.nodes.length}`);
  console.log(`- Fund: ${input.fundData.name} (${input.fundData.isin})`);
  console.log(`- Holdings: ${input.fundData.holdings.length} positions\n`);

  try {
    // Execute pipeline
    console.log('🔄 Executing pipeline...');
    const result = await orchestrator.executePipeline(pipeline, input, {
      tenantId: input.tenantId,
      userId: input.userId
    });

    if (result.success) {
      console.log('✅ Pipeline execution started successfully');
      console.log(`- Execution ID: ${result.data.id}`);
      console.log(`- Status: ${result.data.status}`);
      console.log(`- Start Time: ${result.data.startTime}`);
      console.log(`- Request ID: ${result.metadata.requestId}\n`);

      // Poll for completion
      console.log('⏳ Polling for completion...');
      let execution = result.data;
      let attempts = 0;
      const maxAttempts = 30; // 30 seconds max

      while (execution.status === 'RUNNING' && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        execution = await orchestrator.getExecutionStatus(result.data.id);
        attempts++;
        
        if (execution) {
          const completedNodes = execution.nodes.filter(n => n.status === 'COMPLETED').length;
          const failedNodes = execution.nodes.filter(n => n.status === 'FAILED').length;
          console.log(`  Progress: ${completedNodes}/${execution.nodes.length} completed, ${failedNodes} failed`);
        }
      }

      if (execution) {
        console.log(`\n📊 Final Execution Status: ${execution.status}`);
        console.log(`- End Time: ${execution.endTime || 'N/A'}`);
        console.log(`- Total Nodes: ${execution.nodes.length}`);
        console.log(`- Completed: ${execution.nodes.filter(n => n.status === 'COMPLETED').length}`);
        console.log(`- Failed: ${execution.nodes.filter(n => n.status === 'FAILED').length}`);

        // Show results
        if (execution.status === 'COMPLETED') {
          console.log('\n🎯 Pipeline Results:');
          execution.nodes.forEach(node => {
            if (node.status === 'COMPLETED' && node.output) {
              console.log(`\n📈 ${node.id}:`);
              if (node.output.paiIndicators) {
                console.log(`  - PAI Indicators: ${node.output.paiIndicators.length}`);
                console.log(`  - Overall Confidence: ${(node.output.confidence * 100).toFixed(1)}%`);
                
                // Show first few indicators
                node.output.paiIndicators.slice(0, 3).forEach(indicator => {
                  console.log(`    • ${indicator.name}: ${indicator.value.toFixed(2)} ${indicator.unit} (${(indicator.confidence * 100).toFixed(0)}% confidence)`);
                });
              }
            }
          });
        }
      }

    } else {
      console.error('❌ Pipeline execution failed:', result.error);
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
  }

  // Show active executions
  const activeExecutions = orchestrator.getActiveExecutions();
  console.log(`\n📋 Active Executions: ${activeExecutions.length}`);

  console.log('\n✨ Test completed!');
}

// Run the test
if (require.main === module) {
  testOrchestrator().catch(console.error);
}

module.exports = { testOrchestrator };

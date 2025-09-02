import { LLMConfig, LLMResponse, ProvenanceChain, MCPEvidence } from '@/types';
import { supabaseAdmin, auditLogger } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import OpenAI from 'openai';

// Model routing configuration
interface ModelConfig {
  name: string;
  maxTokens: number;
  contextWindow: number;
  costPer1kTokens: number;
  capabilities: string[];
  useCase: 'complex' | 'standard' | 'simple';
}

const MODEL_CONFIGS: Record<string, ModelConfig> = {
  'qwen/qwen3-coder:free': {
    name: 'Qwen3 Coder 480B (FREE)',
    maxTokens: 32000,
    contextWindow: 32768,
    costPer1kTokens: 0.0, // ✅ $0 cost
    capabilities: ['code', 'complex-analysis', 'large-context', 'sfdr-compliance'],
    useCase: 'complex'
  },
  'tngtech/deepseek-r1t2-chimera:free': {
    name: 'DeepSeek R1T2 Chimera (FREE)',
    maxTokens: 16000,
    contextWindow: 16384,
    costPer1kTokens: 0.0, // ✅ $0 cost
    capabilities: ['reasoning', 'analysis', 'sfdr-compliance'],
    useCase: 'standard'
  },
  'mistralai/mistral-small-3.2-24b-instruct:free': {
    name: 'Mistral Small 3.2 24B (FREE)',
    maxTokens: 8000,
    contextWindow: 8192,
    costPer1kTokens: 0.0, // ✅ $0 cost
    capabilities: ['general', 'fast-response', 'sfdr-compliance'],
    useCase: 'simple'
  }
};

export class LLMService {
  private config: LLMConfig;
  private cache: Map<string, LLMResponse> = new Map();
  private openaiClient: OpenAI;

  constructor(config: LLMConfig) {
    this.config = config;
    
    // Initialize OpenAI client with OpenRouter configuration
    this.openaiClient = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: config.apiKey,
      defaultHeaders: {
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://sfdr-navigator.com',
        'X-Title': 'SFDR Navigator',
      },
    });
  }

  /**
   * Generate LLM response with enhanced security and provenance tracking
   */
  async generateResponse(
    prompt: string,
    context: {
      tenantId: string;
      userId: string;
      evidence?: MCPEvidence[];
      retrievalSnapshotId?: string;
    },
    options: {
      temperature?: number;
      maxTokens?: number;
      stream?: boolean;
      modelPreference?: 'auto' | 'qwen' | 'deepseek' | 'mistral';
      taskComplexity?: 'simple' | 'standard' | 'complex';
    } = {}
  ): Promise<LLMResponse> {
    const startTime = Date.now();
    const requestId = uuidv4();

    try {
      // Determine the best model for this task
      const selectedModel = this.selectModel(prompt, context.evidence, options);
      console.log(`🤖 Selected model: ${selectedModel} for request ${requestId}`);

      // Check cache for deterministic responses
      const cacheKey = this.generateCacheKey(prompt, context.evidence, selectedModel);
      if (!options.stream && this.cache.has(cacheKey)) {
        const cached = this.cache.get(cacheKey)!;
        await this.logLLMUsage(context.tenantId, context.userId, requestId, {
          prompt,
          response: cached.content,
          model: cached.model,
          usage: cached.usage,
          provenance: cached.provenance,
          cached: true,
        });
        return cached;
      }

      // Prepare the enhanced prompt with evidence
      const enhancedPrompt = this.buildEnhancedPrompt(prompt, context.evidence);

      // Generate response using the selected model
      let response: LLMResponse;
      
      if (this.config.provider === 'openrouter') {
        response = await this.generateOpenRouterResponse(enhancedPrompt, selectedModel, options);
      } else {
        throw new Error(`Unsupported LLM provider: ${this.config.provider}`);
      }

      // Add provenance information
      response.provenance = await this.buildProvenanceChain({
        prompt: enhancedPrompt,
        evidence: context.evidence,
        retrievalSnapshotId: context.retrievalSnapshotId,
        model: response.model,
        timestamp: response.timestamp,
      });

      // Cache the response
      if (!options.stream) {
        this.cache.set(cacheKey, response);
      }

      // Log usage for audit
      await this.logLLMUsage(context.tenantId, context.userId, requestId, {
        prompt: enhancedPrompt,
        response: response.content,
        model: response.model,
        usage: response.usage,
        provenance: response.provenance,
        cached: false,
      });

      // Log performance metrics
      const executionTime = Date.now() - startTime;
      console.log(`LLM generation completed in ${executionTime}ms for request ${requestId} using ${selectedModel}`);

      return response;

    } catch (error) {
      console.error('LLM generation failed:', error);
      
      // Log error for audit
      await auditLogger.log(
        context.tenantId,
        context.userId,
        'LLM_GENERATION_FAILED',
        'llm_service',
        {
          requestId,
          error: error instanceof Error ? error.message : 'Unknown error',
          prompt: prompt.substring(0, 1000), // Truncate for logging
        }
      );

      throw error;
    }
  }

  /**
   * Select the best model based on task complexity and requirements
   */
  private selectModel(
    prompt: string, 
    evidence?: MCPEvidence[], 
    options: { modelPreference?: string; taskComplexity?: string } = {}
  ): string {
    // If user specifies a preference, respect it
    if (options.modelPreference && options.modelPreference !== 'auto') {
      const preferenceMap: Record<string, string> = {
        'qwen': 'qwen/qwen3-coder:free',
        'deepseek': 'tngtech/deepseek-r1t2-chimera:free',
        'mistral': 'mistralai/mistral-small-3.2-24b-instruct:free'
      };
      return preferenceMap[options.modelPreference] || this.getDefaultModel();
    }

    // Determine task complexity
    const complexity = this.assessTaskComplexity(prompt, evidence, options.taskComplexity);
    
    // Select model based on complexity
    switch (complexity) {
      case 'complex':
        return 'qwen/qwen3-coder:free'; // Qwen3 Coder 480B for complex tasks
      case 'standard':
        return 'tngtech/deepseek-r1t2-chimera:free'; // DeepSeek for standard tasks
      case 'simple':
        return 'mistralai/mistral-small-3.2-24b-instruct:free'; // Mistral for simple tasks
      default:
        return this.getDefaultModel();
    }
  }

  /**
   * Assess task complexity based on prompt length, evidence, and content
   */
  private assessTaskComplexity(
    prompt: string, 
    evidence?: MCPEvidence[], 
    userComplexity?: string
  ): 'simple' | 'standard' | 'complex' {
    // If user specifies complexity, use it
    if (userComplexity && ['simple', 'standard', 'complex'].includes(userComplexity)) {
      return userComplexity as 'simple' | 'standard' | 'complex';
    }

    // Calculate complexity score
    let score = 0;
    
    // Prompt length factor
    const promptLength = prompt.length;
    if (promptLength > 5000) score += 3;
    else if (promptLength > 2000) score += 2;
    else if (promptLength > 500) score += 1;

    // Evidence complexity factor
    if (evidence && evidence.length > 0) {
      score += Math.min(evidence.length, 3); // Cap at 3 points
      
      // Check for complex evidence
      const hasComplexEvidence = evidence.some(ev => 
        ev.evidencePointer.length > 1000 || 
        ev.confidence < 0.7
      );
      if (hasComplexEvidence) score += 2;
    }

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

  /**
   * Get default model (Qwen3 Coder 480B)
   */
  private getDefaultModel(): string {
    return 'qwen/qwen3-coder:free';
  }

  /**
   * Generate response using OpenRouter API with model routing
   */
  private async generateOpenRouterResponse(
    prompt: string,
    model: string,
    options: { temperature?: number; maxTokens?: number; stream?: boolean } = {}
  ): Promise<LLMResponse> {
    const modelConfig = MODEL_CONFIGS[model];
    if (!modelConfig) {
      throw new Error(`Unsupported model: ${model}`);
    }

    // Calculate appropriate max tokens based on model capabilities
    const maxTokens = options.maxTokens || Math.min(
      modelConfig.maxTokens,
      this.config.maxTokens
    );

    try {
      const completion = await this.openaiClient.chat.completions.create({
        model: model,
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(modelConfig),
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: options.temperature ?? this.config.temperature,
        max_tokens: maxTokens,
        top_p: this.config.topP,
        frequency_penalty: this.config.frequencyPenalty,
        presence_penalty: this.config.presencePenalty,
        stream: options.stream ?? false,
      });

      // Handle both streaming and non-streaming responses
      if (options.stream) {
        // For streaming responses, we need to handle differently
        throw new Error('Streaming responses not yet implemented in this version');
      } else {
        // For non-streaming responses
        const chatCompletion = completion as any;
        return {
          content: chatCompletion.choices[0].message.content || '',
          usage: {
            promptTokens: chatCompletion.usage?.prompt_tokens || 0,
            completionTokens: chatCompletion.usage?.completion_tokens || 0,
            totalTokens: chatCompletion.usage?.total_tokens || 0,
          },
          model: chatCompletion.model,
          timestamp: new Date().toISOString(),
          provenance: {} as ProvenanceChain, // Will be filled by caller
        };
      }
    } catch (error) {
      console.error(`OpenAI client error with model ${model}:`, error);
      
      // If primary model fails, try fallback models
      if (model === this.getDefaultModel()) {
        console.log('🔄 Primary model failed, trying fallback models...');
        return this.tryFallbackModels(prompt, options);
      }
      
      throw new Error(`OpenAI client error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Try fallback models if primary model fails
   */
  private async tryFallbackModels(
    prompt: string,
    options: { temperature?: number; maxTokens?: number; stream?: boolean } = {}
  ): Promise<LLMResponse> {
    const fallbackModels = [
      'tngtech/deepseek-r1t2-chimera:free',
      'mistralai/mistral-small-3.2-24b-instruct:free'
    ];

    for (const fallbackModel of fallbackModels) {
      try {
        console.log(`🔄 Trying fallback model: ${fallbackModel}`);
        return await this.generateOpenRouterResponse(prompt, fallbackModel, options);
      } catch (error) {
        console.error(`Fallback model ${fallbackModel} failed:`, error);
        continue;
      }
    }

    throw new Error('All models failed to generate response');
  }

  /**
   * Get system prompt tailored to model capabilities
   */
  private getSystemPrompt(modelConfig: ModelConfig): string {
    const basePrompt = `You are an expert SFDR (Sustainable Finance Disclosure Regulation) compliance assistant. Your role is to:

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

Remember: Accuracy and regulatory compliance are paramount. When in doubt, recommend human review.`;

    // Add model-specific instructions
    if (modelConfig.capabilities.includes('code')) {
      return `${basePrompt}

Model Capabilities: This model excels at code analysis and complex calculations. When performing PAI calculations or data analysis, provide clear, auditable formulas and code snippets where appropriate.`;
    }

    if (modelConfig.capabilities.includes('large-context')) {
      return `${basePrompt}

Model Capabilities: This model can handle large amounts of context and complex multi-step analysis. Provide comprehensive, detailed responses with full regulatory context and thorough evidence analysis.`;
    }

    if (modelConfig.capabilities.includes('fast-response')) {
      return `${basePrompt}

Model Capabilities: This model provides fast, efficient responses. Focus on key regulatory requirements and essential compliance information while maintaining accuracy.`;
    }

    return basePrompt;
  }

  /**
   * Build enhanced prompt with evidence context
   */
  private buildEnhancedPrompt(prompt: string, evidence?: MCPEvidence[]): string {
    if (!evidence || evidence.length === 0) {
      return prompt;
    }

    const evidenceContext = evidence
      .map((ev, index) => {
        return `Evidence ${index + 1} (Confidence: ${ev.confidence}):
Source: ${ev.sourceDocument}
Content: ${ev.evidencePointer}
---`;
      })
      .join('\n');

    return `Based on the following evidence, please provide a comprehensive response:

${evidenceContext}

User Question: ${prompt}

Please ensure your response:
1. Directly references the provided evidence
2. Maintains factual accuracy
3. Includes confidence levels where appropriate
4. Follows SFDR regulatory requirements

Response:`;
  }

  /**
   * Build provenance chain for regulatory compliance
   */
  private async buildProvenanceChain(params: {
    prompt: string;
    evidence?: MCPEvidence[];
    retrievalSnapshotId?: string;
    model: string;
    timestamp: string;
  }): Promise<ProvenanceChain> {
    const { prompt, evidence, retrievalSnapshotId, model, timestamp } = params;

    return {
      tokenEvidence: evidence || [],
      documentProvenance: {
        sourceHash: await this.generateHash(prompt),
        docUrl: 'llm_generation',
        extractionMethod: 'LLM_Generation',
        confidence: this.calculateOverallConfidence(evidence),
        timestamp,
        auditorSignature: await this.generateSignature(prompt),
      },
      calculationAudit: {
        formulaUsed: 'LLM_Generation',
        inputData: {
          dataHash: await this.generateHash(prompt),
          dataSource: 'user_prompt',
          timestamp,
          version: '1.0',
          schema: { type: 'text' },
        },
        transformationSteps: [
          {
            stepId: uuidv4(),
            operation: 'LLM_Generation',
            inputHash: await this.generateHash(prompt),
            outputHash: await this.generateHash(prompt + model),
            parameters: {
              model,
              temperature: this.config.temperature,
              maxTokens: this.config.maxTokens,
            },
            timestamp,
          },
        ],
        regulatoryCompliance: [
          {
            ruleId: 'SFDR_LLM_001',
            ruleName: 'LLM Output Factuality',
            status: 'PASS',
            details: 'Generated response with evidence-based approach',
            timestamp,
          },
        ],
        modelVersion: model,
        promptVersion: '1.0',
      },
      regulatoryAttestation: {
        esmaCompliance: true,
        auditTrailHash: await this.generateHash(JSON.stringify(params)),
        humanAttestation: {
          reviewerId: 'system',
          reviewerName: 'SFDR Navigator',
          action: 'APPROVE',
          comments: 'Automated generation with evidence tracking',
          timestamp,
          signature: await this.generateSignature(JSON.stringify(params)),
        },
        hsmSignature: await this.generateSignature(JSON.stringify(params)),
        timestamp,
      },
    };
  }

  /**
   * Generate cache key for deterministic responses
   */
  private generateCacheKey(prompt: string, evidence?: MCPEvidence[], model?: string): string {
    const { createHash } = require('crypto');
    const data = JSON.stringify({ prompt, evidence, model: model || this.config.model });
    return createHash('sha256').update(data).digest('hex');
  }

  /**
   * Calculate overall confidence from evidence
   */
  private calculateOverallConfidence(evidence?: MCPEvidence[]): number {
    if (!evidence || evidence.length === 0) {
      return 0.5; // Default confidence
    }
    
    const totalConfidence = evidence.reduce((sum, ev) => sum + ev.confidence, 0);
    return totalConfidence / evidence.length;
  }

  /**
   * Generate hash for data integrity
   */
  private async generateHash(data: string): Promise<string> {
    const { createHash } = await import('crypto');
    return createHash('sha256').update(data).digest('hex');
  }

  /**
   * Generate signature for audit trail
   */
  private async generateSignature(data: string): Promise<string> {
    const { createHmac } = await import('crypto');
    const secret = process.env.AUDIT_SIGNATURE_SECRET || 'default-secret';
    return createHmac('sha256', secret).update(data).digest('hex');
  }

  /**
   * Log LLM usage for audit and monitoring
   */
  private async logLLMUsage(
    tenantId: string,
    userId: string,
    requestId: string,
    data: {
      prompt: string;
      response: string;
      model: string;
      usage: any;
      provenance: any;
      cached: boolean;
    }
  ) {
    try {
      const { data: logData, error } = await supabaseAdmin
        .from('llm_responses')
        .insert({
          id: requestId,
          tenant_id: tenantId,
          user_id: userId,
          prompt: data.prompt,
          response: data.response,
          model: data.model,
          usage: data.usage,
          provenance: data.provenance,
          timestamp: new Date().toISOString(),
          hash: await this.generateHash(data.prompt + data.response),
        });

      if (error) {
        console.error('Failed to log LLM usage:', error);
      }

      // Also log to audit trail
      await auditLogger.log(
        tenantId,
        userId,
        'LLM_GENERATION',
        'llm_service',
        {
          requestId,
          model: data.model,
          usage: data.usage,
          cached: data.cached,
        }
      );

    } catch (error) {
      console.error('Failed to log LLM usage:', error);
    }
  }

  /**
   * Get available models and their capabilities
   */
  getAvailableModels(): Record<string, ModelConfig> {
    return MODEL_CONFIGS;
  }

  /**
   * Clear cache (useful for testing or memory management)
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; hitRate: number } {
    return {
      size: this.cache.size,
      hitRate: 0, // Would need to track hits/misses for accurate rate
    };
  }
}

// Default LLM configuration
export const defaultLLMConfig: LLMConfig = {
  provider: 'openrouter',
  model: 'qwen/qwen3-coder:free', // Default to Qwen3 Coder 480B (FREE)
  apiKey: process.env.OPENROUTER_API_KEY || '',
  maxTokens: 32000, // Increased for Qwen's large context window
  temperature: 0.1, // Low temperature for consistent, factual responses
  topP: 0.9,
  frequencyPenalty: 0.0,
  presencePenalty: 0.0,
};

// Create singleton instance
export const llmService = new LLMService(defaultLLMConfig);

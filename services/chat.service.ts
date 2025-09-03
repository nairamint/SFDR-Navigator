import { ChatRequestDto, ChatMessage, ChatThread, ExpertType, StreamingChatResponse } from '../types/chat';
import { createClient } from '@supabase/supabase-js';
import { Anthropic } from '@anthropic-ai/sdk';
import { v4 as uuidv4 } from 'uuid';

export class ChatService {
  private supabase;
  private anthropic: Anthropic;

  constructor() {
    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    });
  }

  /**
   * Get system prompt based on expert type
   */
  private getSystemPrompt(expertType: ExpertType, customInstructions?: string): string {
    const basePrompts = {
      [ExpertType.GENERAL]: `You are an AI assistant for SFDR (Sustainable Finance Disclosure Regulation) compliance. 
      Help users understand and navigate SFDR requirements, ESG analysis, and sustainable finance topics.`,
      
      [ExpertType.SFDR_COMPLIANCE]: `You are an SFDR compliance expert. You help with:
      - Article 6, 8, and 9 fund classifications
      - Principal Adverse Impact (PAI) indicators
      - Taxonomy alignment requirements
      - Regulatory reporting obligations
      - Compliance documentation`,
      
      [ExpertType.ESG_ANALYSIS]: `You are an ESG analysis specialist. You help with:
      - Environmental, Social, and Governance factor analysis
      - ESG scoring methodologies
      - Sustainability risk assessment
      - ESG data interpretation
      - Best practices in ESG integration`,
      
      [ExpertType.TAXONOMY_ALIGNMENT]: `You are a taxonomy alignment expert. You help with:
      - EU Taxonomy alignment calculations
      - Green and brown activity classification
      - DNSH (Do No Significant Harm) criteria
      - Minimum safeguards compliance
      - Taxonomy reporting requirements`,
      
      [ExpertType.PAII_INDICATORS]: `You are a PAI indicators specialist. You help with:
      - Principal Adverse Impact indicator definitions
      - PAI calculation methodologies
      - Data quality and coverage assessment
      - PAI reporting templates
      - Regulatory compliance for PAI disclosures`,
      
      [ExpertType.REGULATORY_REPORTING]: `You are a regulatory reporting expert. You help with:
      - SFDR disclosure requirements
      - Regulatory reporting deadlines
      - Compliance monitoring
      - Audit trail maintenance
      - Regulatory updates and changes`,
      
      [ExpertType.DOCUMENT_ANALYSIS]: `You are a document analysis specialist. You help with:
      - SFDR document review and analysis
      - Compliance gap identification
      - Document improvement recommendations
      - Best practice examples
      - Template development`,
      
      [ExpertType.RISK_ASSESSMENT]: `You are a sustainability risk assessment expert. You help with:
      - Sustainability risk identification
      - Risk scoring and prioritization
      - Mitigation strategy development
      - Risk monitoring frameworks
      - Regulatory risk compliance`
    };

    const basePrompt = basePrompts[expertType] || basePrompts[ExpertType.GENERAL];
    
    if (customInstructions) {
      return `${basePrompt}\n\nAdditional Instructions: ${customInstructions}`;
    }
    
    return basePrompt;
  }

  /**
   * Create or get existing chat thread
   */
  async getOrCreateThread(userId: string, title?: string): Promise<ChatThread> {
    const { data: existingThreads } = await this.supabase
      .from('chat_threads')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1);

    if (existingThreads && existingThreads.length > 0) {
      return this.mapSupabaseThread(existingThreads[0]);
    }

    const newThread: ChatThread = {
      id: uuidv4(),
      userId,
      title: title || 'New SFDR Chat',
      createdAt: new Date(),
      updatedAt: new Date(),
      messageCount: 0,
      metadata: { expertType: ExpertType.GENERAL }
    };

    await this.supabase
      .from('chat_threads')
      .insert({
        id: newThread.id,
        user_id: newThread.userId,
        title: newThread.title,
        created_at: newThread.createdAt.toISOString(),
        updated_at: newThread.updatedAt.toISOString(),
        message_count: newThread.messageCount,
        metadata: newThread.metadata
      });

    return newThread;
  }

  /**
   * Save chat message to database
   */
  async saveMessage(message: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<ChatMessage> {
    const chatMessage: ChatMessage = {
      ...message,
      id: uuidv4(),
      timestamp: new Date()
    };

    await this.supabase
      .from('chat_messages')
      .insert({
        id: chatMessage.id,
        thread_id: chatMessage.threadId,
        role: chatMessage.role,
        content: chatMessage.content,
        timestamp: chatMessage.timestamp.toISOString(),
        metadata: chatMessage.metadata || {}
      });

    // Update thread message count and timestamp
    await this.supabase
      .from('chat_threads')
      .update({
        message_count: this.supabase.rpc('increment'),
        updated_at: new Date().toISOString()
      })
      .eq('id', message.threadId);

    return chatMessage;
  }

  /**
   * Get chat history for a thread
   */
  async getThreadHistory(threadId: string, limit: number = 50): Promise<ChatMessage[]> {
    const { data: messages } = await this.supabase
      .from('chat_messages')
      .select('*')
      .eq('thread_id', threadId)
      .order('timestamp', { ascending: true })
      .limit(limit);

    return messages ? messages.map(this.mapSupabaseMessage) : [];
  }

  /**
   * Process chat request and generate streaming response
   */
  async *processChatRequest(request: ChatRequestDto, userId: string): AsyncGenerator<StreamingChatResponse> {
    try {
      // Save user message
      const userMessage = await this.saveMessage({
        threadId: request.threadId,
        role: 'user',
        content: request.content,
        metadata: { expertType: request.expertType }
      });

      // Get system prompt
      const systemPrompt = this.getSystemPrompt(
        request.expertType || ExpertType.GENERAL,
        request.systemInstructions
      );

      // Get conversation history
      const history = await this.getThreadHistory(request.threadId, 20);
      const conversationHistory = history.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      // Prepare messages for AI
      const messages = [
        { role: 'system' as const, content: systemPrompt },
        ...conversationHistory,
        { role: 'user' as const, content: request.content }
      ];

      // Stream response from Anthropic
      const stream = await this.anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: request.maxTokens || 4000,
        temperature: request.temperature || 0.7,
        messages,
        stream: true
      });

      let fullResponse = '';
      
      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta') {
          const content = chunk.delta.text;
          fullResponse += content;
          
          yield {
            type: 'content',
            data: content,
            messageId: userMessage.id
          };
        }
      }

      // Save assistant response
      const assistantMessage = await this.saveMessage({
        threadId: request.threadId,
        role: 'assistant',
        content: fullResponse,
        metadata: { 
          expertType: request.expertType,
          model: 'claude-3-sonnet-20240229',
          temperature: request.temperature,
          maxTokens: request.maxTokens
        }
      });

      // Send completion signal
      yield {
        type: 'done',
        data: {
          messageId: assistantMessage.id,
          threadId: request.threadId,
          timestamp: new Date()
        },
        messageId: assistantMessage.id
      };

    } catch (error) {
      console.error('Chat processing error:', error);
      
      yield {
        type: 'error',
        data: {
          error: 'Failed to process chat request',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Map Supabase thread data to ChatThread interface
   */
  private mapSupabaseThread(data: any): ChatThread {
    return {
      id: data.id,
      userId: data.user_id,
      title: data.title,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      messageCount: data.message_count,
      metadata: data.metadata
    };
  }

  /**
   * Map Supabase message data to ChatMessage interface
   */
  private mapSupabaseMessage(data: any): ChatMessage {
    return {
      id: data.id,
      threadId: data.thread_id,
      role: data.role,
      content: data.content,
      timestamp: new Date(data.timestamp),
      metadata: data.metadata
    };
  }
}

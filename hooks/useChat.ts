import { useState, useCallback, useRef } from 'react';
import { ChatClient, ChatClientConfig } from '../lib/chat-client';
import { ChatRequestDto, StreamingChatResponse, ExpertType, ChatMessage, ChatThread } from '../types/chat';

export interface UseChatOptions {
  userId: string;
  baseUrl?: string;
  onError?: (error: Error) => void;
}

export interface UseChatReturn {
  // State
  messages: ChatMessage[];
  threads: ChatThread[];
  currentThread: ChatThread | null;
  isLoading: boolean;
  isStreaming: boolean;
  
  // Actions
  sendMessage: (content: string, expertType?: ExpertType) => Promise<void>;
  createThread: (title: string, expertType?: ExpertType) => Promise<void>;
  selectThread: (threadId: string) => Promise<void>;
  loadThreads: () => Promise<void>;
  
  // Streaming
  streamingContent: string;
  resetStreaming: () => void;
}

export function useChat(options: UseChatOptions): UseChatReturn {
  const { userId, baseUrl, onError } = options;
  
  // State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [currentThread, setCurrentThread] = useState<ChatThread | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  
  // Refs
  const chatClientRef = useRef<ChatClient | null>(null);
  const currentStreamingMessageRef = useRef<string>('');
  
  // Initialize chat client
  if (!chatClientRef.current) {
    const config: ChatClientConfig = {
      userId,
      baseUrl,
      onChunk: (chunk: StreamingChatResponse) => {
        if (chunk.type === 'content') {
          currentStreamingMessageRef.current += chunk.data;
          setStreamingContent(currentStreamingMessageRef.current);
        }
      },
      onComplete: (response: StreamingChatResponse) => {
        if (response.type === 'done' && currentStreamingMessageRef.current) {
          // Add the completed message to the messages array
          const newMessage: ChatMessage = {
            id: response.messageId || `msg_${Date.now()}`,
            threadId: response.data.threadId,
            role: 'assistant',
            content: currentStreamingMessageRef.current,
            timestamp: new Date(response.data.timestamp),
            metadata: { expertType: currentThread?.metadata?.expertType }
          };
          
          setMessages(prev => [...prev, newMessage]);
          setStreamingContent('');
          currentStreamingMessageRef.current = '';
          setIsStreaming(false);
        }
      },
      onError: (error: Error) => {
        setIsStreaming(false);
        setStreamingContent('');
        currentStreamingMessageRef.current = '';
        onError?.(error);
      }
    };
    
    chatClientRef.current = new ChatClient(config);
  }
  
  // Load user's threads
  const loadThreads = useCallback(async () => {
    try {
      setIsLoading(true);
      const userThreads = await chatClientRef.current!.getThreads();
      setThreads(userThreads);
      
      // Set current thread to most recent if none selected
      if (!currentThread && userThreads.length > 0) {
        await selectThread(userThreads[0].id);
      }
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Failed to load threads'));
    } finally {
      setIsLoading(false);
    }
  }, [currentThread, onError]);
  
  // Create new thread
  const createThread = useCallback(async (title: string, expertType?: ExpertType) => {
    try {
      setIsLoading(true);
      const newThread = await chatClientRef.current!.createThread(title, expertType);
      setThreads(prev => [newThread, ...prev]);
      await selectThread(newThread.id);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Failed to create thread'));
    } finally {
      setIsLoading(false);
    }
  }, [onError]);
  
  // Select a thread and load its messages
  const selectThread = useCallback(async (threadId: string) => {
    try {
      setIsLoading(true);
      const thread = threads.find(t => t.id === threadId);
      if (!thread) {
        throw new Error('Thread not found');
      }
      
      setCurrentThread(thread);
      
      // Load thread history
      const history = await chatClientRef.current!.getThreadHistory(threadId);
      setMessages(history.messages || []);
      
      // Reset streaming state
      setStreamingContent('');
      currentStreamingMessageRef.current = '';
      setIsStreaming(false);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Failed to select thread'));
    } finally {
      setIsLoading(false);
    }
  }, [threads, onError]);
  
  // Send a message
  const sendMessage = useCallback(async (content: string, expertType?: ExpertType) => {
    if (!currentThread) {
      throw new Error('No thread selected');
    }
    
    try {
      // Add user message immediately
      const userMessage: ChatMessage = {
        id: `user_${Date.now()}`,
        threadId: currentThread.id,
        role: 'user',
        content,
        timestamp: new Date(),
        metadata: { expertType: expertType || currentThread.metadata?.expertType }
      };
      
      setMessages(prev => [...prev, userMessage]);
      
      // Start streaming
      setIsStreaming(true);
      setStreamingContent('');
      currentStreamingMessageRef.current = '';
      
      // Send message to API
      const request: ChatRequestDto = {
        threadId: currentThread.id,
        content,
        expertType: expertType || currentThread.metadata?.expertType || ExpertType.GENERAL,
      };
      
      await chatClientRef.current!.sendMessage(request);
      
    } catch (error) {
      setIsStreaming(false);
      setStreamingContent('');
      currentStreamingMessageRef.current = '';
      onError?.(error instanceof Error ? error : new Error('Failed to send message'));
    }
  }, [currentThread, onError]);
  
  // Reset streaming content
  const resetStreaming = useCallback(() => {
    setStreamingContent('');
    currentStreamingMessageRef.current = '';
    setIsStreaming(false);
  }, []);
  
  return {
    // State
    messages,
    threads,
    currentThread,
    isLoading,
    isStreaming,
    streamingContent,
    
    // Actions
    sendMessage,
    createThread,
    selectThread,
    loadThreads,
    
    // Utilities
    resetStreaming,
  };
}

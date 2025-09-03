import React, { useState, useEffect } from 'react';
import { useChat } from '../hooks/useChat';
import { ExpertType } from '../types/chat';

interface ChatInterfaceProps {
  userId: string;
}

export function ChatInterface({ userId }: ChatInterfaceProps) {
  const [inputMessage, setInputMessage] = useState('');
  const [newThreadTitle, setNewThreadTitle] = useState('');
  const [selectedExpertType, setSelectedExpertType] = useState<ExpertType>(ExpertType.GENERAL);
  
  const {
    messages,
    threads,
    currentThread,
    isLoading,
    isStreaming,
    streamingContent,
    sendMessage,
    createThread,
    selectThread,
    loadThreads,
    resetStreaming,
  } = useChat({
    userId,
    onError: (error) => {
      console.error('Chat error:', error);
      alert(`Error: ${error.message}`);
    },
  });

  // Load threads on component mount
  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !currentThread) return;

    try {
      await sendMessage(inputMessage.trim(), selectedExpertType);
      setInputMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThreadTitle.trim()) return;

    try {
      await createThread(newThreadTitle.trim(), selectedExpertType);
      setNewThreadTitle('');
    } catch (error) {
      console.error('Failed to create thread:', error);
    }
  };

  const handleThreadSelect = async (threadId: string) => {
    try {
      await selectThread(threadId);
    } catch (error) {
      console.error('Failed to select thread:', error);
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar - Threads */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">SFDR Chat</h2>
          
          {/* Create New Thread */}
          <form onSubmit={handleCreateThread} className="mt-4 space-y-2">
            <input
              type="text"
              value={newThreadTitle}
              onChange={(e) => setNewThreadTitle(e.target.value)}
              placeholder="New thread title..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={selectedExpertType}
              onChange={(e) => setSelectedExpertType(e.target.value as ExpertType)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.values(ExpertType).map((type) => (
                <option key={type} value={type}>
                  {type.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!newThreadTitle.trim() || isLoading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Creating...' : 'Create Thread'}
            </button>
          </form>
        </div>

        {/* Threads List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {threads.map((thread) => (
            <div
              key={thread.id}
              onClick={() => handleThreadSelect(thread.id)}
              className={`p-3 rounded-md cursor-pointer transition-colors ${
                currentThread?.id === thread.id
                  ? 'bg-blue-100 border border-blue-300'
                  : 'hover:bg-gray-50'
              }`}
            >
              <h3 className="font-medium text-gray-800 truncate">{thread.title}</h3>
              <p className="text-sm text-gray-500">
                {thread.messageCount} messages • {new Date(thread.updatedAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="bg-white border-b border-gray-200 p-4">
          <h1 className="text-xl font-semibold text-gray-800">
            {currentThread ? currentThread.title : 'Select a thread'}
          </h1>
          {currentThread && (
            <p className="text-sm text-gray-500 mt-1">
              Expert: {currentThread.metadata?.expertType?.replace(/_/g, ' ') || 'General'}
            </p>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-800'
                }`}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
                <p className="text-xs mt-1 opacity-70">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))}

          {/* Streaming Message */}
          {isStreaming && streamingContent && (
            <div className="flex justify-start">
              <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-lg bg-gray-200 text-gray-800">
                <p className="whitespace-pre-wrap">
                  {streamingContent}
                  <span className="animate-pulse">▋</span>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Message Input */}
        {currentThread && (
          <div className="bg-white border-t border-gray-200 p-4">
            <form onSubmit={handleSendMessage} className="flex space-x-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Type your message..."
                disabled={isStreaming}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isStreaming}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isStreaming ? 'Sending...' : 'Send'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

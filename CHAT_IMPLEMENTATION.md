# SFDR Navigator Chat Implementation

This document describes the chat system implementation for the SFDR Navigator application, featuring HTTP streaming responses and specialized AI experts for different SFDR compliance areas.

## Overview

The chat system provides:
- **HTTP Streaming**: Real-time AI responses using chunked transfer encoding
- **Expert Specialization**: Different AI personas for various SFDR compliance domains
- **Thread Management**: Organized conversation threads with persistent storage
- **Real-time Updates**: Live streaming of AI responses with typing indicators

## Architecture

### Backend Components

1. **Chat Service** (`services/chat.service.ts`)
   - Handles AI interactions via Anthropic Claude
   - Manages chat threads and messages
   - Provides expert-specific system prompts

2. **API Endpoints**
   - `POST /api/chat` - Main chat endpoint with streaming
   - `GET /api/chat/threads` - List user's chat threads
   - `POST /api/chat/threads` - Create new thread
   - `GET /api/chat/history` - Get thread message history

3. **Streaming Utilities** (`lib/streaming.ts`)
   - HTTP streaming response setup
   - Chunk writing and error handling

### Frontend Components

1. **Chat Client** (`lib/chat-client.ts`)
   - HTTP client for consuming streaming API
   - Handles chunk parsing and event callbacks

2. **React Hook** (`hooks/useChat.ts`)
   - State management for chat functionality
   - Integrates with chat client

3. **Chat Interface** (`components/ChatInterface.tsx`)
   - Complete chat UI component
   - Thread management and message display

## Expert Types

The system supports specialized AI experts for different SFDR compliance areas:

- **GENERAL**: General SFDR assistance
- **SFDR_COMPLIANCE**: Article 6/8/9 classifications, PAI indicators
- **ESG_ANALYSIS**: Environmental, Social, Governance analysis
- **TAXONOMY_ALIGNMENT**: EU Taxonomy alignment and DNSH criteria
- **PAII_INDICATORS**: Principal Adverse Impact indicators
- **REGULATORY_REPORTING**: Compliance monitoring and reporting
- **DOCUMENT_ANALYSIS**: SFDR document review and analysis
- **RISK_ASSESSMENT**: Sustainability risk assessment

## Database Schema

### Tables Required

```sql
-- Chat threads table
CREATE TABLE chat_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  message_count INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}'
);

-- Chat messages table
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID REFERENCES chat_threads(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- Indexes for performance
CREATE INDEX idx_chat_threads_user_id ON chat_threads(user_id);
CREATE INDEX idx_chat_messages_thread_id ON chat_messages(thread_id);
CREATE INDEX idx_chat_messages_timestamp ON chat_messages(timestamp);
```

## Environment Variables

Required environment variables:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Anthropic
ANTHROPIC_API_KEY=your_anthropic_api_key
```

## Usage Examples

### Basic Chat Usage

```typescript
import { useChat } from '../hooks/useChat';

function MyComponent() {
  const {
    messages,
    sendMessage,
    isStreaming,
    streamingContent
  } = useChat({
    userId: 'user123',
    onError: (error) => console.error('Chat error:', error)
  });

  const handleSend = async () => {
    await sendMessage('How do I classify my fund under SFDR?', ExpertType.SFDR_COMPLIANCE);
  };

  return (
    <div>
      {/* Chat interface */}
    </div>
  );
}
```

### Direct API Usage

```typescript
import { ChatClient } from '../lib/chat-client';

const client = new ChatClient({
  userId: 'user123',
  onChunk: (chunk) => console.log('Received chunk:', chunk),
  onComplete: (response) => console.log('Chat completed:', response),
  onError: (error) => console.error('Error:', error)
});

// Send a message
await client.sendMessage({
  threadId: 'thread123',
  content: 'Explain SFDR Article 8 requirements',
  expertType: ExpertType.SFDR_COMPLIANCE
});
```

### Creating Custom Expert Types

To add new expert types:

1. Add to `ExpertType` enum in `types/chat.ts`
2. Add corresponding system prompt in `ChatService.getSystemPrompt()`
3. Update frontend UI to include the new type

## Streaming Response Format

The streaming API returns JSON chunks with the following structure:

```typescript
interface StreamingChatResponse {
  type: 'content' | 'metadata' | 'error' | 'done';
  data: any;
  messageId?: string;
}
```

- **content**: Text content chunk from AI
- **metadata**: Additional information about the response
- **error**: Error information if something goes wrong
- **done**: Completion signal with final message details

## Security Considerations

1. **Authentication**: Implement proper user authentication (JWT, sessions, etc.)
2. **Authorization**: Ensure users can only access their own threads
3. **Input Validation**: Validate all user inputs before processing
4. **Rate Limiting**: Implement rate limiting to prevent abuse
5. **API Key Security**: Keep API keys secure and rotate regularly

## Performance Optimizations

1. **Database Indexing**: Proper indexes on frequently queried fields
2. **Connection Pooling**: Efficient database connection management
3. **Caching**: Cache frequently accessed data (threads, user info)
4. **Streaming**: Immediate response delivery without waiting for completion
5. **Pagination**: Limit message history retrieval

## Testing

### Unit Tests

```bash
npm run test:unit
```

Test coverage should include:
- Chat service methods
- API endpoint validation
- Streaming utilities
- Client-side parsing

### Integration Tests

```bash
npm run test:integration
```

Test coverage should include:
- End-to-end chat flow
- Streaming response handling
- Database operations
- Error scenarios

## Deployment

1. **Database Setup**: Run SQL schema creation scripts
2. **Environment Variables**: Configure all required environment variables
3. **API Keys**: Ensure Anthropic API key is valid and has sufficient quota
4. **Monitoring**: Set up logging and monitoring for chat operations
5. **Scaling**: Consider horizontal scaling for high-traffic scenarios

## Troubleshooting

### Common Issues

1. **Streaming Not Working**: Check if `bodyParser: false` is set in API config
2. **Authentication Errors**: Verify user ID is being passed correctly
3. **Database Connection**: Check Supabase connection and permissions
4. **API Rate Limits**: Monitor Anthropic API usage and limits
5. **Memory Issues**: Ensure proper cleanup of streaming connections

### Debug Mode

Enable debug logging by setting:

```bash
DEBUG=chat:*
```

## Future Enhancements

1. **File Attachments**: Support for document uploads and analysis
2. **Multi-modal AI**: Image and document understanding capabilities
3. **Advanced Analytics**: Chat analytics and insights
4. **Integration**: Connect with other SFDR compliance tools
5. **Mobile Support**: Responsive design and mobile optimization

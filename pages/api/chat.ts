import { NextApiRequest, NextApiResponse } from 'next';
import { ChatService } from '../../services/chat.service';
import { ChatRequestDto, ExpertType } from '../../types/chat';
import { setupStreamingResponse, writeStreamingChunk, handleStreamingError } from '../../lib/streaming';

// Disable default body parsing for streaming
export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Parse the request body manually since we disabled bodyParser
    const body = await parseBody(req);
    
    // Validate request data
    const chatRequest = validateChatRequest(body);
    if (!chatRequest) {
      return res.status(400).json({ error: 'Invalid request data' });
    }

    // Get user ID from request (implement your auth logic here)
    const userId = getUserIdFromRequest(req);
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Set up streaming response
    setupStreamingResponse(res);

    // Initialize chat service
    const chatService = new ChatService();

    // Process chat request with streaming
    for await (const chunk of chatService.processChatRequest(chatRequest, userId)) {
      writeStreamingChunk(res, chunk);
    }

    res.end();

  } catch (error) {
    console.error('Chat API error:', error);
    handleStreamingError(res, error, res.headersSent);
  }
}

/**
 * Parse request body manually
 */
async function parseBody(req: NextApiRequest): Promise<any> {
  return new Promise((resolve, reject) => {
    let body = '';
    
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    
    req.on('end', () => {
      try {
        if (body) {
          resolve(JSON.parse(body));
        } else {
          resolve({});
        }
      } catch (error) {
        reject(new Error('Invalid JSON in request body'));
      }
    });
    
    req.on('error', (error) => {
      reject(error);
    });
  });
}

/**
 * Validate chat request data
 */
function validateChatRequest(data: any): ChatRequestDto | null {
  try {
    // Basic validation
    if (!data.threadId || typeof data.threadId !== 'string') {
      return null;
    }
    
    if (!data.content || typeof data.content !== 'string') {
      return null;
    }

    // Validate expert type if provided
    if (data.expertType && !Object.values(ExpertType).includes(data.expertType)) {
      return null;
    }

    // Validate temperature if provided
    if (data.temperature !== undefined) {
      const temp = parseFloat(data.temperature);
      if (isNaN(temp) || temp < 0 || temp > 1) {
        return null;
      }
    }

    // Validate max tokens if provided
    if (data.maxTokens !== undefined) {
      const tokens = parseInt(data.maxTokens, 10);
      if (isNaN(tokens) || tokens < 1) {
        return null;
      }
    }

    return {
      threadId: data.threadId,
      content: data.content,
      expertType: data.expertType || ExpertType.GENERAL,
      systemInstructions: data.systemInstructions,
      temperature: data.temperature !== undefined ? parseFloat(data.temperature) : 0.7,
      maxTokens: data.maxTokens !== undefined ? parseInt(data.maxTokens, 10) : 4000,
      attachments: data.attachments
    };

  } catch (error) {
    console.error('Validation error:', error);
    return null;
  }
}

/**
 * Get user ID from request (implement your auth logic here)
 */
function getUserIdFromRequest(req: NextApiRequest): string | null {
  // This is a placeholder - implement your actual authentication logic
  // Examples:
  // - JWT token validation
  // - Session-based auth
  // - API key validation
  
  // For now, we'll use a header or query parameter
  const userId = req.headers['x-user-id'] as string || req.query.userId as string;
  
  if (userId && typeof userId === 'string') {
    return userId;
  }
  
  // If you have Supabase auth, you could do:
  // const { data: { user } } = await supabase.auth.getUser();
  // return user?.id || null;
  
  return null;
}

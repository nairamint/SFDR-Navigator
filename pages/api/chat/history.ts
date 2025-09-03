import { NextApiRequest, NextApiResponse } from 'next';
import { ChatService } from '../../../services/chat.service';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { threadId, limit = '50' } = req.query;
    
    if (!threadId || typeof threadId !== 'string') {
      return res.status(400).json({ error: 'Thread ID is required' });
    }

    // Get user ID from request (implement your auth logic here)
    const userId = getUserIdFromRequest(req);
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Validate limit parameter
    const messageLimit = parseInt(limit as string, 10);
    if (isNaN(messageLimit) || messageLimit < 1 || messageLimit > 100) {
      return res.status(400).json({ error: 'Invalid limit parameter. Must be between 1 and 100.' });
    }

    const chatService = new ChatService();

    // Verify user has access to this thread
    const { data: thread } = await chatService.supabase
      .from('chat_threads')
      .select('user_id')
      .eq('id', threadId)
      .single();

    if (!thread || thread.user_id !== userId) {
      return res.status(404).json({ error: 'Thread not found' });
    }

    // Get chat history
    const history = await chatService.getThreadHistory(threadId, messageLimit);

    return res.status(200).json({ 
      threadId,
      messages: history.map(message => ({
        id: message.id,
        role: message.role,
        content: message.content,
        timestamp: message.timestamp,
        metadata: message.metadata
      })),
      count: history.length
    });

  } catch (error) {
    console.error('Chat history API error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Get user ID from request (implement your auth logic here)
 */
function getUserIdFromRequest(req: NextApiRequest): string | null {
  // This is a placeholder - implement your actual authentication logic
  const userId = req.headers['x-user-id'] as string || req.query.userId as string;
  
  if (userId && typeof userId === 'string') {
    return userId;
  }
  
  return null;
}

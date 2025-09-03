import { NextApiRequest, NextApiResponse } from 'next';
import { ChatService } from '../../../services/chat.service';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Get user ID from request (implement your auth logic here)
    const userId = getUserIdFromRequest(req);
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const chatService = new ChatService();

    if (req.method === 'GET') {
      // Get user's chat threads
      const { data: threads } = await chatService.supabase
        .from('chat_threads')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });

      const formattedThreads = threads ? threads.map(thread => ({
        id: thread.id,
        title: thread.title,
        createdAt: thread.created_at,
        updatedAt: thread.updated_at,
        messageCount: thread.message_count,
        metadata: thread.metadata
      })) : [];

      return res.status(200).json({ threads: formattedThreads });

    } else if (req.method === 'POST') {
      // Create new thread
      const { title, expertType } = req.body;
      
      if (!title || typeof title !== 'string') {
        return res.status(400).json({ error: 'Thread title is required' });
      }

      const newThread = await chatService.getOrCreateThread(userId, title);
      
      return res.status(201).json({ 
        thread: {
          id: newThread.id,
          title: newThread.title,
          createdAt: newThread.createdAt,
          updatedAt: newThread.updatedAt,
          messageCount: newThread.messageCount,
          metadata: newThread.metadata
        }
      });

    } else {
      return res.status(405).json({ error: 'Method not allowed' });
    }

  } catch (error) {
    console.error('Chat threads API error:', error);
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

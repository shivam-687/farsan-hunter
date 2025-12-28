import { useState, useCallback } from 'react';
import { aiService, generateSessionId } from '@/lib/ai-service';
import { RAGQuery, RAGResponse } from '@/lib/rag-system';

interface UseRAGOptions {
  sessionId?: string;
  userLocation?: { lat: number; lng: number };
  userPreferences?: any;
}

interface UseRAGReturn {
  query: (message: string) => Promise<RAGResponse>;
  isLoading: boolean;
  error: string | null;
  lastResponse: RAGResponse | null;
  sessionId: string;
  clearError: () => void;
}

/**
 * React hook for using the RAG system
 */
export function useRAG(options: UseRAGOptions = {}): UseRAGReturn {
  const user: any = null; // Disabled for now
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResponse, setLastResponse] = useState<RAGResponse | null>(null);
  
  // Generate or use provided session ID
  const sessionId = options.sessionId || generateSessionId(user?.id);

  const query = useCallback(async (message: string): Promise<RAGResponse> => {
    setIsLoading(true);
    setError(null);

    try {
      const ragQuery: RAGQuery = {
        query: message,
        sessionId,
        userLocation: options.userLocation,
        userPreferences: options.userPreferences,
        userId: user?.id,
      };

      const response = await aiService.ragQuery(ragQuery);
      setLastResponse(response);
      return response;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      
      // Return a fallback response
      const fallbackResponse: RAGResponse = {
        response: "I'm having trouble right now. Please try again! 🙏",
        sources: [],
        sessionId,
        timestamp: new Date(),
      };
      
      setLastResponse(fallbackResponse);
      return fallbackResponse;
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, options.userLocation, options.userPreferences, user?.id]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    query,
    isLoading,
    error,
    lastResponse,
    sessionId,
    clearError,
  };
}

/**
 * Hook for managing conversation history
 */
export function useConversationHistory(sessionId: string) {
  const [history, setHistory] = useState<Array<{
    type: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    sources?: any[];
  }>>([]);

  const addMessage = useCallback((
    type: 'user' | 'assistant',
    content: string,
    sources?: any[]
  ) => {
    setHistory(prev => [...prev, {
      type,
      content,
      timestamp: new Date(),
      sources,
    }]);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return {
    history,
    addMessage,
    clearHistory,
  };
}

/**
 * Hook for RAG with conversation history
 */
export function useRAGWithHistory(options: UseRAGOptions = {}) {
  const rag = useRAG(options);
  const conversation = useConversationHistory(rag.sessionId);

  const queryWithHistory = useCallback(async (message: string) => {
    // Add user message to history
    conversation.addMessage('user', message);

    try {
      const response = await rag.query(message);
      
      // Add assistant response to history
      conversation.addMessage('assistant', response.response, response.sources);
      
      return response;
    } catch (error) {
      // Add error message to history
      conversation.addMessage('assistant', "Sorry, I couldn't process that request.");
      throw error;
    }
  }, [rag.query, conversation.addMessage]);

  return {
    ...rag,
    query: queryWithHistory,
    conversation,
  };
}
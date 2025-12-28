import { BakaRequest, BakaResponse } from './langchain';
import { RAGQuery, RAGResponse } from './rag-system';

/**
 * Client-side service for interacting with the AI backend
 */
export class AIService {
  private baseUrl: string;

  constructor(baseUrl: string = '/api/ai') {
    this.baseUrl = baseUrl;
  }

  /**
   * Send a message to Baka AI assistant
   */
  async chat(request: BakaRequest): Promise<BakaResponse> {
    const response = await fetch(`${this.baseUrl}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  /**
   * Send a RAG query for contextual responses
   */
  async ragQuery(request: RAGQuery): Promise<RAGResponse> {
    const response = await fetch(`${this.baseUrl}/rag`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  /**
   * Add a place to the vector store
   */
  async addPlaceToVectorStore(place: {
    id: string;
    name: string;
    address: string;
    specialties: string[];
    culturalContext: string;
    operatingHours?: any;
  }): Promise<void> {
    const response = await fetch(`${this.baseUrl}/vector-store`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'add_place',
        place,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }
  }

  /**
   * Initialize vector store with sample data
   */
  async initializeVectorStore(): Promise<void> {
    const response = await fetch(`${this.baseUrl}/vector-store`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'initialize',
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }
  }
  async generateEmbedding(text: string): Promise<number[]> {
    const response = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    const result = await response.json();
    return result.embedding;
  }

  /**
   * Generate embeddings for multiple texts
   */
  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    const response = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ texts }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    const result = await response.json();
    return result.embeddings;
  }

  /**
   * Check health of AI services
   */
  async healthCheck(): Promise<{
    chat: boolean;
    embeddings: boolean;
    rag: boolean;
    vectorStore: boolean;
    details: any;
  }> {
    const results = await Promise.allSettled([
      fetch(`${this.baseUrl}/chat`).then(r => r.json()),
      fetch(`${this.baseUrl}/embeddings`).then(r => r.json()),
      fetch(`${this.baseUrl}/rag`).then(r => r.json()),
      fetch(`${this.baseUrl}/vector-store`).then(r => r.json()),
    ]);

    return {
      chat: results[0].status === 'fulfilled' && results[0].value.status === 'healthy',
      embeddings: results[1].status === 'fulfilled' && results[1].value.status === 'healthy',
      rag: results[2].status === 'fulfilled' && results[2].value.status === 'healthy',
      vectorStore: results[3].status === 'fulfilled' && results[3].value.status === 'operational',
      details: {
        chat: results[0].status === 'fulfilled' ? results[0].value : results[0].reason,
        embeddings: results[1].status === 'fulfilled' ? results[1].value : results[1].reason,
        rag: results[2].status === 'fulfilled' ? results[2].value : results[2].reason,
        vectorStore: results[3].status === 'fulfilled' ? results[3].value : results[3].reason,
      },
    };
  }
}

// Default instance
export const aiService = new AIService();

/**
 * React hook for using AI services
 */
export function useAIService() {
  return aiService;
}

/**
 * Utility function to generate a session ID for chat
 */
export function generateSessionId(userId?: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2);
  const userPrefix = userId ? userId.substring(0, 8) : 'anon';
  return `${userPrefix}_${timestamp}_${random}`;
}

/**
 * Utility function to prepare user context for AI requests
 */
export function prepareUserContext(options: {
  location?: { lat: number; lng: number };
  preferences?: any;
  userId?: string;
}) {
  return {
    location: options.location,
    preferences: options.preferences,
    userId: options.userId,
  };
}
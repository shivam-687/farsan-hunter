import { NextRequest, NextResponse } from 'next/server';
import { getRagInstance, type RAGQuery, type RAGResponse } from '@/lib/rag-system';
import { auth } from '@clerk/nextjs/server';
import { withApiPerformance } from '@/lib/api-performance';

async function handleRAGRequest(request: NextRequest): Promise<NextResponse> {
  // Authenticate the user
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  // Parse the request body
  const body: RAGQuery = await request.json();
  const { query, sessionId, userLocation, userPreferences } = body;

  if (!query || !sessionId) {
    return NextResponse.json(
      { error: 'Query and sessionId are required' },
      { status: 400 }
    );
  }

  // Get RAG instance
  const rag = getRagInstance();

  // Get contextual response
  const response = await rag.getContextualResponse(query, sessionId, {
    userLocation,
    userPreferences,
    userId,
  });

  // Get the sources used for context
  const sources = await rag.searchPlaces(query, {
    k: 3,
    location: userLocation,
  });

  const ragResponse: RAGResponse = {
    response,
    sources,
    sessionId,
    timestamp: new Date(),
  };

  return NextResponse.json(ragResponse);
}

async function handleHealthCheck(): Promise<NextResponse> {
  const rag = getRagInstance();
  
  // Test a simple search
  const testResults = await rag.searchPlaces('dhokla', { k: 1 });
  
  return NextResponse.json({
    status: 'healthy',
    service: 'RAG System',
    vectorStoreConnected: true,
    testResultsCount: testResults.length,
    timestamp: new Date().toISOString(),
  });
}

// Apply performance monitoring to POST requests
export const POST = withApiPerformance(
  async (request: NextRequest) => {
    try {
      return await handleRAGRequest(request);
    } catch (error) {
      console.error('Error in RAG query:', error);
      
      // Return a fallback response if RAG system fails
      const body = await request.json();
      const fallbackResponse: RAGResponse = {
        response: "I'm having trouble accessing my knowledge about places right now. Could you try asking again? 🙏",
        sources: [],
        sessionId: body.sessionId || 'fallback',
        timestamp: new Date(),
      };

      return NextResponse.json(fallbackResponse, { status: 200 });
    }
  },
  {
    cacheTtl: 2 * 60 * 1000, // Cache for 2 minutes
    cacheKey: (request: NextRequest) => {
      // Create cache key from request body (simplified)
      return `rag_${request.url}_${Date.now()}`;
    },
    skipCache: true, // RAG responses should be fresh
  }
);

// Apply performance monitoring to GET requests (health check)
export const GET = withApiPerformance(
  async () => {
    try {
      return await handleHealthCheck();
    } catch (error) {
      console.error('RAG health check failed:', error);
      
      return NextResponse.json(
        {
          status: 'unhealthy',
          service: 'RAG System',
          vectorStoreConnected: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
        },
        { status: 503 }
      );
    }
  },
  {
    cacheTtl: 30 * 1000, // Cache health check for 30 seconds
    cacheKey: () => 'rag_health_check',
  }
);
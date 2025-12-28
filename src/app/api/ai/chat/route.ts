import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { generateBakaResponse, getLLMProviderStatus, type BakaRequest, type BakaResponse } from '@/lib/langchain';
import { withApiPerformance } from '@/lib/api-performance';

async function handleChatRequest(request: NextRequest): Promise<NextResponse> {
  // Authenticate the user
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  // Parse the request body
  const body: BakaRequest = await request.json();
  const { message, sessionId, userContext } = body;

  if (!message || !sessionId) {
    return NextResponse.json(
      { error: 'Message and sessionId are required' },
      { status: 400 }
    );
  }

  // Prepare contextual message
  let contextualMessage = message;
  if (userContext) {
    const contextParts = [];
    
    if (userContext.location) {
      contextParts.push(`User location: ${userContext.location.lat}, ${userContext.location.lng}`);
    }
    
    if (userContext.preferences) {
      contextParts.push(`User preferences: ${JSON.stringify(userContext.preferences)}`);
    }

    if (contextParts.length > 0) {
      contextualMessage = `Context: ${contextParts.join('; ')}\n\nUser message: ${message}`;
    }
  }

  // Generate response using unified LLM provider
  const response = await generateBakaResponse(contextualMessage, sessionId);

  const bakaResponse: BakaResponse = {
    content: response.content,
    sessionId: response.sessionId,
    timestamp: response.timestamp,
    provider: response.provider,
    model: response.model,
    responseTime: response.responseTime,
  };

  return NextResponse.json(bakaResponse);
}

async function handleHealthCheck(): Promise<NextResponse> {
  const status = await getLLMProviderStatus();
  
  return NextResponse.json({
    status: status.connectionTest.success ? 'healthy' : 'unhealthy',
    service: 'Baka AI Assistant',
    provider: status.currentProvider,
    model: status.connectionTest.model,
    availableProviders: status.availableProviders,
    connectionTest: status.connectionTest,
    timestamp: new Date().toISOString(),
  });
}

// Apply performance monitoring to POST requests
export const POST = withApiPerformance(
  async (request: NextRequest) => {
    try {
      return await handleChatRequest(request);
    } catch (error) {
      console.error('Error in Baka chat:', error);
      
      // Return a fallback response if AI system fails
      const body = await request.json();
      const fallbackResponse: BakaResponse = {
        content: "I'm having trouble processing your request right now. Could you try asking again? 🙏",
        sessionId: body.sessionId || 'fallback',
        timestamp: new Date(),
        provider: 'fallback',
        model: 'fallback',
        responseTime: 0,
      };

      return NextResponse.json(fallbackResponse, { status: 200 });
    }
  },
  {
    cacheTtl: 0, // Don't cache chat responses
    skipCache: true,
  }
);

// Apply performance monitoring to GET requests (health check)
export const GET = withApiPerformance(
  async () => {
    try {
      return await handleHealthCheck();
    } catch (error) {
      console.error('Baka health check failed:', error);
      
      return NextResponse.json(
        {
          status: 'unhealthy',
          service: 'Baka AI Assistant',
          provider: 'unknown',
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
        },
        { status: 503 }
      );
    }
  },
  {
    cacheTtl: 30 * 1000, // Cache health check for 30 seconds
    cacheKey: () => 'baka_health_check',
  }
);
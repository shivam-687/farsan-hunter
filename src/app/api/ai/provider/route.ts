/**
 * LLM Provider Management API
 * Allows switching between Groq and Bedrock providers and checking their status
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { llmProvider, switchProvider, LLMProvider } from '@/lib/llm-provider';
import { withApiPerformance } from '@/lib/api-performance';

// Get current provider status and available providers
async function handleGetProviderStatus(): Promise<NextResponse> {
  const currentProvider = llmProvider.getProvider();
  const availableProviders = await llmProvider.getAvailableProviders();
  const connectionTest = await llmProvider.testConnection();

  return NextResponse.json({
    currentProvider,
    availableProviders,
    connectionTest,
    timestamp: new Date().toISOString(),
  });
}

// Switch LLM provider
async function handleSwitchProvider(request: NextRequest): Promise<NextResponse> {
  const { userId } = await auth();
  
  if (!userId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const body = await request.json();
  const { provider } = body;

  if (!provider || !['groq', 'bedrock'].includes(provider)) {
    return NextResponse.json(
      { error: 'Invalid provider. Must be "groq" or "bedrock"' },
      { status: 400 }
    );
  }

  try {
    await switchProvider(provider as LLMProvider);
    
    // Test the new provider
    const connectionTest = await llmProvider.testConnection();
    
    return NextResponse.json({
      success: true,
      newProvider: provider,
      connectionTest,
      message: `Successfully switched to ${provider}`,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        currentProvider: llmProvider.getProvider(),
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// Test all available providers
async function handleTestProviders(): Promise<NextResponse> {
  const results = {
    groq: { available: false, connectionTest: null as any },
    bedrock: { available: false, connectionTest: null as any },
  };

  // Test Groq
  try {
    const groqProvider = await import('@/lib/groq');
    if (groqProvider.isGroqConfigured()) {
      results.groq.available = true;
      results.groq.connectionTest = await groqProvider.testGroqConnection();
    }
  } catch (error) {
    results.groq.connectionTest = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }

  // Test Bedrock
  try {
    const bedrockProvider = await import('@/lib/bedrock');
    if (bedrockProvider.validateAWSConfig()) {
      results.bedrock.available = true;
      // Create a temporary provider to test Bedrock
      const { LLMProviderService } = await import('@/lib/llm-provider');
      const tempProvider = new LLMProviderService({ provider: 'bedrock' });
      results.bedrock.connectionTest = await tempProvider.testConnection();
    }
  } catch (error) {
    results.bedrock.connectionTest = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }

  return NextResponse.json({
    results,
    timestamp: new Date().toISOString(),
  });
}

// GET: Get provider status
export const GET = withApiPerformance(
  async (request: NextRequest) => {
    try {
      const url = new URL(request.url);
      const action = url.searchParams.get('action');

      switch (action) {
        case 'test-all':
          return await handleTestProviders();
        default:
          return await handleGetProviderStatus();
      }
    } catch (error) {
      console.error('Error getting provider status:', error);
      
      return NextResponse.json(
        {
          error: 'Failed to get provider status',
          message: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
        },
        { status: 500 }
      );
    }
  },
  {
    cacheTtl: 10 * 1000, // Cache for 10 seconds
    cacheKey: (request: NextRequest) => {
      const url = new URL(request.url);
      const action = url.searchParams.get('action') || 'status';
      return `provider_${action}`;
    },
  }
);

// POST: Switch provider or perform actions
export const POST = withApiPerformance(
  async (request: NextRequest) => {
    try {
      const body = await request.json();
      const { action } = body;

      switch (action) {
        case 'switch':
          return await handleSwitchProvider(request);
        default:
          return NextResponse.json(
            { error: 'Invalid action. Supported actions: switch' },
            { status: 400 }
          );
      }
    } catch (error) {
      console.error('Error in provider management:', error);
      
      return NextResponse.json(
        {
          error: 'Failed to perform provider action',
          message: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
        },
        { status: 500 }
      );
    }
  },
  {
    skipCache: true, // Don't cache provider switches
  }
);
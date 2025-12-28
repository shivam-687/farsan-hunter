import { NextRequest, NextResponse } from 'next/server';
import { generateEmbedding, generateEmbeddings } from '@/lib/langchain';
import { auth } from '@clerk/nextjs/server';

export async function POST(request: NextRequest) {
  try {
    // Authenticate the user (optional for embeddings, but good for rate limiting)
    const { userId } = await auth();
    
    const body = await request.json();
    const { text, texts } = body;

    // Validate input
    if (!text && !texts) {
      return NextResponse.json(
        { error: 'Either text or texts array is required' },
        { status: 400 }
      );
    }

    if (text && texts) {
      return NextResponse.json(
        { error: 'Provide either text or texts, not both' },
        { status: 400 }
      );
    }

    let result;
    
    if (text) {
      // Single text embedding
      if (typeof text !== 'string') {
        return NextResponse.json(
          { error: 'Text must be a string' },
          { status: 400 }
        );
      }
      
      result = await generateEmbedding(text);
      
      return NextResponse.json({
        embedding: result,
        dimensions: result.length,
        text,
        timestamp: new Date().toISOString(),
      });
    } else {
      // Multiple texts embeddings
      if (!Array.isArray(texts) || !texts.every(t => typeof t === 'string')) {
        return NextResponse.json(
          { error: 'Texts must be an array of strings' },
          { status: 400 }
        );
      }

      if (texts.length > 100) {
        return NextResponse.json(
          { error: 'Maximum 100 texts allowed per request' },
          { status: 400 }
        );
      }
      
      result = await generateEmbeddings(texts);
      
      return NextResponse.json({
        embeddings: result,
        dimensions: result[0]?.length || 0,
        count: result.length,
        texts,
        timestamp: new Date().toISOString(),
      });
    }

  } catch (error) {
    console.error('Error generating embeddings:', error);
    
    return NextResponse.json(
      {
        error: 'Failed to generate embeddings',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// Health check for embeddings service
export async function GET() {
  try {
    // Test embedding generation with a simple text
    const testEmbedding = await generateEmbedding('test');
    
    return NextResponse.json({
      status: 'healthy',
      service: 'Bedrock Embeddings',
      dimensions: testEmbedding.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Embeddings health check failed:', error);
    
    return NextResponse.json(
      {
        status: 'unhealthy',
        service: 'Bedrock Embeddings',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
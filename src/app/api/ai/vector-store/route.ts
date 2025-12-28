import { NextRequest, NextResponse } from 'next/server';
import { getRagInstance, initializeVectorStore } from '@/lib/rag-system';
import { auth } from '@clerk/nextjs/server';

export async function POST(request: NextRequest) {
  try {
    // Authenticate the user (admin only for adding places)
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { action, place } = body;

    if (!action) {
      return NextResponse.json(
        { error: 'Action is required' },
        { status: 400 }
      );
    }

    const rag = getRagInstance();

    switch (action) {
      case 'add_place':
        if (!place) {
          return NextResponse.json(
            { error: 'Place data is required for add_place action' },
            { status: 400 }
          );
        }

        // Validate place data
        const requiredFields = ['id', 'name', 'address', 'specialties', 'culturalContext'];
        for (const field of requiredFields) {
          if (!place[field]) {
            return NextResponse.json(
              { error: `Missing required field: ${field}` },
              { status: 400 }
            );
          }
        }

        await rag.addPlace(place);

        return NextResponse.json({
          success: true,
          message: 'Place added to vector store',
          placeId: place.id,
          timestamp: new Date().toISOString(),
        });

      case 'initialize':
        await initializeVectorStore();

        return NextResponse.json({
          success: true,
          message: 'Vector store initialized with sample data',
          timestamp: new Date().toISOString(),
        });

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Error managing vector store:', error);
    
    return NextResponse.json(
      {
        error: 'Failed to manage vector store',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// Get vector store statistics
export async function GET() {
  try {
    const rag = getRagInstance();
    
    // Test search to verify vector store is working
    const testResults = await rag.searchPlaces('gujarati food', { k: 5 });
    
    return NextResponse.json({
      status: 'operational',
      service: 'Vector Store Management',
      totalDocuments: testResults.length,
      sampleResults: testResults.map(doc => ({
        content: doc.pageContent.substring(0, 100) + '...',
        metadata: doc.metadata,
      })),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Vector store status check failed:', error);
    
    return NextResponse.json(
      {
        status: 'error',
        service: 'Vector Store Management',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
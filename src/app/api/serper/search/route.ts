import { NextRequest, NextResponse } from 'next/server';
import { serperService } from '@/lib/serper-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query } = body;

    if (!query) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    if (!serperService.isConfigured()) {
      return NextResponse.json(
        { 
          error: 'Serper API not configured',
          fallback: true 
        },
        { status: 503 }
      );
    }

    const searchResults = await serperService.searchVendorInfo(query);

    return NextResponse.json({
      success: true,
      data: searchResults,
    });

  } catch (error) {
    console.error('Serper search API error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to search vendor information',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query) {
    return NextResponse.json(
      { error: 'Search query is required' },
      { status: 400 }
    );
  }

  try {
    if (!serperService.isConfigured()) {
      return NextResponse.json(
        { 
          error: 'Serper API not configured',
          fallback: true 
        },
        { status: 503 }
      );
    }

    const searchResults = await serperService.searchVendorInfo(query);

    return NextResponse.json({
      success: true,
      data: searchResults,
    });

  } catch (error) {
    console.error('Serper search API error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to search vendor information',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
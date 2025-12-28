import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { generateShareableContent } from '@/lib/gamification-service';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { type, data } = body;

    if (!type || !data) {
      return NextResponse.json(
        { error: 'Type and data are required' },
        { status: 400 }
      );
    }

    const validTypes = ['stamp', 'achievement', 'leaderboard', 'milestone'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid share type' },
        { status: 400 }
      );
    }

    const shareableContent = generateShareableContent(type, data);
    
    return NextResponse.json({
      content: shareableContent,
    });

  } catch (error) {
    console.error('Error generating shareable content:', error);
    return NextResponse.json(
      { error: 'Failed to generate shareable content' },
      { status: 500 }
    );
  }
}
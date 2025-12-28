import { NextRequest, NextResponse } from 'next/server';
import { getEnhancedLeaderboard } from '@/lib/gamification-service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    
    // Validate limit
    const validLimit = Math.max(1, Math.min(100, limit));
    
    const leaderboard = await getEnhancedLeaderboard(validLimit);
    
    return NextResponse.json({
      leaderboard,
      total: leaderboard.length,
    });

  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leaderboard data' },
      { status: 500 }
    );
  }
}
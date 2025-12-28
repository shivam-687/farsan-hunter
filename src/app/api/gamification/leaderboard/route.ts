import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getEnhancedLeaderboard, getFriendsLeaderboard } from '@/lib/gamification-service';

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const type = searchParams.get('type') || 'global'; // 'global' or 'friends'
    
    // Validate limit
    const validLimit = Math.max(1, Math.min(100, limit));
    
    let leaderboard;
    let userRank;

    if (type === 'friends') {
      leaderboard = await getFriendsLeaderboard(userId, validLimit);
      // Find user's rank in friends leaderboard
      userRank = leaderboard.findIndex(entry => entry.userId === userId) + 1;
    } else {
      leaderboard = await getEnhancedLeaderboard(validLimit);
      // Find user's rank in global leaderboard
      userRank = leaderboard.findIndex(entry => entry.userId === userId) + 1;
    }
    
    return NextResponse.json({
      leaderboard,
      userRank: userRank > 0 ? userRank : undefined,
      total: leaderboard.length,
      type,
    });

  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leaderboard data' },
      { status: 500 }
    );
  }
}
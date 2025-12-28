import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getAchievements, getUserAchievements, getAchievementProgress } from '@/lib/gamification-service';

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
    const includeProgress = searchParams.get('includeProgress') === 'true';

    const [achievements, userAchievements, progress] = await Promise.all([
      getAchievements(),
      getUserAchievements(userId),
      includeProgress ? getAchievementProgress(userId) : Promise.resolve([])
    ]);

    return NextResponse.json({
      achievements,
      userAchievements,
      progress: includeProgress ? progress : undefined,
    });

  } catch (error) {
    console.error('Error fetching achievements:', error);
    return NextResponse.json(
      { error: 'Failed to fetch achievements' },
      { status: 500 }
    );
  }
}
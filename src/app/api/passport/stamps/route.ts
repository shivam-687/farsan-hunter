import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getUserStamps, getUserStats } from '@/lib/passport-service';

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const includeStats = searchParams.get('includeStats') === 'true';

    // Get user stamps
    const stamps = await getUserStamps(userId);
    
    const response: any = {
      stamps,
      total: stamps.length,
    };

    // Include stats if requested
    if (includeStats) {
      const stats = await getUserStats(userId);
      response.stats = stats;
    }

    return NextResponse.json(response);

  } catch (error) {
    console.error('Error fetching passport stamps:', error);
    return NextResponse.json(
      { error: 'Failed to fetch passport data' },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getUserProfile, upsertUserProfile } from '@/lib/gamification-service';

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const profile = await getUserProfile(userId);
    
    return NextResponse.json({
      profile,
    });

  } catch (error) {
    console.error('Error fetching profile:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    
    // Validate required fields
    const profileData = {
      userId,
      displayName: body.displayName,
      avatarUrl: body.avatarUrl,
      bio: body.bio,
      favoriteCuisine: body.favoriteCuisine,
      privacyLevel: body.privacyLevel || 'public',
    };

    const profile = await upsertUserProfile(profileData);
    
    return NextResponse.json({
      profile,
    });

  } catch (error) {
    console.error('Error updating profile:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
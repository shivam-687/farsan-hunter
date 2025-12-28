import { NextResponse } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';

export async function POST(request: Request) {
  try {
    // Get the authenticated user
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse the taste profile data
    const tasteProfile = await request.json();
    
    // Validate the taste profile structure
    if (!tasteProfile.spiceLevel || !tasteProfile.texturePreference) {
      return NextResponse.json(
        { error: 'Invalid taste profile data' },
        { status: 400 }
      );
    }

    // Get the Clerk client
    const client = await clerkClient();

    // Update user metadata with taste profile
    await client.users.updateUserMetadata(userId, {
      publicMetadata: {
        tasteProfile: {
          ...tasteProfile,
          updatedAt: new Date().toISOString(),
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Taste profile saved successfully',
    });

  } catch (error) {
    console.error('Error saving taste profile:', error);
    
    return NextResponse.json(
      { error: 'Failed to save taste profile' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    // Get the authenticated user
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get the Clerk client
    const client = await clerkClient();

    // Get user data with metadata
    const user = await client.users.getUser(userId);
    const tasteProfile = user.publicMetadata?.tasteProfile || null;

    return NextResponse.json({
      tasteProfile,
      hasTasteProfile: tasteProfile !== null,
    });

  } catch (error) {
    console.error('Error getting taste profile:', error);
    
    return NextResponse.json(
      { error: 'Failed to get taste profile' },
      { status: 500 }
    );
  }
}
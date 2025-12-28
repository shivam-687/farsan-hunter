import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { verifyFoodImage, generateVerificationMessage } from '@/lib/vision-service';
import { createPassportStamp, hasUserVerifiedDish, checkAndAwardAchievements } from '@/lib/passport-service';
import { validateAWSConfig } from '@/lib/bedrock';

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Validate AWS configuration
    if (!validateAWSConfig()) {
      return NextResponse.json(
        { error: 'AWS configuration is incomplete. Please check your environment variables.' },
        { status: 500 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { imageUrl, imageKey, vendorName, dishName, placeId } = body;

    if (!imageUrl || !vendorName || !dishName) {
      return NextResponse.json(
        { error: 'Missing required fields: imageUrl, vendorName, dishName' },
        { status: 400 }
      );
    }

    // Check if user has already verified this dish at this vendor
    const alreadyVerified = await hasUserVerifiedDish(userId, vendorName, dishName);
    if (alreadyVerified) {
      return NextResponse.json({
        success: false,
        error: `You've already verified ${dishName} from ${vendorName}. Try a different dish or vendor!`,
        code: 'ALREADY_VERIFIED'
      });
    }

    // Perform AI vision verification
    const verificationResult = await verifyFoodImage({
      imageUrl,
      dishName,
      vendorName,
      userId,
    });

    // Generate user-friendly message
    const message = generateVerificationMessage(verificationResult, dishName);

    if (verificationResult.isVerified) {
      // Create passport stamp
      const stamp = await createPassportStamp({
        userId,
        placeId,
        vendorName,
        dishName,
        verificationImageUrl: imageUrl,
        verificationImageKey: imageKey,
        confidence: verificationResult.confidence,
        aiReasoning: verificationResult.reasoning,
      });

      // Check for new achievements
      const achievements = await checkAndAwardAchievements(userId);

      return NextResponse.json({
        success: true,
        message,
        stampId: stamp.id,
        confidence: verificationResult.confidence,
        achievements,
        detectedFood: verificationResult.detectedFood,
      });
    } else {
      return NextResponse.json({
        success: false,
        message,
        confidence: verificationResult.confidence,
        suggestions: verificationResult.suggestions,
        detectedFood: verificationResult.detectedFood,
        personPresent: verificationResult.personPresent,
      });
    }

  } catch (error) {
    console.error('Error in food verification:', error);
    
    // Provide more specific error messages
    if (error instanceof Error) {
      if (error.message.includes('fetch')) {
        return NextResponse.json(
          { error: 'Failed to access the uploaded image. Please try uploading again.' },
          { status: 400 }
        );
      }
      if (error.message.includes('AWS') || error.message.includes('Bedrock')) {
        return NextResponse.json(
          { error: 'AI verification service is temporarily unavailable. Please try again later.' },
          { status: 503 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Internal server error during verification' },
      { status: 500 }
    );
  }
}
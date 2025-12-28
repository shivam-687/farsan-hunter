'use client';

import React, { useState } from 'react';
import { ImageUpload } from '@/components/upload/ImageUpload';
import { UploadResult } from '@/hooks/useImageUpload';

interface FoodVerificationUploadProps {
  vendorName: string;
  dishName: string;
  onVerificationComplete?: (result: { success: boolean; stampId?: string; error?: string }) => void;
  onCancel?: () => void;
  className?: string;
}

export function FoodVerificationUpload({
  vendorName,
  dishName,
  onVerificationComplete,
  onCancel,
  className = '',
}: FoodVerificationUploadProps) {
  const [uploadedImage, setUploadedImage] = useState<UploadResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    success: boolean;
    message: string;
    stampId?: string;
  } | null>(null);

  const handleUploadComplete = async (result: UploadResult) => {
    if (result.success && result.publicUrl) {
      setUploadedImage(result);
      
      // Start verification process
      setVerifying(true);
      try {
        const verificationResponse = await fetch('/api/passport/verify-food', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            imageUrl: result.publicUrl,
            imageKey: result.key,
            vendorName,
            dishName,
          }),
        });

        const verificationData = await verificationResponse.json();
        
        if (verificationData.success) {
          setVerificationResult({
            success: true,
            message: verificationData.message || 'Food verified successfully!',
            stampId: verificationData.stampId,
          });
          
          if (onVerificationComplete) {
            onVerificationComplete({
              success: true,
              stampId: verificationData.stampId,
            });
          }
        } else {
          setVerificationResult({
            success: false,
            message: verificationData.error || 'Verification failed. Please try again.',
          });
          
          if (onVerificationComplete) {
            onVerificationComplete({
              success: false,
              error: verificationData.error,
            });
          }
        }
      } catch (error) {
        console.error('Verification error:', error);
        const errorMessage = 'Failed to verify food. Please try again.';
        setVerificationResult({
          success: false,
          message: errorMessage,
        });
        
        if (onVerificationComplete) {
          onVerificationComplete({
            success: false,
            error: errorMessage,
          });
        }
      } finally {
        setVerifying(false);
      }
    }
  };

  const handleRetry = () => {
    setUploadedImage(null);
    setVerificationResult(null);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="text-center space-y-2">
        <h3 className="text-xl font-semibold text-gray-900">
          Verify Your Food Experience
        </h3>
        <p className="text-gray-600">
          Take a selfie with your <span className="font-medium">{dishName}</span> from{' '}
          <span className="font-medium">{vendorName}</span>
        </p>
      </div>

      {/* Upload area */}
      {!uploadedImage && !verificationResult && (
        <ImageUpload
          onUploadComplete={handleUploadComplete}
          placeholder="Take a selfie with your food!"
          className="max-w-md mx-auto"
        />
      )}

      {/* Verification in progress */}
      {verifying && (
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <div className="space-y-2">
            <p className="text-lg font-medium text-gray-900">
              Verifying your food...
            </p>
            <p className="text-sm text-gray-600">
              Our AI is analyzing your photo to confirm you're enjoying {dishName}
            </p>
          </div>
        </div>
      )}

      {/* Verification result */}
      {verificationResult && (
        <div className="text-center space-y-4">
          {verificationResult.success ? (
            <div className="space-y-4">
              <div className="text-6xl">🎉</div>
              <div className="space-y-2">
                <h4 className="text-xl font-semibold text-green-600">
                  Verification Successful!
                </h4>
                <p className="text-gray-600">{verificationResult.message}</p>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-700">
                    🏆 You've earned a new stamp for your passport!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-6xl">😔</div>
              <div className="space-y-2">
                <h4 className="text-xl font-semibold text-red-600">
                  Verification Failed
                </h4>
                <p className="text-gray-600">{verificationResult.message}</p>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm text-red-700">
                    💡 Make sure you're clearly visible with the food in the photo
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex justify-center space-x-4">
            {!verificationResult.success && (
              <button
                onClick={handleRetry}
                className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                Try Again
              </button>
            )}
            {onCancel && (
              <button
                onClick={onCancel}
                className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
              >
                {verificationResult.success ? 'Close' : 'Cancel'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tips */}
      {!uploadedImage && !verificationResult && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">📸 Photo Tips:</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Include yourself and the food in the same frame</li>
            <li>• Make sure the food is clearly visible</li>
            <li>• Good lighting helps with verification</li>
            <li>• Avoid blurry or dark photos</li>
          </ul>
        </div>
      )}
    </div>
  );
}
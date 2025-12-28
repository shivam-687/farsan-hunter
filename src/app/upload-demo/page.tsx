'use client';

import React, { useState } from 'react';
import { ImageUpload } from '@/components/upload/ImageUpload';
import { FoodVerificationUpload } from '@/components/passport/FoodVerificationUpload';
import { PassportBook } from '@/components/passport/PassportBook';
import { Leaderboard } from '@/components/passport/Leaderboard';
import { UploadResult } from '@/hooks/useImageUpload';

export default function UploadDemoPage() {
  const [uploadResults, setUploadResults] = useState<UploadResult[]>([]);
  const [showFoodVerification, setShowFoodVerification] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'passport' | 'leaderboard'>('upload');

  const handleUploadComplete = (result: UploadResult) => {
    setUploadResults(prev => [...prev, result]);
  };

  const handleVerificationComplete = (result: { success: boolean; stampId?: string; error?: string }) => {
    console.log('Verification result:', result);
    setShowFoodVerification(false);
    
    // If verification was successful, switch to passport tab to show the new stamp
    if (result.success) {
      setActiveTab('passport');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="space-y-8">
          {/* Header */}
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Farsan Hunter Demo
            </h1>
            <p className="text-gray-600">
              Test the complete image upload, AI verification, and passport system
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="flex justify-center">
            <div className="flex space-x-1 bg-gray-200 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab('upload')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'upload'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                📸 Upload & Verify
              </button>
              <button
                onClick={() => setActiveTab('passport')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'passport'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                🛂 My Passport
              </button>
              <button
                onClick={() => setActiveTab('leaderboard')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'leaderboard'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                🏆 Leaderboard
              </button>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'upload' && (
            <div className="space-y-8">
              {/* Basic Image Upload */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold mb-4">Basic Image Upload</h2>
                <ImageUpload
                  onUploadComplete={handleUploadComplete}
                  className="max-w-md mx-auto"
                />
              </div>

              {/* Food Verification Upload */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold mb-4">AI Food Verification</h2>
                
                {!showFoodVerification ? (
                  <div className="text-center space-y-4">
                    <p className="text-gray-600">
                      Test the complete AI-powered food verification system
                    </p>
                    <button
                      onClick={() => setShowFoodVerification(true)}
                      className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                      Start Food Verification
                    </button>
                  </div>
                ) : (
                  <FoodVerificationUpload
                    vendorName="Jay Bhavani Vadapav"
                    dishName="Cheese Vadapav"
                    onVerificationComplete={handleVerificationComplete}
                    onCancel={() => setShowFoodVerification(false)}
                  />
                )}
              </div>

              {/* Upload Results */}
              {uploadResults.length > 0 && (
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h2 className="text-xl font-semibold mb-4">Upload Results</h2>
                  <div className="space-y-4">
                    {uploadResults.map((result, index) => (
                      <div
                        key={index}
                        className={`p-4 rounded-lg border ${
                          result.success
                            ? 'bg-green-50 border-green-200'
                            : 'bg-red-50 border-red-200'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className={`font-medium ${
                              result.success ? 'text-green-800' : 'text-red-800'
                            }`}>
                              {result.success ? '✅ Upload Successful' : '❌ Upload Failed'}
                            </p>
                            {result.success && result.publicUrl && (
                              <div className="mt-2 space-y-1">
                                <p className="text-sm text-gray-600">
                                  <strong>Public URL:</strong>{' '}
                                  <a
                                    href={result.publicUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline break-all"
                                  >
                                    {result.publicUrl}
                                  </a>
                                </p>
                                {result.key && (
                                  <p className="text-sm text-gray-600">
                                    <strong>S3 Key:</strong> {result.key}
                                  </p>
                                )}
                              </div>
                            )}
                            {result.error && (
                              <p className="text-sm text-red-600 mt-1">
                                <strong>Error:</strong> {result.error}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Instructions */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h3 className="font-semibold text-blue-900 mb-2">📋 Testing Instructions</h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Make sure AWS credentials are configured in .env.local</li>
                  <li>• Create an S3 bucket and update AWS_S3_BUCKET_NAME</li>
                  <li>• Test with different image formats (JPEG, PNG, WebP)</li>
                  <li>• Try uploading files larger than 10MB to test validation</li>
                  <li>• Test drag and drop functionality</li>
                  <li>• AI verification uses Claude 3.5 Sonnet for food analysis</li>
                  <li>• Successful verifications create passport stamps</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'passport' && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <PassportBook />
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <Leaderboard limit={20} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
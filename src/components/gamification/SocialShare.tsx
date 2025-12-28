'use client';

import React, { useState } from 'react';
import { useSocialSharing } from '@/hooks/useGamification';
import { ShareableContent } from '@/types/gamification';

interface SocialShareProps {
  type: 'stamp' | 'achievement' | 'leaderboard' | 'milestone';
  data: any;
  className?: string;
  trigger?: React.ReactNode;
}

export function SocialShare({ type, data, className = '', trigger }: SocialShareProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [shareContent, setShareContent] = useState<ShareableContent | null>(null);
  const { loading, error, generateShareContent, shareToSocial } = useSocialSharing();

  const handleShare = async (platform: 'twitter' | 'facebook' | 'whatsapp' | 'copy') => {
    try {
      let content = shareContent;
      
      if (!content) {
        content = await generateShareContent(type, data);
        setShareContent(content);
      }

      await shareToSocial(platform, content);
      
      if (platform === 'copy') {
        // Show success message for copy
        alert('Content copied to clipboard!');
      }
      
      setIsOpen(false);
    } catch (err) {
      console.error('Error sharing:', err);
      alert('Failed to share content. Please try again.');
    }
  };

  const defaultTrigger = (
    <button
      onClick={() => setIsOpen(true)}
      className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
    >
      <span>📤</span>
      <span>Share</span>
    </button>
  );

  return (
    <div className={`relative ${className}`}>
      {/* Trigger */}
      <div onClick={() => setIsOpen(true)}>
        {trigger || defaultTrigger}
      </div>

      {/* Share Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Share Your Achievement</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ✕
              </button>
            </div>

            {/* Preview */}
            {shareContent && (
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <h4 className="font-medium text-gray-900">{shareContent.title}</h4>
                <p className="text-sm text-gray-600">{shareContent.description}</p>
                <div className="flex flex-wrap gap-1">
                  {shareContent.hashtags.map((tag, index) => (
                    <span key={index} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Share Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleShare('twitter')}
                disabled={loading}
                className="flex items-center justify-center space-x-2 p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
              >
                <span>🐦</span>
                <span>Twitter</span>
              </button>

              <button
                onClick={() => handleShare('facebook')}
                disabled={loading}
                className="flex items-center justify-center space-x-2 p-3 bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors disabled:opacity-50"
              >
                <span>📘</span>
                <span>Facebook</span>
              </button>

              <button
                onClick={() => handleShare('whatsapp')}
                disabled={loading}
                className="flex items-center justify-center space-x-2 p-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
              >
                <span>💬</span>
                <span>WhatsApp</span>
              </button>

              <button
                onClick={() => handleShare('copy')}
                disabled={loading}
                className="flex items-center justify-center space-x-2 p-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
              >
                <span>📋</span>
                <span>Copy Link</span>
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-red-600 text-sm text-center">
                {error}
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className="text-center text-gray-600">
                <div className="animate-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2"></div>
                Generating share content...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Quick share buttons for common scenarios
export function QuickShareButton({ 
  type, 
  data, 
  platform, 
  className = '',
  children 
}: {
  type: 'stamp' | 'achievement' | 'leaderboard' | 'milestone';
  data: any;
  platform: 'twitter' | 'facebook' | 'whatsapp' | 'copy';
  className?: string;
  children: React.ReactNode;
}) {
  const { generateShareContent, shareToSocial } = useSocialSharing();

  const handleQuickShare = async () => {
    try {
      const content = await generateShareContent(type, data);
      await shareToSocial(platform, content);
      
      if (platform === 'copy') {
        alert('Content copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
      alert('Failed to share content. Please try again.');
    }
  };

  return (
    <button
      onClick={handleQuickShare}
      className={`transition-colors ${className}`}
    >
      {children}
    </button>
  );
}
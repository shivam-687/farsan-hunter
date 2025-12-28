'use client';

import React from 'react';
import { usePassport } from '@/hooks/usePassport';
import { PassportStamp } from '@/lib/passport-service';

interface PassportBookProps {
  className?: string;
}

export function PassportBook({ className = '' }: PassportBookProps) {
  const { stamps, stats, loading, error } = usePassport();

  if (loading) {
    return (
      <div className={`animate-pulse space-y-4 ${className}`}>
        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
        <div className="grid grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-500 mb-2">❌ Error loading passport</div>
        <p className="text-gray-600 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Passport Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-gray-900">🛂 Food Passport</h2>
        <p className="text-gray-600">Your verified food journey across Gujarat</p>
      </div>

      {/* Stats Overview */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.totalStamps}</div>
            <div className="text-sm text-blue-700">Total Stamps</div>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.uniqueVendors}</div>
            <div className="text-sm text-green-700">Vendors Visited</div>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{stats.uniqueDishes}</div>
            <div className="text-sm text-purple-700">Dishes Tried</div>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">{stats.averageConfidence.toFixed(0)}%</div>
            <div className="text-sm text-orange-700">Avg Quality</div>
          </div>
        </div>
      )}

      {/* Stamps Grid */}
      {stamps.length > 0 ? (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Your Food Stamps</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stamps.map((stamp) => (
              <StampCard key={stamp.id} stamp={stamp} />
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <div className="text-6xl mb-4">🍽️</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No stamps yet!
          </h3>
          <p className="text-gray-600 mb-4">
            Start your food journey by visiting vendors and taking verification photos
          </p>
          <div className="text-sm text-gray-500">
            📸 Take a selfie with your food to earn your first stamp
          </div>
        </div>
      )}
    </div>
  );
}

interface StampCardProps {
  stamp: PassportStamp;
}

function StampCard({ stamp }: StampCardProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return 'text-green-600 bg-green-50 border-green-200';
    if (confidence >= 70) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Stamp Image */}
      <div className="aspect-video bg-gray-100 relative overflow-hidden">
        <img
          src={stamp.verificationImageUrl}
          alt={`${stamp.dishName} verification`}
          className="w-full h-full object-cover"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjEyMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk3YTNiNCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkltYWdlIG5vdCBhdmFpbGFibGU8L3RleHQ+PC9zdmc+';
          }}
        />
        
        {/* Confidence Badge */}
        <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium border ${getConfidenceColor(stamp.confidence)}`}>
          {stamp.confidence}%
        </div>
      </div>

      {/* Stamp Details */}
      <div className="p-4 space-y-2">
        <div>
          <h4 className="font-semibold text-gray-900 truncate">{stamp.dishName}</h4>
          <p className="text-sm text-gray-600 truncate">{stamp.vendorName}</p>
        </div>
        
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{formatDate(stamp.verifiedAt)}</span>
          <span className="flex items-center">
            <span className="w-2 h-2 bg-green-400 rounded-full mr-1"></span>
            Verified
          </span>
        </div>

        {/* AI Reasoning (if available) */}
        {stamp.aiReasoning && (
          <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
            <div className="font-medium mb-1">AI Analysis:</div>
            <div className="line-clamp-2">{stamp.aiReasoning}</div>
          </div>
        )}
      </div>
    </div>
  );
}
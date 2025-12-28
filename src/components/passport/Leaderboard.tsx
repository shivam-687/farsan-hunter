'use client';

import React, { useState } from 'react';
import { useEnhancedLeaderboard } from '@/hooks/useGamification';

interface LeaderboardProps {
  limit?: number;
  className?: string;
}

export function Leaderboard({ limit = 10, className = '' }: LeaderboardProps) {
  const [leaderboardType, setLeaderboardType] = useState<'global' | 'friends'>('global');
  const { leaderboard, userRank, loading, error } = useEnhancedLeaderboard(leaderboardType, limit);

  if (loading) {
    return (
      <div className={`animate-pulse space-y-4 ${className}`}>
        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center space-x-4">
            <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
            <div className="flex-1 h-4 bg-gray-200 rounded"></div>
            <div className="w-16 h-4 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-500 mb-2">❌ Error loading leaderboard</div>
        <p className="text-gray-600 text-sm">{error}</p>
      </div>
    );
  }

  const getRankEmoji = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return '🏅';
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 2: return 'text-gray-600 bg-gray-50 border-gray-200';
      case 3: return 'text-orange-600 bg-orange-50 border-orange-200';
      default: return 'text-blue-600 bg-blue-50 border-blue-200';
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header with Toggle */}
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">🏆 Leaderboard</h2>
        <p className="text-gray-600">Top food explorers in the Farsan Hunter community</p>
        
        {/* Leaderboard Type Toggle */}
        <div className="flex justify-center">
          <div className="bg-gray-100 rounded-lg p-1 flex">
            <button
              onClick={() => setLeaderboardType('global')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                leaderboardType === 'global'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              🌍 Global
            </button>
            <button
              onClick={() => setLeaderboardType('friends')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                leaderboardType === 'friends'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              👥 Friends
            </button>
          </div>
        </div>

        {/* User's Rank */}
        {userRank && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-blue-800 font-medium">
              Your rank: #{userRank} {leaderboardType === 'global' ? 'globally' : 'among friends'}
            </p>
          </div>
        )}
      </div>

      {/* Leaderboard List */}
      {leaderboard.length > 0 ? (
        <div className="space-y-3">
          {leaderboard.map((entry) => {
            const rank = entry.rankPosition;
            return (
              <div
                key={entry.userId}
                className={`flex items-center space-x-4 p-4 rounded-lg border ${getRankColor(rank)}`}
              >
                {/* Rank */}
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-white border-2 border-current">
                  <span className="text-lg">{getRankEmoji(rank)}</span>
                </div>

                {/* User Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-gray-900">
                      {entry.displayName || `User ${entry.userId.slice(-6)}`}
                    </span>
                    <span className="text-sm text-gray-500">#{entry.rankPosition}</span>
                    {entry.level && (
                      <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full">
                        Lv.{entry.level}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                    <span>🏷️ {entry.totalStamps} stamps</span>
                    <span>🏪 {entry.uniqueVendors} vendors</span>
                    {entry.uniqueDishes > 0 && <span>🍽️ {entry.uniqueDishes} dishes</span>}
                    {entry.totalPoints !== undefined && (
                      <span>⭐ {entry.totalPoints} pts</span>
                    )}
                  </div>
                </div>

                {/* Score/Quality */}
                <div className="text-right">
                  {entry.averageConfidence > 0 ? (
                    <>
                      <div className="font-bold text-lg">{entry.averageConfidence.toFixed(0)}%</div>
                      <div className="text-xs text-gray-500">Quality</div>
                    </>
                  ) : (
                    <>
                      <div className="font-bold text-lg">{entry.totalStamps}</div>
                      <div className="text-xs text-gray-500">Stamps</div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <div className="text-6xl mb-4">🏆</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No rankings yet!
          </h3>
          <p className="text-gray-600">
            Be the first to earn stamps and claim the top spot
          </p>
        </div>
      )}

      {/* Legend */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-2">🏅 Ranking System</h4>
        <div className="text-sm text-blue-700 space-y-1">
          <div>• Ranked by total stamps collected</div>
          <div>• Tiebreaker: number of unique vendors visited</div>
          <div>• Quality score shows average verification confidence</div>
          <div>• Updated in real-time as users earn new stamps</div>
        </div>
      </div>
    </div>
  );
}
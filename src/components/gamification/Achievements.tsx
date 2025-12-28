'use client';

import React, { useState } from 'react';
import { useAchievements } from '@/hooks/useGamification';
import { Achievement, AchievementProgress } from '@/types/gamification';

interface AchievementsProps {
  className?: string;
}

export function Achievements({ className = '' }: AchievementsProps) {
  const { achievements, userAchievements, progress, loading, error } = useAchievements();
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  if (loading) {
    return (
      <div className={`animate-pulse space-y-4 ${className}`}>
        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-500 mb-2">❌ Error loading achievements</div>
        <p className="text-gray-600 text-sm">{error}</p>
      </div>
    );
  }

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'border-gray-300 bg-gray-50';
      case 'rare': return 'border-blue-300 bg-blue-50';
      case 'epic': return 'border-purple-300 bg-purple-50';
      case 'legendary': return 'border-yellow-300 bg-yellow-50';
      default: return 'border-gray-300 bg-gray-50';
    }
  };

  const getRarityBadge = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'bg-gray-100 text-gray-800';
      case 'rare': return 'bg-blue-100 text-blue-800';
      case 'epic': return 'bg-purple-100 text-purple-800';
      case 'legendary': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const categories = ['all', ...new Set(achievements.map(a => a.category))];
  const unlockedIds = new Set(userAchievements.map(ua => ua.achievementId));

  const filteredProgress = progress.filter(p => {
    if (filter === 'unlocked' && !p.isUnlocked) return false;
    if (filter === 'locked' && p.isUnlocked) return false;
    if (categoryFilter !== 'all' && p.achievement.category !== categoryFilter) return false;
    return true;
  });

  const unlockedCount = userAchievements.length;
  const totalCount = achievements.length;
  const completionPercentage = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">🏆 Achievements</h2>
        <p className="text-gray-600">Unlock badges by exploring Gujarat's amazing street food</p>
        
        {/* Progress Summary */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Progress</span>
            <span className="text-sm font-bold text-blue-600">{unlockedCount}/{totalCount}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${completionPercentage}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-600 mt-1">{completionPercentage}% Complete</p>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        {/* Status Filter */}
        <div className="flex justify-center">
          <div className="bg-gray-100 rounded-lg p-1 flex">
            {(['all', 'unlocked', 'locked'] as const).map((filterType) => (
              <button
                key={filterType}
                onClick={() => setFilter(filterType)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  filter === filterType
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {filterType === 'all' && '🎯 All'}
                {filterType === 'unlocked' && '✅ Unlocked'}
                {filterType === 'locked' && '🔒 Locked'}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex justify-center">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-white border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Categories</option>
            <option value="milestone">🎯 Milestones</option>
            <option value="variety">🌈 Variety</option>
            <option value="quality">⭐ Quality</option>
            <option value="social">👥 Social</option>
            <option value="special">✨ Special</option>
          </select>
        </div>
      </div>

      {/* Achievement Grid */}
      {filteredProgress.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProgress.map((achievementProgress) => {
            const { achievement, isUnlocked, progress: progressPercent, currentValue, targetValue } = achievementProgress;
            
            return (
              <div
                key={achievement.id}
                className={`relative p-4 rounded-lg border-2 transition-all duration-200 ${
                  isUnlocked 
                    ? `${getRarityColor(achievement.rarity)} shadow-md` 
                    : 'border-gray-200 bg-gray-50 opacity-75'
                }`}
              >
                {/* Rarity Badge */}
                <div className="absolute top-2 right-2">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${getRarityBadge(achievement.rarity)}`}>
                    {achievement.rarity}
                  </span>
                </div>

                {/* Achievement Icon */}
                <div className="text-center mb-3">
                  <div className={`text-4xl mb-2 ${isUnlocked ? '' : 'grayscale'}`}>
                    {achievement.icon}
                  </div>
                  <h3 className={`font-bold text-lg ${isUnlocked ? 'text-gray-900' : 'text-gray-500'}`}>
                    {achievement.name}
                  </h3>
                </div>

                {/* Description */}
                <p className={`text-sm text-center mb-3 ${isUnlocked ? 'text-gray-700' : 'text-gray-500'}`}>
                  {achievement.description}
                </p>

                {/* Progress Bar (for locked achievements) */}
                {!isUnlocked && (
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-gray-600 mb-1">
                      <span>Progress</span>
                      <span>{currentValue}/{targetValue}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Points */}
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-medium ${isUnlocked ? 'text-blue-600' : 'text-gray-500'}`}>
                    ⭐ {achievement.points} points
                  </span>
                  {isUnlocked && (
                    <span className="text-green-600 text-sm font-medium">
                      ✅ Unlocked
                    </span>
                  )}
                </div>

                {/* Unlock Date */}
                {isUnlocked && achievementProgress.unlockedAt && (
                  <div className="text-xs text-gray-500 mt-2 text-center">
                    Unlocked {new Date(achievementProgress.unlockedAt).toLocaleDateString()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <div className="text-6xl mb-4">🏆</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No achievements found
          </h3>
          <p className="text-gray-600">
            Try adjusting your filters or start exploring to unlock achievements!
          </p>
        </div>
      )}

      {/* Achievement Categories Legend */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-3">🏅 Achievement Categories</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-blue-700">
          <div>🎯 <strong>Milestones:</strong> Progress-based achievements</div>
          <div>🌈 <strong>Variety:</strong> Exploring different foods & vendors</div>
          <div>⭐ <strong>Quality:</strong> High-quality photo verifications</div>
          <div>👥 <strong>Social:</strong> Community and friend interactions</div>
          <div>✨ <strong>Special:</strong> Unique and time-based challenges</div>
        </div>
      </div>
    </div>
  );
}
'use client';

import React, { useState } from 'react';
import { Achievements } from './Achievements';
import { Friends } from './Friends';
import { SocialShare } from './SocialShare';
import { Leaderboard } from '../passport/Leaderboard';
import { useUserProfile, useAchievements } from '@/hooks/useGamification';

interface GamificationDashboardProps {
  className?: string;
}

export function GamificationDashboard({ className = '' }: GamificationDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'achievements' | 'leaderboard' | 'friends'>('overview');
  const { profile, loading: profileLoading } = useUserProfile();
  const { userAchievements, loading: achievementsLoading } = useAchievements();

  const tabs = [
    { id: 'overview', label: '📊 Overview', icon: '📊' },
    { id: 'achievements', label: '🏆 Achievements', icon: '🏆' },
    { id: 'leaderboard', label: '🏅 Leaderboard', icon: '🏅' },
    { id: 'friends', label: '👥 Friends', icon: '👥' },
  ] as const;

  const recentAchievements = userAchievements
    .sort((a, b) => new Date(b.unlockedAt).getTime() - new Date(a.unlockedAt).getTime())
    .slice(0, 3);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">🎮 Gamification Hub</h1>
        <p className="text-gray-600">Track your progress, compete with friends, and unlock achievements</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex justify-center">
        <div className="bg-gray-100 rounded-lg p-1 flex flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.icon}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Profile Summary */}
            {!profileLoading && profile && (
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                    {profile.displayName?.[0]?.toUpperCase() || profile.userId.slice(-2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900">
                      {profile.displayName || `User ${profile.userId.slice(-6)}`}
                    </h2>
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <span>Level {profile.level}</span>
                      <span>⭐ {profile.totalPoints} points</span>
                      {profile.favoriteCuisine && <span>🍽️ {profile.favoriteCuisine}</span>}
                    </div>
                  </div>
                  <SocialShare
                    type="milestone"
                    data={{
                      level: profile.level,
                      totalPoints: profile.totalPoints,
                      displayName: profile.displayName || `User ${profile.userId.slice(-6)}`,
                    }}
                    trigger={
                      <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                        📤 Share Progress
                      </button>
                    }
                  />
                </div>
                {profile.bio && (
                  <p className="text-gray-700 mt-3">{profile.bio}</p>
                )}
              </div>
            )}

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-blue-600">{profile?.level || 1}</div>
                <div className="text-sm text-gray-600">Level</div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-purple-600">{profile?.totalPoints || 0}</div>
                <div className="text-sm text-gray-600">Points</div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-green-600">{userAchievements.length}</div>
                <div className="text-sm text-gray-600">Achievements</div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-orange-600">0</div>
                <div className="text-sm text-gray-600">Friends</div>
              </div>
            </div>

            {/* Recent Achievements */}
            {!achievementsLoading && recentAchievements.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-900">🏆 Recent Achievements</h3>
                  <button
                    onClick={() => setActiveTab('achievements')}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    View All →
                  </button>
                </div>
                <div className="space-y-3">
                  {recentAchievements.map((achievement) => (
                    <div key={achievement.id} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                      <div className="text-2xl">{achievement.achievement?.icon}</div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{achievement.achievement?.name}</h4>
                        <p className="text-sm text-gray-600">{achievement.achievement?.description}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-blue-600">
                          +{achievement.achievement?.points} pts
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(achievement.unlockedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => setActiveTab('achievements')}
                className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-lg hover:shadow-md transition-shadow text-left"
              >
                <div className="text-2xl mb-2">🏆</div>
                <h3 className="font-medium text-gray-900">View Achievements</h3>
                <p className="text-sm text-gray-600">See all unlocked badges and progress</p>
              </button>

              <button
                onClick={() => setActiveTab('leaderboard')}
                className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg hover:shadow-md transition-shadow text-left"
              >
                <div className="text-2xl mb-2">🏅</div>
                <h3 className="font-medium text-gray-900">Check Rankings</h3>
                <p className="text-sm text-gray-600">See how you rank against others</p>
              </button>

              <button
                onClick={() => setActiveTab('friends')}
                className="p-4 bg-gradient-to-r from-green-50 to-teal-50 border border-green-200 rounded-lg hover:shadow-md transition-shadow text-left"
              >
                <div className="text-2xl mb-2">👥</div>
                <h3 className="font-medium text-gray-900">Connect Friends</h3>
                <p className="text-sm text-gray-600">Add friends and compete together</p>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'achievements' && <Achievements />}
        {activeTab === 'leaderboard' && <Leaderboard />}
        {activeTab === 'friends' && <Friends />}
      </div>
    </div>
  );
}
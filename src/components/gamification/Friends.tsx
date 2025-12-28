'use client';

import React, { useState } from 'react';
import { useFriends } from '@/hooks/useGamification';

interface FriendsProps {
  className?: string;
}

export function Friends({ className = '' }: FriendsProps) {
  const { friends, loading, error, sendFriendRequest } = useFriends();
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [friendId, setFriendId] = useState('');
  const [addingFriend, setAddingFriend] = useState(false);

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!friendId.trim()) return;

    try {
      setAddingFriend(true);
      await sendFriendRequest(friendId.trim());
      setFriendId('');
      setShowAddFriend(false);
      alert('Friend request sent successfully!');
    } catch (err) {
      console.error('Error sending friend request:', err);
      alert('Failed to send friend request. Please check the user ID and try again.');
    } finally {
      setAddingFriend(false);
    }
  };

  if (loading) {
    return (
      <div className={`animate-pulse space-y-4 ${className}`}>
        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center space-x-4 p-4 bg-gray-200 rounded-lg">
            <div className="w-12 h-12 bg-gray-300 rounded-full"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
              <div className="h-3 bg-gray-300 rounded w-1/3"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-500 mb-2">❌ Error loading friends</div>
        <p className="text-gray-600 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">👥 Friends</h2>
          <p className="text-gray-600">Connect with fellow food explorers</p>
        </div>
        <button
          onClick={() => setShowAddFriend(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <span>➕</span>
          <span>Add Friend</span>
        </button>
      </div>

      {/* Add Friend Modal */}
      {showAddFriend && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Add Friend</h3>
              <button
                onClick={() => setShowAddFriend(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddFriend} className="space-y-4">
              <div>
                <label htmlFor="friendId" className="block text-sm font-medium text-gray-700 mb-2">
                  Friend's User ID
                </label>
                <input
                  type="text"
                  id="friendId"
                  value={friendId}
                  onChange={(e) => setFriendId(e.target.value)}
                  placeholder="Enter user ID..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Ask your friend for their user ID from their profile page
                </p>
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddFriend(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingFriend || !friendId.trim()}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {addingFriend ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Friends List */}
      {friends.length > 0 ? (
        <div className="space-y-3">
          {friends.map((friend) => (
            <div
              key={friend.id}
              className="flex items-center space-x-4 p-4 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
            >
              {/* Avatar */}
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                {friend.profile?.displayName?.[0]?.toUpperCase() || 
                 friend.friendId.slice(-2).toUpperCase()}
              </div>

              {/* Friend Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <h3 className="font-semibold text-gray-900 truncate">
                    {friend.profile?.displayName || `User ${friend.friendId.slice(-6)}`}
                  </h3>
                  {friend.profile?.level && (
                    <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full">
                      Lv.{friend.profile.level}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  {friend.profile?.totalPoints !== undefined && (
                    <span>⭐ {friend.profile.totalPoints} points</span>
                  )}
                  {friend.profile?.favoriteCuisine && (
                    <span>🍽️ Loves {friend.profile.favoriteCuisine}</span>
                  )}
                </div>

                {friend.profile?.bio && (
                  <p className="text-sm text-gray-600 mt-1 truncate">
                    {friend.profile.bio}
                  </p>
                )}
              </div>

              {/* Friend Actions */}
              <div className="flex items-center space-x-2">
                <button className="p-2 text-gray-400 hover:text-blue-600 transition-colors">
                  💬
                </button>
                <button className="p-2 text-gray-400 hover:text-green-600 transition-colors">
                  🏆
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <div className="text-6xl mb-4">👥</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No friends yet
          </h3>
          <p className="text-gray-600 mb-4">
            Add friends to compete on leaderboards and share your food journey
          </p>
          <button
            onClick={() => setShowAddFriend(true)}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Add Your First Friend
          </button>
        </div>
      )}

      {/* Friends Stats */}
      {friends.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">👥 Your Network</h4>
          <div className="text-sm text-blue-700 space-y-1">
            <div>• {friends.length} friends connected</div>
            <div>• Compete on friends leaderboard</div>
            <div>• Share achievements and discoveries</div>
            <div>• Challenge each other to try new foods</div>
          </div>
        </div>
      )}
    </div>
  );
}
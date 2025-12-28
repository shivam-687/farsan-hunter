import { useState, useEffect, useCallback } from 'react';
import { 
  Achievement, 
  UserAchievement, 
  UserProfile, 
  Friend, 
  LeaderboardEntry,
  AchievementProgress,
  ShareableContent
} from '@/types/gamification';

// Hook for achievements
export function useAchievements() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [progress, setProgress] = useState<AchievementProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAchievements = useCallback(async (includeProgress = true) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/gamification/achievements?includeProgress=${includeProgress}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch achievements');
      }

      const data = await response.json();
      setAchievements(data.achievements || []);
      setUserAchievements(data.userAchievements || []);
      if (data.progress) {
        setProgress(data.progress);
      }

    } catch (err) {
      console.error('Error fetching achievements:', err);
      setError(err instanceof Error ? err.message : 'Failed to load achievements');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAchievements();
  }, [fetchAchievements]);

  return {
    achievements,
    userAchievements,
    progress,
    loading,
    error,
    refreshAchievements: fetchAchievements,
  };
}

// Hook for enhanced leaderboard
export function useEnhancedLeaderboard(type: 'global' | 'friends' = 'global', limit = 10) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [userRank, setUserRank] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/gamification/leaderboard?type=${type}&limit=${limit}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch leaderboard');
      }

      const data = await response.json();
      setLeaderboard(data.leaderboard || []);
      setUserRank(data.userRank);

    } catch (err) {
      console.error('Error fetching leaderboard:', err);
      setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  }, [type, limit]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  return {
    leaderboard,
    userRank,
    loading,
    error,
    refreshLeaderboard: fetchLeaderboard,
  };
}

// Hook for user profile
export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/gamification/profile');
      
      if (!response.ok) {
        throw new Error('Failed to fetch profile');
      }

      const data = await response.json();
      setProfile(data.profile);

    } catch (err) {
      console.error('Error fetching profile:', err);
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProfile = useCallback(async (profileData: Partial<UserProfile>) => {
    try {
      setError(null);

      const response = await fetch('/api/gamification/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profileData),
      });

      if (!response.ok) {
        throw new Error('Failed to update profile');
      }

      const data = await response.json();
      setProfile(data.profile);
      return data.profile;

    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err instanceof Error ? err.message : 'Failed to update profile');
      throw err;
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return {
    profile,
    loading,
    error,
    updateProfile,
    refreshProfile: fetchProfile,
  };
}

// Hook for friends
export function useFriends() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFriends = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/gamification/friends');
      
      if (!response.ok) {
        throw new Error('Failed to fetch friends');
      }

      const data = await response.json();
      setFriends(data.friends || []);

    } catch (err) {
      console.error('Error fetching friends:', err);
      setError(err instanceof Error ? err.message : 'Failed to load friends');
    } finally {
      setLoading(false);
    }
  }, []);

  const sendFriendRequest = useCallback(async (friendId: string) => {
    try {
      setError(null);

      const response = await fetch('/api/gamification/friends', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ friendId }),
      });

      if (!response.ok) {
        throw new Error('Failed to send friend request');
      }

      const data = await response.json();
      await fetchFriends(); // Refresh friends list
      return data.friendRequest;

    } catch (err) {
      console.error('Error sending friend request:', err);
      setError(err instanceof Error ? err.message : 'Failed to send friend request');
      throw err;
    }
  }, [fetchFriends]);

  useEffect(() => {
    fetchFriends();
  }, [fetchFriends]);

  return {
    friends,
    loading,
    error,
    sendFriendRequest,
    refreshFriends: fetchFriends,
  };
}

// Hook for social sharing
export function useSocialSharing() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateShareContent = useCallback(async (
    type: 'stamp' | 'achievement' | 'leaderboard' | 'milestone',
    data: any
  ): Promise<ShareableContent> => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/gamification/share', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type, data }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate share content');
      }

      const result = await response.json();
      return result.content;

    } catch (err) {
      console.error('Error generating share content:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate share content');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const shareToSocial = useCallback(async (
    platform: 'twitter' | 'facebook' | 'whatsapp' | 'copy',
    content: ShareableContent
  ) => {
    try {
      const text = `${content.title}\n\n${content.description}\n\n${content.hashtags.join(' ')}`;
      const url = content.url;

      switch (platform) {
        case 'twitter':
          const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
          window.open(twitterUrl, '_blank');
          break;

        case 'facebook':
          const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`;
          window.open(facebookUrl, '_blank');
          break;

        case 'whatsapp':
          const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
          window.open(whatsappUrl, '_blank');
          break;

        case 'copy':
          await navigator.clipboard.writeText(`${text}\n${url}`);
          break;

        default:
          throw new Error('Unsupported platform');
      }
    } catch (err) {
      console.error('Error sharing to social:', err);
      setError(err instanceof Error ? err.message : 'Failed to share content');
      throw err;
    }
  }, []);

  return {
    loading,
    error,
    generateShareContent,
    shareToSocial,
  };
}
// Types for gamification and social features

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'milestone' | 'variety' | 'quality' | 'social' | 'special';
  criteria: Record<string, any>;
  points: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  createdAt: string;
}

export interface UserAchievement {
  id: string;
  userId: string;
  achievementId: string;
  unlockedAt: string;
  progress?: Record<string, any>;
  achievement?: Achievement;
}

export interface UserProfile {
  userId: string;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  favoriteCuisine?: string;
  privacyLevel: 'public' | 'friends' | 'private';
  totalPoints: number;
  level: number;
  createdAt: string;
  updatedAt: string;
}

export interface Friend {
  id: string;
  userId: string;
  friendId: string;
  status: 'pending' | 'accepted' | 'blocked';
  createdAt: string;
  acceptedAt?: string;
  profile?: UserProfile;
}

export interface LeaderboardEntry {
  userId: string;
  displayName?: string;
  totalStamps: number;
  uniqueVendors: number;
  uniqueDishes: number;
  averageConfidence: number;
  totalPoints?: number;
  level?: number;
  rankPosition: number;
}

export interface AchievementProgress {
  achievementId: string;
  achievement: Achievement;
  isUnlocked: boolean;
  progress: number; // 0-100 percentage
  currentValue: number;
  targetValue: number;
  unlockedAt?: string;
}

export interface SocialStats {
  friendsCount: number;
  globalRank: number;
  friendsRank: number;
  totalShares: number;
  likesReceived: number;
}

export interface ShareableContent {
  type: 'stamp' | 'achievement' | 'leaderboard' | 'milestone';
  title: string;
  description: string;
  imageUrl?: string;
  url: string;
  hashtags: string[];
}

// API Response types
export interface AchievementsResponse {
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  progress: AchievementProgress[];
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  userRank?: number;
  total: number;
  type: 'global' | 'friends';
}

export interface FriendsResponse {
  friends: Friend[];
  pendingRequests: Friend[];
  total: number;
}

export interface ProfileResponse {
  profile: UserProfile;
  achievements: UserAchievement[];
  stats: {
    totalStamps: number;
    uniqueVendors: number;
    uniqueDishes: number;
    averageConfidence: number;
    joinedDaysAgo: number;
  };
}
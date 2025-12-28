import { supabase } from './supabase';
import { 
  Achievement, 
  UserAchievement, 
  UserProfile, 
  Friend, 
  LeaderboardEntry,
  AchievementProgress,
  ShareableContent
} from '@/types/gamification';

/**
 * Get all available achievements
 */
export async function getAchievements(): Promise<Achievement[]> {
  try {
    const { data, error } = await supabase()
      .from('achievements')
      .select('*')
      .order('category', { ascending: true })
      .order('points', { ascending: true });

    if (error) {
      console.error('Error fetching achievements:', error);
      throw new Error('Failed to fetch achievements');
    }

    return data.map(achievement => ({
      id: achievement.id,
      name: achievement.name,
      description: achievement.description,
      icon: achievement.icon,
      category: achievement.category,
      criteria: achievement.criteria,
      points: achievement.points,
      rarity: achievement.rarity,
      createdAt: achievement.created_at,
    }));
  } catch (error) {
    console.error('Error in getAchievements:', error);
    throw error;
  }
}

/**
 * Get user's unlocked achievements
 */
export async function getUserAchievements(userId: string): Promise<UserAchievement[]> {
  try {
    const { data, error } = await supabase()
      .from('user_achievements')
      .select(`
        *,
        achievement:achievements(*)
      `)
      .eq('user_id', userId)
      .order('unlocked_at', { ascending: false });

    if (error) {
      console.error('Error fetching user achievements:', error);
      throw new Error('Failed to fetch user achievements');
    }

    return data.map(userAchievement => ({
      id: userAchievement.id,
      userId: userAchievement.user_id,
      achievementId: userAchievement.achievement_id,
      unlockedAt: userAchievement.unlocked_at,
      progress: userAchievement.progress,
      achievement: userAchievement.achievement ? {
        id: userAchievement.achievement.id,
        name: userAchievement.achievement.name,
        description: userAchievement.achievement.description,
        icon: userAchievement.achievement.icon,
        category: userAchievement.achievement.category,
        criteria: userAchievement.achievement.criteria,
        points: userAchievement.achievement.points,
        rarity: userAchievement.achievement.rarity,
        createdAt: userAchievement.achievement.created_at,
      } : undefined,
    }));
  } catch (error) {
    console.error('Error in getUserAchievements:', error);
    throw error;
  }
}

/**
 * Get user's achievement progress
 */
export async function getAchievementProgress(userId: string): Promise<AchievementProgress[]> {
  try {
    const [achievements, userAchievements, userStats] = await Promise.all([
      getAchievements(),
      getUserAchievements(userId),
      getUserStats(userId)
    ]);

    const unlockedAchievementIds = new Set(userAchievements.map(ua => ua.achievementId));

    return achievements.map(achievement => {
      const isUnlocked = unlockedAchievementIds.has(achievement.id);
      const userAchievement = userAchievements.find(ua => ua.achievementId === achievement.id);
      
      let currentValue = 0;
      let targetValue = 1;
      let progress = 0;

      // Calculate progress based on achievement criteria
      if (achievement.criteria.stamps_required) {
        currentValue = userStats.totalStamps;
        targetValue = achievement.criteria.stamps_required;
      } else if (achievement.criteria.unique_vendors) {
        currentValue = userStats.uniqueVendors;
        targetValue = achievement.criteria.unique_vendors;
      } else if (achievement.criteria.unique_dishes) {
        currentValue = userStats.uniqueDishes;
        targetValue = achievement.criteria.unique_dishes;
      } else if (achievement.criteria.min_confidence && achievement.criteria.min_stamps) {
        currentValue = userStats.totalStamps >= achievement.criteria.min_stamps ? 
          Math.round(userStats.averageConfidence) : 0;
        targetValue = achievement.criteria.min_confidence;
      }

      progress = isUnlocked ? 100 : Math.min(100, Math.round((currentValue / targetValue) * 100));

      return {
        achievementId: achievement.id,
        achievement,
        isUnlocked,
        progress,
        currentValue,
        targetValue,
        unlockedAt: userAchievement?.unlockedAt,
      };
    });
  } catch (error) {
    console.error('Error in getAchievementProgress:', error);
    throw error;
  }
}

/**
 * Get user profile
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase()
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('Error fetching user profile:', error);
      throw new Error('Failed to fetch user profile');
    }

    if (!data) {
      return null;
    }

    return {
      userId: data.user_id,
      displayName: data.display_name,
      avatarUrl: data.avatar_url,
      bio: data.bio,
      favoriteCuisine: data.favorite_cuisine,
      privacyLevel: data.privacy_level,
      totalPoints: data.total_points,
      level: data.level,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  } catch (error) {
    console.error('Error in getUserProfile:', error);
    throw error;
  }
}

/**
 * Create or update user profile
 */
export async function upsertUserProfile(profile: Partial<UserProfile> & { userId: string }): Promise<UserProfile> {
  try {
    const { data, error } = await supabase()
      .from('user_profiles')
      .upsert({
        user_id: profile.userId,
        display_name: profile.displayName,
        avatar_url: profile.avatarUrl,
        bio: profile.bio,
        favorite_cuisine: profile.favoriteCuisine,
        privacy_level: profile.privacyLevel || 'public',
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error('Error upserting user profile:', error);
      throw new Error('Failed to update user profile');
    }

    return {
      userId: data.user_id,
      displayName: data.display_name,
      avatarUrl: data.avatar_url,
      bio: data.bio,
      favoriteCuisine: data.favorite_cuisine,
      privacyLevel: data.privacy_level,
      totalPoints: data.total_points,
      level: data.level,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  } catch (error) {
    console.error('Error in upsertUserProfile:', error);
    throw error;
  }
}

/**
 * Get enhanced leaderboard with profiles
 */
export async function getEnhancedLeaderboard(limit: number = 10): Promise<LeaderboardEntry[]> {
  try {
    const { data, error } = await supabase()
      .rpc('get_leaderboard', { limit_count: limit });

    if (error) {
      console.error('Error fetching enhanced leaderboard:', error);
      throw new Error('Failed to fetch leaderboard');
    }

    // Get profiles for leaderboard users
    const userIds = data.map((entry: any) => entry.user_id);
    const { data: profiles } = await supabase()
      .from('user_profiles')
      .select('*')
      .in('user_id', userIds);

    const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

    // Get detailed stats for each user
    const enhancedEntries = await Promise.all(
      data.map(async (entry: any) => {
        const profile = profileMap.get(entry.user_id);
        const stats = await getUserStats(entry.user_id);
        
        return {
          userId: entry.user_id,
          displayName: profile?.display_name || `User ${entry.user_id.slice(-6)}`,
          totalStamps: entry.total_stamps,
          uniqueVendors: entry.unique_places,
          uniqueDishes: stats.uniqueDishes,
          averageConfidence: stats.averageConfidence,
          totalPoints: profile?.total_points || 0,
          level: profile?.level || 1,
          rankPosition: entry.rank_position,
        };
      })
    );

    return enhancedEntries;
  } catch (error) {
    console.error('Error in getEnhancedLeaderboard:', error);
    throw error;
  }
}

/**
 * Get friends leaderboard
 */
export async function getFriendsLeaderboard(userId: string, limit: number = 10): Promise<LeaderboardEntry[]> {
  try {
    const { data, error } = await supabase()
      .rpc('get_friends_leaderboard', { 
        user_id_param: userId, 
        limit_count: limit 
      });

    if (error) {
      console.error('Error fetching friends leaderboard:', error);
      throw new Error('Failed to fetch friends leaderboard');
    }

    return data.map((entry: any) => ({
      userId: entry.user_id,
      displayName: entry.display_name,
      totalStamps: entry.total_stamps,
      uniqueVendors: entry.unique_vendors,
      uniqueDishes: 0, // Will be calculated separately if needed
      averageConfidence: 0, // Will be calculated separately if needed
      totalPoints: entry.total_points,
      level: entry.level,
      rankPosition: entry.rank_position,
    }));
  } catch (error) {
    console.error('Error in getFriendsLeaderboard:', error);
    throw error;
  }
}

/**
 * Get user's friends
 */
export async function getUserFriends(userId: string): Promise<Friend[]> {
  try {
    const { data, error } = await supabase()
      .from('user_friends')
      .select(`
        *,
        friend_profile:user_profiles!user_friends_friend_id_fkey(*)
      `)
      .eq('user_id', userId)
      .eq('status', 'accepted');

    if (error) {
      console.error('Error fetching user friends:', error);
      throw new Error('Failed to fetch friends');
    }

    return data.map(friend => ({
      id: friend.id,
      userId: friend.user_id,
      friendId: friend.friend_id,
      status: friend.status,
      createdAt: friend.created_at,
      acceptedAt: friend.accepted_at,
      profile: friend.friend_profile ? {
        userId: friend.friend_profile.user_id,
        displayName: friend.friend_profile.display_name,
        avatarUrl: friend.friend_profile.avatar_url,
        bio: friend.friend_profile.bio,
        favoriteCuisine: friend.friend_profile.favorite_cuisine,
        privacyLevel: friend.friend_profile.privacy_level,
        totalPoints: friend.friend_profile.total_points,
        level: friend.friend_profile.level,
        createdAt: friend.friend_profile.created_at,
        updatedAt: friend.friend_profile.updated_at,
      } : undefined,
    }));
  } catch (error) {
    console.error('Error in getUserFriends:', error);
    throw error;
  }
}

/**
 * Send friend request
 */
export async function sendFriendRequest(userId: string, friendId: string): Promise<Friend> {
  try {
    const { data, error } = await supabase()
      .from('user_friends')
      .insert({
        user_id: userId,
        friend_id: friendId,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      console.error('Error sending friend request:', error);
      throw new Error('Failed to send friend request');
    }

    return {
      id: data.id,
      userId: data.user_id,
      friendId: data.friend_id,
      status: data.status,
      createdAt: data.created_at,
      acceptedAt: data.accepted_at,
    };
  } catch (error) {
    console.error('Error in sendFriendRequest:', error);
    throw error;
  }
}

/**
 * Accept friend request
 */
export async function acceptFriendRequest(requestId: string): Promise<Friend> {
  try {
    const { data, error } = await supabase()
      .from('user_friends')
      .update({
        status: 'accepted',
        accepted_at: new Date().toISOString(),
      })
      .eq('id', requestId)
      .select()
      .single();

    if (error) {
      console.error('Error accepting friend request:', error);
      throw new Error('Failed to accept friend request');
    }

    return {
      id: data.id,
      userId: data.user_id,
      friendId: data.friend_id,
      status: data.status,
      createdAt: data.created_at,
      acceptedAt: data.accepted_at,
    };
  } catch (error) {
    console.error('Error in acceptFriendRequest:', error);
    throw error;
  }
}

/**
 * Generate shareable content for social media
 */
export function generateShareableContent(
  type: 'stamp' | 'achievement' | 'leaderboard' | 'milestone',
  data: any
): ShareableContent {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://farsan-hunter.vercel.app';
  
  switch (type) {
    case 'stamp':
      return {
        type: 'stamp',
        title: `Just verified ${data.dishName} at ${data.vendorName}! 🍽️`,
        description: `Another delicious experience added to my Farsan Hunter passport! Join me in exploring Gujarat's amazing street food scene.`,
        imageUrl: data.verificationImageUrl,
        url: `${baseUrl}/profile`,
        hashtags: ['#FarsanHunter', '#GujaratiFood', '#StreetFood', '#FoodieLife'],
      };

    case 'achievement':
      return {
        type: 'achievement',
        title: `Achievement Unlocked: ${data.name} ${data.icon}`,
        description: `${data.description} - Earned ${data.points} points on Farsan Hunter!`,
        url: `${baseUrl}/profile`,
        hashtags: ['#FarsanHunter', '#Achievement', '#FoodieGoals', '#GujaratiFood'],
      };

    case 'leaderboard':
      return {
        type: 'leaderboard',
        title: `Ranked #${data.rank} on Farsan Hunter! 🏆`,
        description: `${data.totalStamps} stamps collected, ${data.uniqueVendors} vendors visited. Join the food exploration challenge!`,
        url: `${baseUrl}/leaderboard`,
        hashtags: ['#FarsanHunter', '#Leaderboard', '#FoodChallenge', '#GujaratiFood'],
      };

    case 'milestone':
      return {
        type: 'milestone',
        title: `Level ${data.level} Food Explorer! 🌟`,
        description: `Reached ${data.totalPoints} points exploring Gujarat's amazing street food scene. What's your favorite farsan?`,
        url: `${baseUrl}/profile`,
        hashtags: ['#FarsanHunter', '#Milestone', '#FoodExplorer', '#GujaratiFood'],
      };

    default:
      throw new Error('Invalid shareable content type');
  }
}

/**
 * Get user stats (helper function)
 */
async function getUserStats(userId: string) {
  const { data, error } = await supabase()
    .from('user_stamps')
    .select('vendor_name, dish_name, confidence')
    .eq('user_id', userId);

  if (error) {
    throw new Error('Failed to fetch user stats');
  }

  const uniqueVendors = new Set(data.map(s => s.vendor_name)).size;
  const uniqueDishes = new Set(data.map(s => s.dish_name)).size;
  const averageConfidence = data.length > 0 
    ? data.reduce((sum, s) => sum + (s.confidence || 0), 0) / data.length 
    : 0;

  return {
    totalStamps: data.length,
    uniqueVendors,
    uniqueDishes,
    averageConfidence: Math.round(averageConfidence * 100) / 100,
  };
}
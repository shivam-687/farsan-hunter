import { supabase } from './supabase';

export interface PassportStamp {
  id: string;
  userId: string;
  placeId: string;
  dishName: string;
  vendorName: string;
  verificationImageUrl: string;
  verificationImageKey: string;
  verifiedAt: string;
  stampType: 'food_verification' | 'check_in' | 'special_achievement';
  confidence: number;
  aiReasoning?: string;
  pointsEarned?: number;
}

export interface StampCreationRequest {
  userId: string;
  placeId?: string;
  vendorName: string;
  dishName: string;
  verificationImageUrl: string;
  verificationImageKey: string;
  confidence: number;
  aiReasoning?: string;
  pointsEarned?: number;
}

export interface UserStats {
  totalStamps: number;
  uniqueVendors: number;
  uniqueDishes: number;
  averageConfidence: number;
  recentStamps: PassportStamp[];
}

/**
 * Create a new passport stamp for a verified food experience
 */
export async function createPassportStamp(request: StampCreationRequest): Promise<PassportStamp> {
  try {
    const stampData = {
      user_id: request.userId,
      place_id: request.placeId || null,
      vendor_name: request.vendorName,
      dish_name: request.dishName,
      verification_image_url: request.verificationImageUrl,
      verification_image_key: request.verificationImageKey,
      stamp_type: 'food_verification' as const,
      confidence: request.confidence,
      ai_reasoning: request.aiReasoning,
      points_earned: request.pointsEarned || 10,
      verified_at: new Date().toISOString(),
    };

    const { data, error } = await supabase()
      .from('user_stamps')
      .insert(stampData)
      .select()
      .single();

    if (error) {
      console.error('Error creating passport stamp:', error);
      throw new Error('Failed to create passport stamp');
    }

    return {
      id: data.id,
      userId: data.user_id,
      placeId: data.place_id,
      dishName: data.dish_name,
      vendorName: data.vendor_name,
      verificationImageUrl: data.verification_image_url,
      verificationImageKey: data.verification_image_key,
      verifiedAt: data.verified_at,
      stampType: data.stamp_type,
      confidence: data.confidence,
      aiReasoning: data.ai_reasoning,
      pointsEarned: data.points_earned,
    };
  } catch (error) {
    console.error('Error in createPassportStamp:', error);
    throw error;
  }
}

/**
 * Get all passport stamps for a user
 */
export async function getUserStamps(userId: string): Promise<PassportStamp[]> {
  try {
    const { data, error } = await supabase()
      .from('user_stamps')
      .select('*')
      .eq('user_id', userId)
      .order('verified_at', { ascending: false });

    if (error) {
      console.error('Error fetching user stamps:', error);
      throw new Error('Failed to fetch user stamps');
    }

    return data.map(stamp => ({
      id: stamp.id,
      userId: stamp.user_id,
      placeId: stamp.place_id,
      dishName: stamp.dish_name,
      vendorName: stamp.vendor_name,
      verificationImageUrl: stamp.verification_image_url,
      verificationImageKey: stamp.verification_image_key,
      verifiedAt: stamp.verified_at,
      stampType: stamp.stamp_type,
      confidence: stamp.confidence,
      aiReasoning: stamp.ai_reasoning,
      pointsEarned: stamp.points_earned,
    }));
  } catch (error) {
    console.error('Error in getUserStamps:', error);
    throw error;
  }
}

/**
 * Get user statistics for gamification
 */
export async function getUserStats(userId: string): Promise<UserStats> {
  try {
    const stamps = await getUserStamps(userId);
    
    const uniqueVendors = new Set(stamps.map(s => s.vendorName)).size;
    const uniqueDishes = new Set(stamps.map(s => s.dishName)).size;
    const averageConfidence = stamps.length > 0 
      ? stamps.reduce((sum, s) => sum + s.confidence, 0) / stamps.length 
      : 0;

    return {
      totalStamps: stamps.length,
      uniqueVendors,
      uniqueDishes,
      averageConfidence: Math.round(averageConfidence * 100) / 100,
      recentStamps: stamps.slice(0, 5), // Last 5 stamps
    };
  } catch (error) {
    console.error('Error in getUserStats:', error);
    throw error;
  }
}

/**
 * Check if user has already verified this dish at this vendor
 */
export async function hasUserVerifiedDish(
  userId: string, 
  vendorName: string, 
  dishName: string
): Promise<boolean> {
  try {
    const { data, error } = await supabase()
      .from('user_stamps')
      .select('id')
      .eq('user_id', userId)
      .eq('vendor_name', vendorName)
      .eq('dish_name', dishName)
      .limit(1);

    if (error) {
      console.error('Error checking existing verification:', error);
      return false;
    }

    return data.length > 0;
  } catch (error) {
    console.error('Error in hasUserVerifiedDish:', error);
    return false;
  }
}

/**
 * Get leaderboard data for gamification
 */
export async function getLeaderboard(limit: number = 10): Promise<Array<{
  userId: string;
  totalStamps: number;
  uniqueVendors: number;
  uniqueDishes: number;
  averageConfidence: number;
}>> {
  try {
    const { data, error } = await supabase()
      .from('user_stamps')
      .select('user_id, confidence, vendor_name, dish_name')
      .order('verified_at', { ascending: false });

    if (error) {
      console.error('Error fetching leaderboard data:', error);
      throw new Error('Failed to fetch leaderboard data');
    }

    // Group by user and calculate stats
    const userStats = new Map();
    
    data.forEach(stamp => {
      const userId = stamp.user_id;
      if (!userStats.has(userId)) {
        userStats.set(userId, {
          userId,
          totalStamps: 0,
          vendors: new Set(),
          dishes: new Set(),
          confidenceSum: 0,
        });
      }
      
      const stats = userStats.get(userId);
      stats.totalStamps++;
      stats.vendors.add(stamp.vendor_name);
      stats.dishes.add(stamp.dish_name);
      stats.confidenceSum += stamp.confidence;
    });

    // Convert to leaderboard format and sort
    const leaderboard = Array.from(userStats.values())
      .map(stats => ({
        userId: stats.userId,
        totalStamps: stats.totalStamps,
        uniqueVendors: stats.vendors.size,
        uniqueDishes: stats.dishes.size,
        averageConfidence: Math.round((stats.confidenceSum / stats.totalStamps) * 100) / 100,
      }))
      .sort((a, b) => {
        // Sort by total stamps first, then by unique vendors
        if (b.totalStamps !== a.totalStamps) {
          return b.totalStamps - a.totalStamps;
        }
        return b.uniqueVendors - a.uniqueVendors;
      })
      .slice(0, limit);

    return leaderboard;
  } catch (error) {
    console.error('Error in getLeaderboard:', error);
    throw error;
  }
}

/**
 * Award special achievements based on user activity
 */
export async function checkAndAwardAchievements(userId: string): Promise<string[]> {
  try {
    const stats = await getUserStats(userId);
    const achievements: string[] = [];

    // First stamp achievement
    if (stats.totalStamps === 1) {
      achievements.push('First Bite - Your food journey begins!');
    }

    // Milestone achievements
    if (stats.totalStamps === 5) {
      achievements.push('Food Explorer - 5 verified experiences!');
    }
    
    if (stats.totalStamps === 10) {
      achievements.push('Street Food Enthusiast - 10 verified experiences!');
    }
    
    if (stats.totalStamps === 25) {
      achievements.push('Farsan Hunter - 25 verified experiences!');
    }

    // Variety achievements
    if (stats.uniqueVendors >= 5) {
      achievements.push('Vendor Hopper - Visited 5 different vendors!');
    }
    
    if (stats.uniqueDishes >= 10) {
      achievements.push('Taste Explorer - Tried 10 different dishes!');
    }

    // Quality achievements
    if (stats.averageConfidence >= 90 && stats.totalStamps >= 5) {
      achievements.push('Photo Pro - High quality verifications!');
    }

    return achievements;
  } catch (error) {
    console.error('Error checking achievements:', error);
    return [];
  }
}
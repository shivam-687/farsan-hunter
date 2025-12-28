export interface TastePreferences {
  spiceLevel: 'mild' | 'medium' | 'spicy' | 'extra-spicy';
  texturePreference: 'crunchy' | 'soft' | 'mixed';
  dietaryRestrictions: string[];
  favoriteCategories: string[];
  completedAt: string;
}

export class TasteProfileService {
  
  // Save taste preferences to Clerk metadata
  static async saveTasteProfile(preferences: Omit<TastePreferences, 'completedAt'>): Promise<boolean> {
    try {
      const tasteProfile: TastePreferences = {
        ...preferences,
        completedAt: new Date().toISOString(),
      };

      // Update user metadata via Clerk API
      const response = await fetch('/api/user/taste-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(tasteProfile),
      });

      if (!response.ok) {
        throw new Error('Failed to save taste profile');
      }

      return true;
    } catch (error) {
      console.error('Error saving taste profile:', error);
      return false;
    }
  }

  // Get taste preferences from Clerk metadata
  static getTasteProfile(user: any): TastePreferences | null {
    try {
      const metadata = user?.publicMetadata || user?.privateMetadata;
      return metadata?.tasteProfile || null;
    } catch (error) {
      console.error('Error getting taste profile:', error);
      return null;
    }
  }

  // Check if user has completed taste profile
  static hasTasteProfile(user: any): boolean {
    const profile = this.getTasteProfile(user);
    return profile !== null && profile.completedAt !== undefined;
  }

  // Get personalized recommendations based on taste profile
  static getRecommendations(preferences: TastePreferences): string[] {
    const recommendations: string[] = [];

    // Spice level recommendations
    switch (preferences.spiceLevel) {
      case 'mild':
        recommendations.push('Try dhokla and khaman for gentle flavors');
        break;
      case 'medium':
        recommendations.push('Dabeli and bhel puri are perfect for you');
        break;
      case 'spicy':
        recommendations.push('Sev puri and spicy fafda will hit the spot');
        break;
      case 'extra-spicy':
        recommendations.push('Look for extra spicy street chaat');
        break;
    }

    // Texture recommendations
    switch (preferences.texturePreference) {
      case 'crunchy':
        recommendations.push('Fafda, sev, and crispy snacks are your friends');
        break;
      case 'soft':
        recommendations.push('Soft dhokla and idada will be perfect');
        break;
      case 'mixed':
        recommendations.push('Try thali for variety of textures');
        break;
    }

    // Category-based recommendations
    if (preferences.favoriteCategories.includes('dhokla')) {
      recommendations.push('Visit places known for fresh, steamed dhokla');
    }
    if (preferences.favoriteCategories.includes('street-chaat')) {
      recommendations.push('Explore evening street food markets');
    }
    if (preferences.favoriteCategories.includes('thali')) {
      recommendations.push('Look for traditional Gujarati thali restaurants');
    }

    return recommendations;
  }

  // Get dietary restriction filters
  static getDietaryFilters(preferences: TastePreferences): string[] {
    return preferences.dietaryRestrictions.filter(restriction => restriction !== 'none');
  }
}
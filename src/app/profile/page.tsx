'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Header } from '@/components/layout/Header';
import { TasteProfileQuiz } from '@/components/profile/TasteProfileQuiz';
import { TasteProfileService, TastePreferences } from '@/lib/taste-profile';
import { Button } from '@/components/ui/Button';

// Check if Clerk is configured
const isClerkConfigured = () => {
  return (
    typeof window !== 'undefined' &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY !== 'your_clerk_publishable_key_here'
  );
};

export default function ProfilePage() {
  const [showTasteQuiz, setShowTasteQuiz] = useState(false);
  const [tasteProfile, setTasteProfile] = useState<TastePreferences | null>(null);

  // If Clerk is not configured, show a message
  if (!isClerkConfigured()) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary to-background">
        <Header />
        <main className="pt-20 px-4 pb-8">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">Authentication Not Configured</h1>
            <p className="text-muted mb-6">Please configure Clerk authentication to use profile features.</p>
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
              <p className="text-sm text-muted">
                Set up your Clerk environment variables to enable authentication.
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const { user, isLoaded }: { user: any, isLoaded: boolean } = { user: null, isLoaded: true };

  useEffect(() => {
    if (user && isLoaded) {
      const profile = TasteProfileService.getTasteProfile(user);
      setTasteProfile(profile);
    }
  }, [user, isLoaded]);

  const handleTasteProfileComplete = async (preferences: Omit<TastePreferences, 'completedAt'>) => {
    const success = await TasteProfileService.saveTasteProfile(preferences);
    if (success) {
      const newProfile: TastePreferences = {
        ...preferences,
        completedAt: new Date().toISOString(),
      };
      setTasteProfile(newProfile);
      setShowTasteQuiz(false);
      
      // Refresh user data to get updated metadata
      // if (user) {
      //   await user.reload();
      // }
    } else {
      alert('Failed to save taste profile. Please try again.');
    }
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary to-background">
        <Header />
        <main className="pt-20 px-4 pb-8">
          <div className="max-w-4xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-white/20 rounded w-1/3"></div>
              <div className="h-32 bg-white/20 rounded"></div>
              <div className="h-24 bg-white/20 rounded"></div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary to-background">
        <Header />
        <main className="pt-20 px-4 pb-8">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">Please Sign In</h1>
            <p className="text-muted mb-6">You need to be signed in to view your profile.</p>
            <Button variant="primary">Sign In</Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary to-background">
      <Header />
      
      <main className="pt-20 px-4 pb-8">
        <div className="max-w-4xl mx-auto">
          {/* Profile Header */}
          <motion.section
            className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center space-x-4">
              {user?.imageUrl && (
                <img
                  src={user.imageUrl}
                  alt={user.fullName || 'User'}
                  className="w-20 h-20 rounded-full border-4 border-accent"
                />
              )}
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  {user?.fullName || 'Food Explorer'}
                </h1>
                <p className="text-muted">{user?.emailAddresses?.[0]?.emailAddress}</p>
                <p className="text-sm text-accent mt-1">
                  Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
                </p>
              </div>
            </div>
          </motion.section>

          {/* Passport Book */}
          <motion.section
            className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center">
              <span className="mr-2">📖</span>
              Food Passport
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="text-center p-4 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-accent">0</div>
                <div className="text-sm text-muted">Snacks Eaten</div>
              </div>
              <div className="text-center p-4 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-accent">0</div>
                <div className="text-sm text-muted">Calories Ignored</div>
              </div>
              <div className="text-center p-4 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-accent">0</div>
                <div className="text-sm text-muted">Cities Conquered</div>
              </div>
            </div>

            <div className="text-center py-8 text-muted">
              <span className="text-4xl mb-4 block">🍽️</span>
              <p>No stamps collected yet!</p>
              <p className="text-sm mt-2">Start exploring to earn your first food stamp.</p>
            </div>
          </motion.section>

          {/* Taste Preferences */}
          <motion.section
            className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center">
              <span className="mr-2">🌶️</span>
              Taste Preferences
            </h2>
            
            {tasteProfile ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-white/5 rounded-lg">
                    <h4 className="font-medium text-foreground mb-2">Spice Level</h4>
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl">
                        {tasteProfile.spiceLevel === 'mild' && '🥛'}
                        {tasteProfile.spiceLevel === 'medium' && '🌶️'}
                        {tasteProfile.spiceLevel === 'spicy' && '🔥'}
                        {tasteProfile.spiceLevel === 'extra-spicy' && '🌋'}
                      </span>
                      <span className="text-accent capitalize">{tasteProfile.spiceLevel}</span>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-white/5 rounded-lg">
                    <h4 className="font-medium text-foreground mb-2">Texture</h4>
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl">
                        {tasteProfile.texturePreference === 'crunchy' && '🥨'}
                        {tasteProfile.texturePreference === 'soft' && '🍞'}
                        {tasteProfile.texturePreference === 'mixed' && '🥗'}
                      </span>
                      <span className="text-accent capitalize">{tasteProfile.texturePreference}</span>
                    </div>
                  </div>
                </div>

                {tasteProfile.dietaryRestrictions.length > 0 && (
                  <div className="p-4 bg-white/5 rounded-lg">
                    <h4 className="font-medium text-foreground mb-2">Dietary Preferences</h4>
                    <div className="flex flex-wrap gap-2">
                      {tasteProfile.dietaryRestrictions.map((restriction) => (
                        <span
                          key={restriction}
                          className="px-3 py-1 bg-accent/20 text-accent rounded-full text-sm"
                        >
                          {restriction}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {tasteProfile.favoriteCategories.length > 0 && (
                  <div className="p-4 bg-white/5 rounded-lg">
                    <h4 className="font-medium text-foreground mb-2">Favorite Categories</h4>
                    <div className="flex flex-wrap gap-2">
                      {tasteProfile.favoriteCategories.map((category) => (
                        <span
                          key={category}
                          className="px-3 py-1 bg-primary/20 text-primary rounded-full text-sm"
                        >
                          {category}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-white/10">
                  <h4 className="font-medium text-foreground mb-2">Personalized Recommendations</h4>
                  <div className="space-y-2">
                    {TasteProfileService.getRecommendations(tasteProfile).map((rec, index) => (
                      <p key={index} className="text-sm text-muted">• {rec}</p>
                    ))}
                  </div>
                </div>

                <div className="flex justify-center pt-4">
                  <Button 
                    variant="glass" 
                    size="sm"
                    onClick={() => setShowTasteQuiz(true)}
                  >
                    Update Preferences
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted">
                <span className="text-4xl mb-4 block">🎯</span>
                <p>Taste profile not set up yet!</p>
                <p className="text-sm mt-2 mb-4">Complete the taste quiz to get personalized recommendations.</p>
                <Button 
                  variant="primary"
                  onClick={() => setShowTasteQuiz(true)}
                >
                  Set Up Taste Profile
                </Button>
              </div>
            )}
          </motion.section>
        </div>
      </main>

      {/* Taste Profile Quiz Modal */}
      {showTasteQuiz && (
        <TasteProfileQuiz
          onComplete={handleTasteProfileComplete}
          onCancel={() => setShowTasteQuiz(false)}
        />
      )}
    </div>
  );
}
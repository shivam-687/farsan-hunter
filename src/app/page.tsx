'use client';

import { motion } from 'framer-motion';
import { Header } from '@/components/layout/Header';
import { 
  Button, 
  BentoCard, 
  BentoGrid, 
  GradientText, 
  MicroInteraction,
  FloatingCard 
} from '@/components/ui';
import { DatabaseStatus } from '@/components/DatabaseStatus';
import { BakaAssistant } from '@/components/ai/BakaAssistant';
import { useAppStore, useLocationStore } from '@/store';

export default function Home() {
  const { currentView } = useAppStore();
  const { currentLocation, locationPermission } = useLocationStore();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary to-background">
      <Header />
      
      <main id="main-content" className="pt-20 px-4 pb-8" role="main">
        <div className="max-w-7xl mx-auto">
          {/* Hero Section */}
          <section 
            className="text-center py-12"
            aria-labelledby="hero-heading"
            role="banner"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <h1 id="hero-heading" className="sr-only">
                The Farsan Hunter - Discover Authentic Gujarati Street Food
              </h1>
              <GradientText 
                size="4xl" 
                gradient="primary" 
                animate={true}
                className="block mb-2"
              >
                Discover Authentic
              </GradientText>
              <GradientText 
                size="4xl" 
                gradient="accent" 
                animate={true}
                className="block mb-6"
              >
                Gujarati Street Food
              </GradientText>
            </motion.div>
            
            <motion.p
              className="text-lg text-muted mb-8 max-w-2xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              Your AI-powered guide to the best farsan experiences. Collect stamps, 
              earn achievements, and explore Gujarat's rich culinary heritage.
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              role="group"
              aria-label="Main actions"
            >
              <MicroInteraction type="bounce" trigger="hover">
                <Button 
                  variant="primary" 
                  size="lg"
                  ariaLabel="Start hunting for food vendors"
                >
                  🚀 Start Hunting
                </Button>
              </MicroInteraction>
              <MicroInteraction type="scale" trigger="hover">
                <Button 
                  variant="glass" 
                  size="lg"
                  ariaLabel="Install the Farsan Hunter app"
                >
                  📱 Install App
                </Button>
              </MicroInteraction>
            </motion.div>
          </section>

          {/* Feature Cards */}
          <section
            className="mt-16"
            aria-labelledby="features-heading"
            role="region"
          >
            <h2 id="features-heading" className="sr-only">
              App Features
            </h2>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <BentoGrid columns="auto" gap="lg" stagger={true}>
                <BentoCard 
                  variant="glass" 
                  size="lg" 
                  delay={0.1}
                  role="article"
                  aria-labelledby="ai-assistant-heading"
                >
                  <MicroInteraction type="float" trigger="auto">
                    <div className="text-4xl mb-4" role="img" aria-label="Robot emoji">🤖</div>
                  </MicroInteraction>
                  <GradientText 
                    size="xl" 
                    gradient="primary" 
                    className="block mb-3"
                    id="ai-assistant-heading"
                  >
                    AI Assistant Baka
                  </GradientText>
                  <p className="text-muted leading-relaxed">
                    Get personalized recommendations in local Gujarati dialect with cultural context.
                  </p>
                </BentoCard>

                <BentoCard 
                  variant="gradient" 
                  size="lg" 
                  delay={0.2}
                  role="article"
                  aria-labelledby="food-verification-heading"
                >
                  <MicroInteraction type="pulse" trigger="auto">
                    <div className="text-4xl mb-4" role="img" aria-label="Camera emoji">📸</div>
                  </MicroInteraction>
                  <GradientText 
                    size="xl" 
                    gradient="accent" 
                    className="block mb-3"
                    id="food-verification-heading"
                  >
                    Food Verification
                  </GradientText>
                  <p className="text-muted leading-relaxed">
                    Take selfies with your food to earn digital stamps and build your passport.
                  </p>
                </BentoCard>

                <BentoCard 
                  variant="glass" 
                  size="lg" 
                  delay={0.3}
                  role="article"
                  aria-labelledby="location-intelligence-heading"
                >
                  <MicroInteraction type="rotate" trigger="hover">
                    <div className="text-4xl mb-4" role="img" aria-label="Map emoji">🗺️</div>
                  </MicroInteraction>
                  <GradientText 
                    size="xl" 
                    gradient="ocean" 
                    className="block mb-3"
                    id="location-intelligence-heading"
                  >
                    Location Intelligence
                  </GradientText>
                  <p className="text-muted leading-relaxed">
                    Discover nearby gems within 2km radius with real-time vendor information.
                  </p>
                </BentoCard>

                <BentoCard 
                  variant="gradient" 
                  size="lg" 
                  delay={0.4}
                  role="article"
                  aria-labelledby="gamification-heading"
                >
                  <MicroInteraction type="bounce" trigger="hover">
                    <div className="text-4xl mb-4" role="img" aria-label="Trophy emoji">🏆</div>
                  </MicroInteraction>
                  <GradientText 
                    size="xl" 
                    gradient="sunset" 
                    className="block mb-3"
                    id="gamification-heading"
                  >
                    Gamification
                  </GradientText>
                  <p className="text-muted leading-relaxed">
                    Compete with friends, earn achievements, and climb the leaderboards.
                  </p>
                </BentoCard>
              </BentoGrid>
            </motion.div>
          </section>

          {/* Status Section */}
          <section
            className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto"
            aria-labelledby="status-heading"
            role="region"
          >
            <h2 id="status-heading" className="sr-only">
              Application Status
            </h2>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.6 }}
            >
              <FloatingCard elevation="medium" glow={true}>
                <div className="p-6" role="status" aria-live="polite">
                  <GradientText size="lg" gradient="primary" className="block mb-4">
                    App Status
                  </GradientText>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-muted">PWA Ready:</span>
                      <MicroInteraction type="pulse" trigger="auto">
                        <span className="text-green-400 font-medium" aria-label="PWA is ready">✅ Yes</span>
                      </MicroInteraction>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted">Location:</span>
                      <span 
                        className={`font-medium ${locationPermission === 'granted' ? 'text-green-400' : 'text-yellow-400'}`}
                        aria-label={`Location permission is ${locationPermission === 'granted' ? 'enabled' : 'pending'}`}
                      >
                        {locationPermission === 'granted' ? '✅ Enabled' : '⏳ Pending'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted">Offline Ready:</span>
                      <MicroInteraction type="pulse" trigger="auto">
                        <span className="text-green-400 font-medium" aria-label="Offline functionality is ready">✅ Yes</span>
                      </MicroInteraction>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted">Current View:</span>
                      <span className="text-accent capitalize font-medium" aria-label={`Current view is ${currentView}`}>
                        {currentView}
                      </span>
                    </div>
                  </div>
                </div>
              </FloatingCard>
            </motion.div>

            <DatabaseStatus />
          </section>
        </div>
      </main>

      {/* Baka AI Assistant */}
      <BakaAssistant />
    </div>
  );
}
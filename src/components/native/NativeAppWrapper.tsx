'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNativeGestures, useNativeAppBehavior, useAppShortcuts } from '@/hooks/useNativeGestures';
import { InstallPrompt } from '@/components/offline/ServiceWorkerProvider';
import { NotificationPrompt } from '@/components/notifications/NotificationPrompt';

interface NativeAppWrapperProps {
  children: React.ReactNode;
}

export function NativeAppWrapper({ children }: NativeAppWrapperProps) {
  const [isStandalone, setIsStandalone] = useState(false);
  const [showSplash, setShowSplash] = useState(false);
  
  // Initialize native behaviors
  useNativeGestures({
    enableSwipeNavigation: true,
    enablePullToRefresh: true,
    enableHapticFeedback: true,
  });
  
  useNativeAppBehavior();
  useAppShortcuts();

  // Check if app is running in standalone mode
  useEffect(() => {
    const checkStandalone = () => {
      const isStandaloneMode = 
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone ||
        document.referrer.includes('android-app://');
      
      setIsStandalone(isStandaloneMode);
      
      // Show splash screen for standalone apps
      if (isStandaloneMode) {
        setShowSplash(true);
        setTimeout(() => setShowSplash(false), 2000);
      }
    };

    checkStandalone();
    
    // Listen for display mode changes
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    mediaQuery.addEventListener('change', checkStandalone);
    
    return () => {
      mediaQuery.removeEventListener('change', checkStandalone);
    };
  }, []);

  // Add native app classes to body
  useEffect(() => {
    if (isStandalone) {
      document.body.classList.add('standalone-app');
      
      // Add safe area padding for notched devices
      document.documentElement.style.setProperty('--safe-area-inset-top', 'env(safe-area-inset-top)');
      document.documentElement.style.setProperty('--safe-area-inset-bottom', 'env(safe-area-inset-bottom)');
      document.documentElement.style.setProperty('--safe-area-inset-left', 'env(safe-area-inset-left)');
      document.documentElement.style.setProperty('--safe-area-inset-right', 'env(safe-area-inset-right)');
    } else {
      document.body.classList.remove('standalone-app');
    }

    return () => {
      document.body.classList.remove('standalone-app');
    };
  }, [isStandalone]);

  return (
    <>
      {/* Splash Screen for Standalone Apps */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            className="fixed inset-0 bg-gradient-to-br from-background via-secondary to-background z-[100] flex items-center justify-center"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="text-center">
              <motion.div
                className="text-8xl mb-6"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                🍛
              </motion.div>
              
              <motion.h1
                className="text-3xl font-bold text-foreground mb-2"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.4 }}
              >
                Farsan Hunter
              </motion.h1>
              
              <motion.p
                className="text-muted"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.6 }}
              >
                Discover Authentic Gujarati Street Food
              </motion.p>
              
              <motion.div
                className="mt-8 w-12 h-1 bg-accent rounded-full mx-auto"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1, delay: 0.8 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main App Content */}
      <div className={`min-h-screen ${isStandalone ? 'standalone-padding' : ''}`}>
        {children}
      </div>

      {/* Native App Features */}
      {!isStandalone && <InstallPrompt />}
      <NotificationPrompt />
      
      {/* Status Bar Overlay for Standalone Apps */}
      {isStandalone && (
        <div className="fixed top-0 left-0 right-0 h-[var(--safe-area-inset-top)] bg-background/80 backdrop-blur-sm z-40" />
      )}
    </>
  );
}

// Pull-to-refresh indicator component
export function PullToRefreshIndicator({ isVisible, progress }: { isVisible: boolean; progress: number }) {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed top-0 left-0 right-0 z-30 flex justify-center pt-4"
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
        >
          <div className="bg-black/80 backdrop-blur-md rounded-full px-4 py-2 flex items-center space-x-2">
            <motion.div
              className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
              animate={{ rotate: progress > 0.8 ? 360 : 0 }}
              transition={{ duration: 0.5, repeat: progress > 0.8 ? Infinity : 0, ease: "linear" }}
            />
            <span className="text-white text-sm">
              {progress > 0.8 ? 'Release to refresh' : 'Pull to refresh'}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Haptic feedback button wrapper
export function HapticButton({ 
  children, 
  onClick, 
  hapticType = 'light',
  className = '',
  ...props 
}: {
  children: React.ReactNode;
  onClick?: () => void;
  hapticType?: 'light' | 'medium' | 'heavy';
  className?: string;
  [key: string]: any;
}) {
  const { triggerHaptic } = useNativeGestures();

  const handleClick = () => {
    triggerHaptic(hapticType);
    onClick?.();
  };

  return (
    <button
      onClick={handleClick}
      className={`transition-transform active:scale-95 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
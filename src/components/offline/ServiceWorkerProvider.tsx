'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useServiceWorker } from '@/hooks/useServiceWorker';

interface ServiceWorkerProviderProps {
  children: React.ReactNode;
}

export function ServiceWorkerProvider({ children }: ServiceWorkerProviderProps) {
  const { 
    isSupported, 
    isRegistered, 
    hasUpdate, 
    register, 
    update,
    cacheUrls 
  } = useServiceWorker();
  
  const [showUpdatePrompt, setShowUpdatePrompt] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Register service worker on mount
  useEffect(() => {
    if (isSupported && !isRegistered) {
      register().then((success) => {
        if (success) {
          console.log('Service Worker registered successfully');
          
          // Cache important URLs for offline access
          cacheUrls([
            '/',
            '/map',
            '/profile',
            '/gamification',
            '/vendors',
          ]);
        }
      });
    }
  }, [isSupported, isRegistered, register, cacheUrls]);

  // Show update prompt when new version is available
  useEffect(() => {
    if (hasUpdate) {
      setShowUpdatePrompt(true);
    }
  }, [hasUpdate]);

  const handleUpdate = async () => {
    setIsUpdating(true);
    try {
      await update();
      setShowUpdatePrompt(false);
    } catch (error) {
      console.error('Failed to update service worker:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const dismissUpdate = () => {
    setShowUpdatePrompt(false);
  };

  return (
    <>
      {children}
      
      {/* Update Prompt */}
      <AnimatePresence>
        {showUpdatePrompt && (
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 max-w-md w-full"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <div className="text-center">
                <div className="text-4xl mb-4">🔄</div>
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  App Update Available
                </h3>
                <p className="text-muted mb-6">
                  A new version of Farsan Hunter is available with improvements and bug fixes.
                </p>
                
                <div className="flex space-x-3">
                  <button
                    onClick={handleUpdate}
                    disabled={isUpdating}
                    className="flex-1 bg-accent text-white py-3 px-4 rounded-xl font-medium hover:bg-accent/80 transition-colors disabled:opacity-50"
                  >
                    {isUpdating ? 'Updating...' : 'Update Now'}
                  </button>
                  
                  <button
                    onClick={dismissUpdate}
                    disabled={isUpdating}
                    className="flex-1 bg-white/10 text-foreground py-3 px-4 rounded-xl font-medium hover:bg-white/20 transition-colors disabled:opacity-50"
                  >
                    Later
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// Installation prompt component
export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Save the event so it can be triggered later
      setDeferredPrompt(e);
      setShowInstallPrompt(true);
    };

    const handleAppInstalled = () => {
      console.log('PWA was installed');
      setShowInstallPrompt(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    setIsInstalling(true);
    
    try {
      // Show the install prompt
      deferredPrompt.prompt();
      
      // Wait for the user to respond to the prompt
      const { outcome } = await deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        console.log('User accepted the install prompt');
      } else {
        console.log('User dismissed the install prompt');
      }
      
      setDeferredPrompt(null);
      setShowInstallPrompt(false);
    } catch (error) {
      console.error('Install prompt failed:', error);
    } finally {
      setIsInstalling(false);
    }
  };

  const dismissInstall = () => {
    setShowInstallPrompt(false);
  };

  if (!showInstallPrompt) return null;

  return (
    <motion.div
      className="fixed bottom-4 left-4 right-4 z-40 max-w-md mx-auto"
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
    >
      <div className="bg-black/80 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg">
        <div className="flex items-center space-x-3 mb-3">
          <div className="text-2xl">📱</div>
          <div>
            <h4 className="text-white font-medium text-sm">Install Farsan Hunter</h4>
            <p className="text-gray-300 text-xs">
              Add to your home screen for quick access
            </p>
          </div>
        </div>
        
        <div className="flex space-x-2">
          <button
            onClick={handleInstall}
            disabled={isInstalling}
            className="flex-1 bg-accent text-white py-2 px-3 rounded-lg text-sm font-medium hover:bg-accent/80 transition-colors disabled:opacity-50"
          >
            {isInstalling ? 'Installing...' : 'Install'}
          </button>
          
          <button
            onClick={dismissInstall}
            disabled={isInstalling}
            className="px-3 py-2 text-gray-300 text-sm hover:text-white transition-colors"
          >
            Not now
          </button>
        </div>
      </div>
    </motion.div>
  );
}
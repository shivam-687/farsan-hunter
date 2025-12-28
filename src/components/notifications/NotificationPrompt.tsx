'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useNotificationPrompt, useNotificationSettings } from '@/hooks/usePushNotifications';

export function NotificationPrompt() {
  const { showPrompt, isLoading, handleAccept, handleDismiss } = useNotificationPrompt();

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div
          className="fixed bottom-4 left-4 right-4 z-50 max-w-md mx-auto"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="bg-black/90 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start space-x-4">
              <div className="text-3xl">🔔</div>
              
              <div className="flex-1">
                <h3 className="text-white font-semibold text-lg mb-2">
                  Stay Updated with Farsan Hunter
                </h3>
                
                <p className="text-gray-300 text-sm mb-4 leading-relaxed">
                  Get notified about new food recommendations, nearby vendors, 
                  achievements, and friend activities. You can change this anytime in settings.
                </p>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-center space-x-2 text-xs text-gray-400">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    <span>New food recommendations</span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs text-gray-400">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span>Nearby vendor alerts</span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs text-gray-400">
                    <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                    <span>Achievement unlocks</span>
                  </div>
                </div>
                
                <div className="flex space-x-3">
                  <button
                    onClick={handleAccept}
                    disabled={isLoading}
                    className="flex-1 bg-accent text-white py-3 px-4 rounded-xl font-medium hover:bg-accent/80 transition-colors disabled:opacity-50 text-sm"
                  >
                    {isLoading ? 'Enabling...' : 'Enable Notifications'}
                  </button>
                  
                  <button
                    onClick={handleDismiss}
                    disabled={isLoading}
                    className="px-4 py-3 text-gray-300 text-sm hover:text-white transition-colors"
                  >
                    Not now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function NotificationSettings() {
  const {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    settings,
    updateSettings,
    toggleNotifications,
  } = useNotificationSettings();

  if (!isSupported) {
    return (
      <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-foreground mb-2">Notifications</h3>
        <p className="text-muted text-sm">
          Push notifications are not supported on this device.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Notifications</h3>
        
        <div className="flex items-center space-x-2">
          <span className={`w-2 h-2 rounded-full ${
            permission === 'granted' ? 'bg-green-500' : 
            permission === 'denied' ? 'bg-red-500' : 'bg-yellow-500'
          }`} />
          <span className="text-sm text-muted capitalize">{permission}</span>
        </div>
      </div>
      
      {permission === 'denied' && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 mb-4">
          <p className="text-red-400 text-sm">
            Notifications are blocked. Please enable them in your browser settings.
          </p>
        </div>
      )}
      
      {permission === 'granted' && (
        <>
          <div className="flex items-center justify-between mb-4">
            <span className="text-foreground">Push Notifications</span>
            <button
              onClick={toggleNotifications}
              disabled={isLoading}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                isSubscribed ? 'bg-accent' : 'bg-gray-600'
              } disabled:opacity-50`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isSubscribed ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          
          {isSubscribed && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Food Recommendations</span>
                <button
                  onClick={() => updateSettings({ recommendations: !settings.recommendations })}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    settings.recommendations ? 'bg-accent' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      settings.recommendations ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Nearby Vendors</span>
                <button
                  onClick={() => updateSettings({ nearby: !settings.nearby })}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    settings.nearby ? 'bg-accent' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      settings.nearby ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Achievements</span>
                <button
                  onClick={() => updateSettings({ achievements: !settings.achievements })}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    settings.achievements ? 'bg-accent' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      settings.achievements ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Friend Activity</span>
                <button
                  onClick={() => updateSettings({ friends: !settings.friends })}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    settings.friends ? 'bg-accent' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      settings.friends ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Daily Challenges</span>
                <button
                  onClick={() => updateSettings({ challenges: !settings.challenges })}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    settings.challenges ? 'bg-accent' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      settings.challenges ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}
        </>
      )}
      
      {permission === 'default' && (
        <button
          onClick={toggleNotifications}
          disabled={isLoading}
          className="w-full bg-accent text-white py-3 px-4 rounded-xl font-medium hover:bg-accent/80 transition-colors disabled:opacity-50"
        >
          {isLoading ? 'Requesting...' : 'Enable Notifications'}
        </button>
      )}
    </div>
  );
}
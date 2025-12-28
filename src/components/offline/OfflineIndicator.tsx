'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useOfflineStatus, useOfflineSync } from '@/hooks/useServiceWorker';

export function OfflineIndicator() {
  const { isOnline, isOffline } = useOfflineStatus();
  const { hasPendingData, isSyncing, syncAll } = useOfflineSync();

  return (
    <AnimatePresence>
      {(isOffline || hasPendingData) && (
        <motion.div
          className="fixed top-20 left-4 right-4 z-40 max-w-md mx-auto"
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="bg-black/80 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${
                  isOffline ? 'bg-red-500' : 'bg-yellow-500'
                } animate-pulse`} />
                
                <div>
                  <p className="text-white font-medium text-sm">
                    {isOffline ? 'You\'re offline' : 'Syncing data...'}
                  </p>
                  <p className="text-gray-300 text-xs">
                    {isOffline 
                      ? 'Some features may be limited'
                      : hasPendingData 
                        ? 'Uploading offline changes'
                        : 'All data synced'
                    }
                  </p>
                </div>
              </div>

              {hasPendingData && isOnline && (
                <button
                  onClick={syncAll}
                  disabled={isSyncing}
                  className="px-3 py-1 bg-accent text-white text-xs rounded-lg hover:bg-accent/80 transition-colors disabled:opacity-50"
                >
                  {isSyncing ? 'Syncing...' : 'Sync Now'}
                </button>
              )}
            </div>

            {hasPendingData && (
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-gray-400 text-xs">
                  Pending: Changes will sync when you're back online
                </p>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function OfflineStatus() {
  const { isOnline } = useOfflineStatus();
  const { hasPendingData, pendingStamps, pendingProfileUpdates } = useOfflineSync();

  return (
    <div className="flex items-center space-x-2 text-sm">
      <div className={`w-2 h-2 rounded-full ${
        isOnline ? 'bg-green-500' : 'bg-red-500'
      }`} />
      <span className="text-muted">
        {isOnline ? 'Online' : 'Offline'}
      </span>
      
      {hasPendingData && (
        <span className="text-yellow-500 text-xs">
          ({pendingStamps.length + pendingProfileUpdates.length} pending)
        </span>
      )}
    </div>
  );
}
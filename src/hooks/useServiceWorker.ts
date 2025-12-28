'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  serviceWorkerManager, 
  ServiceWorkerState, 
  OfflineStamp, 
  OfflineProfileUpdate 
} from '@/lib/service-worker';

export interface UseServiceWorkerReturn {
  // State
  isSupported: boolean;
  isRegistered: boolean;
  isOnline: boolean;
  hasUpdate: boolean;
  isLoading: boolean;
  
  // Offline data
  pendingStamps: OfflineStamp[];
  pendingProfileUpdates: OfflineProfileUpdate[];
  
  // Actions
  register: () => Promise<boolean>;
  update: () => Promise<void>;
  storeOfflineStamp: (stamp: Omit<OfflineStamp, 'id' | 'synced'>) => Promise<string>;
  storeOfflineProfileUpdate: (data: any) => Promise<string>;
  cacheUrls: (urls: string[]) => Promise<void>;
  
  // Utilities
  isOffline: () => boolean;
  canUseOfflineFeatures: () => boolean;
}

export function useServiceWorker(): UseServiceWorkerReturn {
  const [state, setState] = useState<ServiceWorkerState>(() => 
    serviceWorkerManager.getState()
  );
  const [isLoading, setIsLoading] = useState(false);
  const [pendingStamps, setPendingStamps] = useState<OfflineStamp[]>([]);
  const [pendingProfileUpdates, setPendingProfileUpdates] = useState<OfflineProfileUpdate[]>([]);

  // Subscribe to service worker state changes
  useEffect(() => {
    const unsubscribe = serviceWorkerManager.subscribe((newState) => {
      setState(newState);
    });

    // Initial load of pending data
    setPendingStamps(serviceWorkerManager.getPendingStamps());
    setPendingProfileUpdates(serviceWorkerManager.getPendingProfileUpdates());

    return unsubscribe;
  }, []);

  // Register service worker
  const register = useCallback(async (): Promise<boolean> => {
    if (!state.isSupported) {
      return false;
    }

    setIsLoading(true);
    try {
      const success = await serviceWorkerManager.register();
      return success;
    } finally {
      setIsLoading(false);
    }
  }, [state.isSupported]);

  // Update service worker
  const update = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      await serviceWorkerManager.update();
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Store offline stamp
  const storeOfflineStamp = useCallback(async (
    stamp: Omit<OfflineStamp, 'id' | 'synced'>
  ): Promise<string> => {
    const id = await serviceWorkerManager.storeOfflineStamp(stamp);
    setPendingStamps(serviceWorkerManager.getPendingStamps());
    return id;
  }, []);

  // Store offline profile update
  const storeOfflineProfileUpdate = useCallback(async (data: any): Promise<string> => {
    const id = await serviceWorkerManager.storeOfflineProfileUpdate(data);
    setPendingProfileUpdates(serviceWorkerManager.getPendingProfileUpdates());
    return id;
  }, []);

  // Cache URLs for offline access
  const cacheUrls = useCallback(async (urls: string[]): Promise<void> => {
    await serviceWorkerManager.cacheUrls(urls);
  }, []);

  // Check if offline
  const isOffline = useCallback((): boolean => {
    return serviceWorkerManager.isOffline();
  }, []);

  // Check if offline features can be used
  const canUseOfflineFeatures = useCallback((): boolean => {
    return state.isSupported && state.isRegistered;
  }, [state.isSupported, state.isRegistered]);

  return {
    // State
    isSupported: state.isSupported,
    isRegistered: state.isRegistered,
    isOnline: state.isOnline,
    hasUpdate: state.hasUpdate,
    isLoading,
    
    // Offline data
    pendingStamps,
    pendingProfileUpdates,
    
    // Actions
    register,
    update,
    storeOfflineStamp,
    storeOfflineProfileUpdate,
    cacheUrls,
    
    // Utilities
    isOffline,
    canUseOfflineFeatures,
  };
}

// Hook for offline status only
export function useOfflineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return {
    isOnline,
    isOffline: !isOnline,
  };
}

// Hook for managing offline data sync
export function useOfflineSync() {
  const { pendingStamps, pendingProfileUpdates, isOnline } = useServiceWorker();
  const [isSyncing, setIsSyncing] = useState(false);

  const syncAll = useCallback(async () => {
    if (!isOnline || isSyncing) {
      return;
    }

    setIsSyncing(true);
    try {
      await serviceWorkerManager.syncOfflineStamps();
      await serviceWorkerManager.syncOfflineProfileUpdates();
    } finally {
      setIsSyncing(false);
    }
  }, [isOnline, isSyncing]);

  // Auto-sync when coming back online
  useEffect(() => {
    if (isOnline && (pendingStamps.length > 0 || pendingProfileUpdates.length > 0)) {
      syncAll();
    }
  }, [isOnline, pendingStamps.length, pendingProfileUpdates.length, syncAll]);

  return {
    pendingStamps,
    pendingProfileUpdates,
    isSyncing,
    syncAll,
    hasPendingData: pendingStamps.length > 0 || pendingProfileUpdates.length > 0,
  };
}
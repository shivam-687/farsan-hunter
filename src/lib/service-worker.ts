// Service Worker utilities for The Farsan Hunter
// Handles registration, offline detection, and sync management

export interface OfflineStamp {
  id: string;
  placeId: string;
  dishName: string;
  imageUrl: string;
  timestamp: number;
  synced: boolean;
}

export interface OfflineProfileUpdate {
  id: string;
  data: any;
  timestamp: number;
  synced: boolean;
}

export interface ServiceWorkerState {
  isSupported: boolean;
  isRegistered: boolean;
  isOnline: boolean;
  hasUpdate: boolean;
  registration: ServiceWorkerRegistration | null;
}

class ServiceWorkerManager {
  private state: ServiceWorkerState = {
    isSupported: false,
    isRegistered: false,
    isOnline: typeof window !== 'undefined' ? navigator.onLine : true,
    hasUpdate: false,
    registration: null,
  };

  private listeners: Array<(state: ServiceWorkerState) => void> = [];
  private offlineStamps: OfflineStamp[] = [];
  private offlineProfileUpdates: OfflineProfileUpdate[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.state.isSupported = 'serviceWorker' in navigator;
      this.setupEventListeners();
      this.loadOfflineData();
    }
  }

  /**
   * Register the service worker
   */
  async register(): Promise<boolean> {
    if (!this.state.isSupported) {
      console.warn('Service Worker not supported');
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });

      this.state.registration = registration;
      this.state.isRegistered = true;

      console.log('Service Worker registered successfully');

      // Check for updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              this.state.hasUpdate = true;
              this.notifyListeners();
            }
          });
        }
      });

      this.notifyListeners();
      return true;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return false;
    }
  }

  /**
   * Update the service worker
   */
  async update(): Promise<void> {
    if (!this.state.registration) {
      return;
    }

    try {
      await this.state.registration.update();
      
      // Skip waiting and activate new service worker
      if (this.state.registration.waiting) {
        this.state.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }

      this.state.hasUpdate = false;
      this.notifyListeners();
    } catch (error) {
      console.error('Service Worker update failed:', error);
    }
  }

  /**
   * Get current state
   */
  getState(): ServiceWorkerState {
    return { ...this.state };
  }

  /**
   * Subscribe to state changes
   */
  subscribe(listener: (state: ServiceWorkerState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Check if the app is currently offline
   */
  isOffline(): boolean {
    return !this.state.isOnline;
  }

  /**
   * Store stamp for offline sync
   */
  async storeOfflineStamp(stamp: Omit<OfflineStamp, 'id' | 'synced'>): Promise<string> {
    const offlineStamp: OfflineStamp = {
      ...stamp,
      id: `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      synced: false,
    };

    this.offlineStamps.push(offlineStamp);
    await this.saveOfflineData();

    // Try to sync immediately if online
    if (this.state.isOnline) {
      this.syncOfflineStamps();
    }

    return offlineStamp.id;
  }

  /**
   * Store profile update for offline sync
   */
  async storeOfflineProfileUpdate(data: any): Promise<string> {
    const update: OfflineProfileUpdate = {
      id: `profile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      data,
      timestamp: Date.now(),
      synced: false,
    };

    this.offlineProfileUpdates.push(update);
    await this.saveOfflineData();

    // Try to sync immediately if online
    if (this.state.isOnline) {
      this.syncOfflineProfileUpdates();
    }

    return update.id;
  }

  /**
   * Get pending offline stamps
   */
  getPendingStamps(): OfflineStamp[] {
    return this.offlineStamps.filter(stamp => !stamp.synced);
  }

  /**
   * Get pending profile updates
   */
  getPendingProfileUpdates(): OfflineProfileUpdate[] {
    return this.offlineProfileUpdates.filter(update => !update.synced);
  }

  /**
   * Sync offline stamps when back online
   */
  async syncOfflineStamps(): Promise<void> {
    if (!this.state.isOnline) {
      return;
    }

    const pendingStamps = this.getPendingStamps();
    
    for (const stamp of pendingStamps) {
      try {
        const response = await fetch('/api/passport/stamps', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            placeId: stamp.placeId,
            dishName: stamp.dishName,
            imageUrl: stamp.imageUrl,
          }),
        });

        if (response.ok) {
          stamp.synced = true;
          console.log('Offline stamp synced:', stamp.id);
        }
      } catch (error) {
        console.error('Failed to sync stamp:', stamp.id, error);
      }
    }

    await this.saveOfflineData();
  }

  /**
   * Sync offline profile updates when back online
   */
  async syncOfflineProfileUpdates(): Promise<void> {
    if (!this.state.isOnline) {
      return;
    }

    const pendingUpdates = this.getPendingProfileUpdates();
    
    for (const update of pendingUpdates) {
      try {
        const response = await fetch('/api/user/taste-profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(update.data),
        });

        if (response.ok) {
          update.synced = true;
          console.log('Offline profile update synced:', update.id);
        }
      } catch (error) {
        console.error('Failed to sync profile update:', update.id, error);
      }
    }

    await this.saveOfflineData();
  }

  /**
   * Request background sync
   */
  async requestBackgroundSync(tag: string): Promise<void> {
    if (!this.state.registration || !('serviceWorker' in navigator)) {
      console.warn('Background sync not supported');
      return;
    }

    try {
      // Type assertion for background sync which may not be in all TypeScript definitions
      const registration = this.state.registration as any;
      if (registration.sync) {
        await registration.sync.register(tag);
        console.log('Background sync registered:', tag);
      } else {
        console.warn('Background sync not available');
      }
    } catch (error) {
      console.error('Background sync registration failed:', error);
    }
  }

  /**
   * Cache important URLs for offline access
   */
  async cacheUrls(urls: string[]): Promise<void> {
    if (!this.state.registration) {
      return;
    }

    try {
      // Send message to service worker to cache URLs
      navigator.serviceWorker.controller?.postMessage({
        type: 'CACHE_URLS',
        payload: urls,
      });
    } catch (error) {
      console.error('Failed to cache URLs:', error);
    }
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    if (typeof window === 'undefined') return;

    // Online/offline detection
    window.addEventListener('online', () => {
      this.state.isOnline = true;
      this.notifyListeners();
      
      // Sync offline data when back online
      this.syncOfflineStamps();
      this.syncOfflineProfileUpdates();
    });

    window.addEventListener('offline', () => {
      this.state.isOnline = false;
      this.notifyListeners();
    });

    // Service worker controller change (new version activated)
    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });
    }
  }

  /**
   * Notify all listeners of state changes
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.getState()));
  }

  /**
   * Load offline data from localStorage
   */
  private loadOfflineData(): void {
    if (typeof window === 'undefined') return;

    try {
      const stamps = localStorage.getItem('farsan_offline_stamps');
      if (stamps) {
        this.offlineStamps = JSON.parse(stamps);
      }

      const updates = localStorage.getItem('farsan_offline_profile_updates');
      if (updates) {
        this.offlineProfileUpdates = JSON.parse(updates);
      }
    } catch (error) {
      console.error('Failed to load offline data:', error);
    }
  }

  /**
   * Save offline data to localStorage
   */
  private async saveOfflineData(): Promise<void> {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem('farsan_offline_stamps', JSON.stringify(this.offlineStamps));
      localStorage.setItem('farsan_offline_profile_updates', JSON.stringify(this.offlineProfileUpdates));
    } catch (error) {
      console.error('Failed to save offline data:', error);
    }
  }
}

// Create singleton instance
export const serviceWorkerManager = new ServiceWorkerManager();

// Utility functions
export const registerServiceWorker = () => serviceWorkerManager.register();
export const updateServiceWorker = () => serviceWorkerManager.update();
export const isOffline = () => serviceWorkerManager.isOffline();
export const storeOfflineStamp = (stamp: Omit<OfflineStamp, 'id' | 'synced'>) => 
  serviceWorkerManager.storeOfflineStamp(stamp);
export const storeOfflineProfileUpdate = (data: any) => 
  serviceWorkerManager.storeOfflineProfileUpdate(data);
export const getPendingStamps = () => serviceWorkerManager.getPendingStamps();
export const getPendingProfileUpdates = () => serviceWorkerManager.getPendingProfileUpdates();
export const cacheUrls = (urls: string[]) => serviceWorkerManager.cacheUrls(urls);
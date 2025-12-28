// Custom Service Worker for The Farsan Hunter
// This extends the next-pwa generated service worker with custom caching strategies

const CACHE_NAME = 'farsan-hunter-v1';
const STATIC_CACHE = 'farsan-hunter-static-v1';
const DYNAMIC_CACHE = 'farsan-hunter-dynamic-v1';
const API_CACHE = 'farsan-hunter-api-v1';
const IMAGE_CACHE = 'farsan-hunter-images-v1';

// Assets to cache immediately
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/icon-192x192.png',
  '/icon-256x256.png',
  '/icon-384x384.png',
  '/icon-512x512.png',
  '/offline.html'
];

// API endpoints to cache
const API_ENDPOINTS = [
  '/api/passport/stamps',
  '/api/gamification/profile',
  '/api/gamification/leaderboard',
  '/api/user/taste-profile'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('Service Worker: Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('Service Worker: Static assets cached');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('Service Worker: Failed to cache static assets', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && 
                cacheName !== DYNAMIC_CACHE && 
                cacheName !== API_CACHE && 
                cacheName !== IMAGE_CACHE) {
              console.log('Service Worker: Deleting old cache', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('Service Worker: Activated');
        return self.clients.claim();
      })
  );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Handle different types of requests with appropriate caching strategies
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request));
  } else if (url.pathname.match(/\.(jpg|jpeg|png|gif|webp|svg)$/)) {
    event.respondWith(handleImageRequest(request));
  } else if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(handleStaticAssets(request));
  } else {
    event.respondWith(handlePageRequest(request));
  }
});

// Cache-first strategy for static assets
async function handleStaticAssets(request) {
  try {
    const cache = await caches.open(STATIC_CACHE);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.error('Service Worker: Static asset fetch failed', error);
    throw error;
  }
}

// Network-first strategy for API requests with offline fallback
async function handleApiRequest(request) {
  const url = new URL(request.url);
  
  try {
    // Try network first
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // Cache successful API responses
      const cache = await caches.open(API_CACHE);
      cache.put(request, networkResponse.clone());
      return networkResponse;
    }
    
    throw new Error('Network response not ok');
  } catch (error) {
    console.log('Service Worker: Network failed, trying cache for', url.pathname);
    
    // Fallback to cache
    const cache = await caches.open(API_CACHE);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      // Add a header to indicate this is cached data
      const response = cachedResponse.clone();
      response.headers.set('X-Served-From', 'cache');
      return response;
    }
    
    // Return offline response for specific endpoints
    if (API_ENDPOINTS.some(endpoint => url.pathname.startsWith(endpoint))) {
      return new Response(JSON.stringify({
        error: 'Offline',
        message: 'This data is not available offline',
        cached: false
      }), {
        status: 503,
        headers: {
          'Content-Type': 'application/json',
          'X-Served-From': 'offline'
        }
      });
    }
    
    throw error;
  }
}

// Cache-first strategy for images with network fallback
async function handleImageRequest(request) {
  try {
    const cache = await caches.open(IMAGE_CACHE);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.error('Service Worker: Image fetch failed', error);
    // Return a placeholder image or throw error
    throw error;
  }
}

// Stale-while-revalidate strategy for pages
async function handlePageRequest(request) {
  try {
    const cache = await caches.open(DYNAMIC_CACHE);
    const cachedResponse = await cache.match(request);
    
    // Fetch from network in background
    const networkPromise = fetch(request).then((networkResponse) => {
      if (networkResponse.ok) {
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    }).catch(() => null);
    
    // Return cached version immediately if available
    if (cachedResponse) {
      networkPromise; // Update cache in background
      return cachedResponse;
    }
    
    // Wait for network if no cache
    const networkResponse = await networkPromise;
    if (networkResponse) {
      return networkResponse;
    }
    
    // Fallback to offline page
    return caches.match('/offline.html');
  } catch (error) {
    console.error('Service Worker: Page fetch failed', error);
    return caches.match('/offline.html');
  }
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('Service Worker: Background sync triggered', event.tag);
  
  if (event.tag === 'sync-stamps') {
    event.waitUntil(syncStamps());
  } else if (event.tag === 'sync-profile') {
    event.waitUntil(syncProfile());
  }
});

// Sync offline stamp collections
async function syncStamps() {
  try {
    console.log('Service Worker: Syncing offline stamps...');
    
    // Get offline stamps from IndexedDB or localStorage
    const offlineStamps = await getOfflineStamps();
    
    for (const stamp of offlineStamps) {
      try {
        const response = await fetch('/api/passport/stamps', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(stamp)
        });
        
        if (response.ok) {
          await removeOfflineStamp(stamp.id);
          console.log('Service Worker: Stamp synced successfully', stamp.id);
        }
      } catch (error) {
        console.error('Service Worker: Failed to sync stamp', stamp.id, error);
      }
    }
  } catch (error) {
    console.error('Service Worker: Stamp sync failed', error);
  }
}

// Sync offline profile updates
async function syncProfile() {
  try {
    console.log('Service Worker: Syncing offline profile updates...');
    
    const offlineUpdates = await getOfflineProfileUpdates();
    
    for (const update of offlineUpdates) {
      try {
        const response = await fetch('/api/user/taste-profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(update.data)
        });
        
        if (response.ok) {
          await removeOfflineProfileUpdate(update.id);
          console.log('Service Worker: Profile update synced successfully', update.id);
        }
      } catch (error) {
        console.error('Service Worker: Failed to sync profile update', update.id, error);
      }
    }
  } catch (error) {
    console.error('Service Worker: Profile sync failed', error);
  }
}

// Helper functions for offline data management
async function getOfflineStamps() {
  // Implementation would use IndexedDB or localStorage
  // For now, return empty array
  return [];
}

async function removeOfflineStamp(stampId) {
  // Implementation would remove from IndexedDB or localStorage
  console.log('Removing offline stamp:', stampId);
}

async function getOfflineProfileUpdates() {
  // Implementation would use IndexedDB or localStorage
  return [];
}

async function removeOfflineProfileUpdate(updateId) {
  // Implementation would remove from IndexedDB or localStorage
  console.log('Removing offline profile update:', updateId);
}

// Push notification handling
self.addEventListener('push', (event) => {
  console.log('Service Worker: Push notification received');
  
  const options = {
    body: 'New food recommendations available!',
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: 'Explore Now',
        icon: '/icon-192x192.png'
      },
      {
        action: 'close',
        title: 'Close',
        icon: '/icon-192x192.png'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification('Farsan Hunter', options)
  );
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  console.log('Service Worker: Notification clicked', event.action);
  
  event.notification.close();
  
  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Message handling for communication with main thread
self.addEventListener('message', (event) => {
  console.log('Service Worker: Message received', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data && event.data.type === 'CACHE_URLS') {
    event.waitUntil(
      caches.open(DYNAMIC_CACHE).then((cache) => {
        return cache.addAll(event.data.payload);
      })
    );
  }
});
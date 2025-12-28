// Push notification utilities for The Farsan Hunter
// Handles subscription, sending, and managing push notifications

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface NotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  image?: string;
  data?: any;
  actions?: Array<{
    action: string;
    title: string;
    icon?: string;
  }>;
  tag?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  vibrate?: number[];
}

class PushNotificationManager {
  private vapidPublicKey: string | null = null;

  constructor() {
    // In a real app, this would come from environment variables
    if (typeof window !== 'undefined') {
      this.vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null;
    }
  }

  /**
   * Check if push notifications are supported
   */
  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  }

  /**
   * Get current notification permission status
   */
  getPermissionStatus(): NotificationPermission {
    if (typeof window === 'undefined') return 'denied';
    return Notification.permission;
  }

  /**
   * Request notification permission
   */
  async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) {
      throw new Error('Push notifications not supported');
    }

    const permission = await Notification.requestPermission();
    return permission;
  }

  /**
   * Subscribe to push notifications
   */
  async subscribe(): Promise<PushSubscriptionData | null> {
    if (!this.isSupported() || !this.vapidPublicKey) {
      console.warn('Push notifications not supported or VAPID key missing');
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(this.vapidPublicKey) as BufferSource,
      });

      const subscriptionData: PushSubscriptionData = {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')!),
          auth: this.arrayBufferToBase64(subscription.getKey('auth')!),
        },
      };

      // Store subscription on server
      await this.storeSubscription(subscriptionData);

      return subscriptionData;
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
      return null;
    }
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe(): Promise<boolean> {
    if (!this.isSupported()) {
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        const success = await subscription.unsubscribe();
        
        if (success) {
          // Remove subscription from server
          await this.removeSubscription(subscription.endpoint);
        }
        
        return success;
      }
      
      return true;
    } catch (error) {
      console.error('Failed to unsubscribe from push notifications:', error);
      return false;
    }
  }

  /**
   * Get current subscription
   */
  async getSubscription(): Promise<PushSubscriptionData | null> {
    if (!this.isSupported()) {
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        return {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')!),
            auth: this.arrayBufferToBase64(subscription.getKey('auth')!),
          },
        };
      }
      
      return null;
    } catch (error) {
      console.error('Failed to get push subscription:', error);
      return null;
    }
  }

  /**
   * Show a local notification (for testing)
   */
  async showLocalNotification(payload: NotificationPayload): Promise<void> {
    if (!this.isSupported()) {
      throw new Error('Notifications not supported');
    }

    const permission = await this.requestPermission();
    if (permission !== 'granted') {
      throw new Error('Notification permission denied');
    }

    const registration = await navigator.serviceWorker.ready;
    
    await registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || '/icon-192x192.png',
      badge: payload.badge || '/icon-192x192.png',
      ...(payload.image && { image: payload.image }),
      data: payload.data,
      actions: payload.actions,
      tag: payload.tag,
      requireInteraction: payload.requireInteraction,
      silent: payload.silent,
      vibrate: payload.vibrate || [100, 50, 100],
    } as NotificationOptions);
  }

  /**
   * Send notification to server for push delivery
   */
  async sendNotification(
    userId: string, 
    payload: NotificationPayload
  ): Promise<boolean> {
    try {
      const response = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          payload,
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Failed to send notification:', error);
      return false;
    }
  }

  /**
   * Store subscription on server
   */
  private async storeSubscription(subscription: PushSubscriptionData): Promise<void> {
    try {
      await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subscription),
      });
    } catch (error) {
      console.error('Failed to store subscription:', error);
    }
  }

  /**
   * Remove subscription from server
   */
  private async removeSubscription(endpoint: string): Promise<void> {
    try {
      await fetch('/api/notifications/unsubscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ endpoint }),
      });
    } catch (error) {
      console.error('Failed to remove subscription:', error);
    }
  }

  /**
   * Convert VAPID key to Uint8Array
   */
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  /**
   * Convert ArrayBuffer to base64
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }
}

// Create singleton instance
export const pushNotificationManager = new PushNotificationManager();

// Utility functions
export const isPushSupported = () => pushNotificationManager.isSupported();
export const getNotificationPermission = () => pushNotificationManager.getPermissionStatus();
export const requestNotificationPermission = () => pushNotificationManager.requestPermission();
export const subscribeToPush = () => pushNotificationManager.subscribe();
export const unsubscribeFromPush = () => pushNotificationManager.unsubscribe();
export const getCurrentSubscription = () => pushNotificationManager.getSubscription();
export const showLocalNotification = (payload: NotificationPayload) => 
  pushNotificationManager.showLocalNotification(payload);
export const sendPushNotification = (userId: string, payload: NotificationPayload) =>
  pushNotificationManager.sendNotification(userId, payload);

// Predefined notification templates
export const NotificationTemplates = {
  newRecommendation: (vendorName: string): NotificationPayload => ({
    title: 'New Food Recommendation! 🍛',
    body: `Check out ${vendorName} - perfect for your taste preferences!`,
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    data: { type: 'recommendation', vendorName },
    actions: [
      { action: 'view', title: 'View Details' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
    tag: 'recommendation',
    vibrate: [100, 50, 100],
  }),

  nearbyVendor: (vendorName: string, distance: string): NotificationPayload => ({
    title: 'Nearby Food Spot! 📍',
    body: `${vendorName} is just ${distance} away. Perfect for a quick snack!`,
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    data: { type: 'nearby', vendorName, distance },
    actions: [
      { action: 'navigate', title: 'Get Directions' },
      { action: 'dismiss', title: 'Not Now' },
    ],
    tag: 'nearby',
    vibrate: [100, 50, 100],
  }),

  achievementUnlocked: (achievement: string): NotificationPayload => ({
    title: 'Achievement Unlocked! 🏆',
    body: `Congratulations! You've earned: ${achievement}`,
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    data: { type: 'achievement', achievement },
    actions: [
      { action: 'view', title: 'View Profile' },
      { action: 'share', title: 'Share' },
    ],
    tag: 'achievement',
    requireInteraction: true,
    vibrate: [200, 100, 200],
  }),

  friendActivity: (friendName: string, activity: string): NotificationPayload => ({
    title: 'Friend Activity 👥',
    body: `${friendName} ${activity}`,
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    data: { type: 'friend', friendName, activity },
    actions: [
      { action: 'view', title: 'View' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
    tag: 'friend-activity',
    vibrate: [100, 50, 100],
  }),

  dailyChallenge: (challenge: string): NotificationPayload => ({
    title: 'Daily Challenge! 🎯',
    body: `Today's challenge: ${challenge}`,
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    data: { type: 'challenge', challenge },
    actions: [
      { action: 'accept', title: 'Accept Challenge' },
      { action: 'dismiss', title: 'Maybe Later' },
    ],
    tag: 'daily-challenge',
    vibrate: [100, 50, 100],
  }),
};
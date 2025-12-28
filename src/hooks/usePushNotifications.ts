'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  pushNotificationManager,
  PushSubscriptionData,
  NotificationPayload,
  isPushSupported,
  getNotificationPermission,
  requestNotificationPermission,
  subscribeToPush,
  unsubscribeFromPush,
  getCurrentSubscription,
  showLocalNotification,
} from '@/lib/push-notifications';

export interface UsePushNotificationsReturn {
  // State
  isSupported: boolean;
  permission: NotificationPermission;
  isSubscribed: boolean;
  subscription: PushSubscriptionData | null;
  isLoading: boolean;
  
  // Actions
  requestPermission: () => Promise<NotificationPermission>;
  subscribe: () => Promise<boolean>;
  unsubscribe: () => Promise<boolean>;
  showNotification: (payload: NotificationPayload) => Promise<void>;
  
  // Utilities
  canShowNotifications: () => boolean;
  needsPermission: () => boolean;
}

export function usePushNotifications(): UsePushNotificationsReturn {
  const [isSupported] = useState(() => isPushSupported());
  const [permission, setPermission] = useState<NotificationPermission>(() => 
    isSupported ? getNotificationPermission() : 'denied'
  );
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscriptionData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Check current subscription status
  useEffect(() => {
    if (!isSupported) return;

    const checkSubscription = async () => {
      try {
        const currentSub = await getCurrentSubscription();
        setSubscription(currentSub);
        setIsSubscribed(!!currentSub);
      } catch (error) {
        console.error('Failed to check subscription:', error);
      }
    };

    checkSubscription();
  }, [isSupported]);

  // Request notification permission
  const requestPermission = useCallback(async (): Promise<NotificationPermission> => {
    if (!isSupported) {
      return 'denied';
    }

    setIsLoading(true);
    try {
      const newPermission = await requestNotificationPermission();
      setPermission(newPermission);
      return newPermission;
    } finally {
      setIsLoading(false);
    }
  }, [isSupported]);

  // Subscribe to push notifications
  const subscribe = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      return false;
    }

    setIsLoading(true);
    try {
      // Request permission if not granted
      if (permission !== 'granted') {
        const newPermission = await requestPermission();
        if (newPermission !== 'granted') {
          return false;
        }
      }

      const newSubscription = await subscribeToPush();
      if (newSubscription) {
        setSubscription(newSubscription);
        setIsSubscribed(true);
        return true;
      }
      
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [isSupported, permission, requestPermission]);

  // Unsubscribe from push notifications
  const unsubscribe = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      return false;
    }

    setIsLoading(true);
    try {
      const success = await unsubscribeFromPush();
      if (success) {
        setSubscription(null);
        setIsSubscribed(false);
      }
      return success;
    } finally {
      setIsLoading(false);
    }
  }, [isSupported]);

  // Show local notification
  const showNotification = useCallback(async (payload: NotificationPayload): Promise<void> => {
    if (!isSupported) {
      throw new Error('Notifications not supported');
    }

    await showLocalNotification(payload);
  }, [isSupported]);

  // Check if notifications can be shown
  const canShowNotifications = useCallback((): boolean => {
    return isSupported && permission === 'granted';
  }, [isSupported, permission]);

  // Check if permission is needed
  const needsPermission = useCallback((): boolean => {
    return isSupported && permission === 'default';
  }, [isSupported, permission]);

  return {
    // State
    isSupported,
    permission,
    isSubscribed,
    subscription,
    isLoading,
    
    // Actions
    requestPermission,
    subscribe,
    unsubscribe,
    showNotification,
    
    // Utilities
    canShowNotifications,
    needsPermission,
  };
}

// Hook for notification permission prompt
export function useNotificationPrompt() {
  const {
    isSupported,
    needsPermission,
    canShowNotifications,
    requestPermission,
    subscribe,
    isLoading,
  } = usePushNotifications();

  const [showPrompt, setShowPrompt] = useState(false);
  const [hasAsked, setHasAsked] = useState(false);

  // Show prompt after some time if permission is needed
  useEffect(() => {
    if (!isSupported || hasAsked || canShowNotifications()) {
      return;
    }

    const timer = setTimeout(() => {
      if (needsPermission()) {
        setShowPrompt(true);
      }
    }, 10000); // Show after 10 seconds

    return () => clearTimeout(timer);
  }, [isSupported, needsPermission, canShowNotifications, hasAsked]);

  const handleAccept = useCallback(async () => {
    setHasAsked(true);
    setShowPrompt(false);
    
    try {
      const permission = await requestPermission();
      if (permission === 'granted') {
        await subscribe();
      }
    } catch (error) {
      console.error('Failed to enable notifications:', error);
    }
  }, [requestPermission, subscribe]);

  const handleDismiss = useCallback(() => {
    setHasAsked(true);
    setShowPrompt(false);
  }, []);

  return {
    showPrompt,
    isLoading,
    handleAccept,
    handleDismiss,
  };
}

// Hook for managing notification settings
export function useNotificationSettings() {
  const {
    isSupported,
    permission,
    isSubscribed,
    subscribe,
    unsubscribe,
    isLoading,
  } = usePushNotifications();

  const [settings, setSettings] = useState({
    recommendations: true,
    nearby: true,
    achievements: true,
    friends: true,
    challenges: true,
  });

  // Load settings from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('notification_settings');
      if (saved) {
        setSettings(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Failed to load notification settings:', error);
    }
  }, []);

  // Save settings to localStorage
  const updateSettings = useCallback((newSettings: Partial<typeof settings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    
    try {
      localStorage.setItem('notification_settings', JSON.stringify(updated));
    } catch (error) {
      console.error('Failed to save notification settings:', error);
    }
  }, [settings]);

  const toggleNotifications = useCallback(async () => {
    if (isSubscribed) {
      await unsubscribe();
    } else {
      await subscribe();
    }
  }, [isSubscribed, subscribe, unsubscribe]);

  return {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    settings,
    updateSettings,
    toggleNotifications,
  };
}
'use client';

import { useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';

export interface UseNativeGesturesOptions {
  enableSwipeNavigation?: boolean;
  enablePullToRefresh?: boolean;
  enableHapticFeedback?: boolean;
  swipeThreshold?: number;
  pullThreshold?: number;
}

export interface UseNativeGesturesReturn {
  // Gesture handlers
  onTouchStart: (e: TouchEvent) => void;
  onTouchMove: (e: TouchEvent) => void;
  onTouchEnd: (e: TouchEvent) => void;
  
  // Utilities
  triggerHaptic: (type: 'light' | 'medium' | 'heavy') => void;
  isRefreshing: boolean;
}

export function useNativeGestures(options: UseNativeGesturesOptions = {}): UseNativeGesturesReturn {
  const {
    enableSwipeNavigation = true,
    enablePullToRefresh = true,
    enableHapticFeedback = true,
    swipeThreshold = 100,
    pullThreshold = 80,
  } = options;

  const router = useRouter();
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const touchMoveRef = useRef<{ x: number; y: number } | null>(null);
  const isRefreshingRef = useRef(false);
  const pullDistanceRef = useRef(0);

  // Haptic feedback function
  const triggerHaptic = useCallback((type: 'light' | 'medium' | 'heavy') => {
    if (!enableHapticFeedback || typeof window === 'undefined') return;

    try {
      // Use the Vibration API as fallback
      if ('vibrate' in navigator) {
        const patterns = {
          light: [10],
          medium: [20],
          heavy: [30],
        };
        navigator.vibrate(patterns[type]);
      }

      // Use the Haptic Feedback API if available (iOS Safari)
      if ('DeviceMotionEvent' in window && (window as any).DeviceMotionEvent.requestPermission) {
        // This is a simplified approach - real haptic feedback would need more complex implementation
        console.log(`Haptic feedback: ${type}`);
      }
    } catch (error) {
      console.warn('Haptic feedback not available:', error);
    }
  }, [enableHapticFeedback]);

  // Touch start handler
  const onTouchStart = useCallback((e: TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
    touchMoveRef.current = null;
    pullDistanceRef.current = 0;
  }, []);

  // Touch move handler
  const onTouchMove = useCallback((e: TouchEvent) => {
    if (!touchStartRef.current) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;

    touchMoveRef.current = { x: deltaX, y: deltaY };

    // Handle pull-to-refresh
    if (enablePullToRefresh && deltaY > 0 && window.scrollY === 0) {
      pullDistanceRef.current = Math.min(deltaY, pullThreshold * 1.5);
      
      // Prevent default scrolling when pulling
      if (deltaY > 10) {
        e.preventDefault();
      }

      // Trigger haptic feedback at threshold
      if (deltaY >= pullThreshold && !isRefreshingRef.current) {
        triggerHaptic('light');
      }
    }
  }, [enablePullToRefresh, pullThreshold, triggerHaptic]);

  // Touch end handler
  const onTouchEnd = useCallback((e: TouchEvent) => {
    if (!touchStartRef.current || !touchMoveRef.current) {
      touchStartRef.current = null;
      touchMoveRef.current = null;
      return;
    }

    const { x: deltaX, y: deltaY } = touchMoveRef.current;
    const timeDelta = Date.now() - touchStartRef.current.time;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    // Handle swipe navigation
    if (enableSwipeNavigation && timeDelta < 300 && absX > swipeThreshold && absX > absY) {
      triggerHaptic('medium');
      
      if (deltaX > 0) {
        // Swipe right - go back
        if (window.history.length > 1) {
          router.back();
        }
      } else {
        // Swipe left - could implement forward navigation or other actions
        console.log('Swipe left detected');
      }
    }

    // Handle pull-to-refresh
    if (enablePullToRefresh && pullDistanceRef.current >= pullThreshold && !isRefreshingRef.current) {
      isRefreshingRef.current = true;
      triggerHaptic('heavy');
      
      // Trigger refresh
      setTimeout(() => {
        window.location.reload();
      }, 500);
    }

    // Reset refs
    touchStartRef.current = null;
    touchMoveRef.current = null;
    pullDistanceRef.current = 0;
  }, [enableSwipeNavigation, enablePullToRefresh, swipeThreshold, pullThreshold, triggerHaptic, router]);

  // Set up global touch event listeners
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleTouchStart = (e: TouchEvent) => onTouchStart(e);
    const handleTouchMove = (e: TouchEvent) => onTouchMove(e);
    const handleTouchEnd = (e: TouchEvent) => onTouchEnd(e);

    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onTouchStart, onTouchMove, onTouchEnd]);

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    triggerHaptic,
    isRefreshing: isRefreshingRef.current,
  };
}

// Hook for native-like app behavior
export function useNativeAppBehavior() {
  const { triggerHaptic } = useNativeGestures();

  // Prevent zoom on double tap
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let lastTouchEnd = 0;
    
    const preventZoom = (e: TouchEvent) => {
      const now = Date.now();
      if (now - lastTouchEnd <= 300) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    };

    document.addEventListener('touchend', preventZoom, { passive: false });

    return () => {
      document.removeEventListener('touchend', preventZoom);
    };
  }, []);

  // Handle app state changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // App went to background
        console.log('App backgrounded');
      } else {
        // App came to foreground
        console.log('App foregrounded');
        triggerHaptic('light');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [triggerHaptic]);

  // Handle orientation changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOrientationChange = () => {
      triggerHaptic('light');
      
      // Force layout recalculation after orientation change
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 100);
    };

    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, [triggerHaptic]);

  return {
    triggerHaptic,
  };
}

// Hook for managing app shortcuts and deep links
export function useAppShortcuts() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Handle keyboard shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K for search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        // Open search or Baka assistant
        console.log('Search shortcut triggered');
      }

      // Cmd/Ctrl + 1-5 for navigation
      if ((e.metaKey || e.ctrlKey) && e.key >= '1' && e.key <= '5') {
        e.preventDefault();
        const routes = ['/', '/map', '/vendors', '/gamification', '/profile'];
        const index = parseInt(e.key) - 1;
        if (routes[index]) {
          router.push(routes[index]);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [router]);

  // Handle URL parameters for deep linking
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');

    if (action) {
      switch (action) {
        case 'find-food':
          router.push('/map');
          break;
        case 'view-profile':
          router.push('/profile');
          break;
        case 'leaderboard':
          router.push('/gamification');
          break;
        default:
          console.log('Unknown action:', action);
      }
    }
  }, [router]);

  return {
    navigateToShortcut: (shortcut: string) => {
      const shortcuts = {
        'find-food': '/map',
        'view-profile': '/profile',
        'leaderboard': '/gamification',
        'vendors': '/vendors',
        'home': '/',
      };
      
      const route = shortcuts[shortcut as keyof typeof shortcuts];
      if (route) {
        router.push(route);
      }
    },
  };
}
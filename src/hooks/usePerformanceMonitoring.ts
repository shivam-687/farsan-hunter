'use client';

/**
 * Performance monitoring hook
 * Initializes and manages client-side performance monitoring
 */

import { useEffect } from 'react';
import { 
  trackWebVitals, 
  trackMemoryUsage, 
  PerformanceMonitor 
} from '@/lib/performance-monitor';
import { 
  initializeLazyLoading, 
  ImageLazyLoader, 
  ResourcePreloader 
} from '@/lib/lazy-loading';

export function usePerformanceMonitoring() {
  const monitor = PerformanceMonitor.getInstance();

  useEffect(() => {
    // Initialize performance monitoring
    trackWebVitals();
    initializeLazyLoading();

    // Track memory usage periodically
    const memoryInterval = setInterval(trackMemoryUsage, 30000); // Every 30 seconds

    // Track page visibility changes
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        monitor.trackMetric('page_visibility', 1, { state: 'visible' });
      } else {
        monitor.trackMetric('page_visibility', 1, { state: 'hidden' });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Track network status changes
    const handleOnline = () => {
      monitor.trackMetric('network_status', 1, { state: 'online' });
    };

    const handleOffline = () => {
      monitor.trackMetric('network_status', 1, { state: 'offline' });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Track unhandled errors
    const handleError = (event: ErrorEvent) => {
      monitor.trackError(event.error || event.message, {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      monitor.trackError(event.reason, {
        type: 'unhandled_promise_rejection',
      });
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    // Cleanup
    return () => {
      clearInterval(memoryInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      ImageLazyLoader.cleanup();
    };
  }, [monitor]);

  // Performance tracking utilities
  const trackUserAction = (action: string, metadata?: Record<string, any>) => {
    monitor.trackMetric('user_action', performance.now(), { action, ...metadata });
  };

  const trackComponentMount = (componentName: string) => {
    monitor.trackMetric('component_mount', performance.now(), { component: componentName });
  };

  const trackApiCall = async <T>(
    apiCall: () => Promise<T>,
    endpoint: string
  ): Promise<T> => {
    const startTime = performance.now();
    
    try {
      const result = await apiCall();
      const duration = performance.now() - startTime;
      monitor.trackMetric('api_call_client', duration, { endpoint, success: true });
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      monitor.trackMetric('api_call_client', duration, { endpoint, success: false });
      monitor.trackError(error as Error, { endpoint });
      throw error;
    }
  };

  return {
    trackUserAction,
    trackComponentMount,
    trackApiCall,
    getPerformanceSummary: () => monitor.getPerformanceSummary(),
  };
}

// Performance monitoring provider component
export function PerformanceProvider({ children }: { children: React.ReactNode }) {
  usePerformanceMonitoring();
  return children;
}

// Component performance tracking hook
export function useComponentPerformance(componentName: string) {
  const { trackComponentMount } = usePerformanceMonitoring();

  useEffect(() => {
    trackComponentMount(componentName);
  }, [componentName, trackComponentMount]);

  return {
    trackRender: () => {
      const monitor = PerformanceMonitor.getInstance();
      monitor.trackMetric('component_render', performance.now(), { component: componentName });
    },
  };
}

// API performance tracking hook
export function useApiPerformance() {
  const { trackApiCall } = usePerformanceMonitoring();

  const trackFetch = async <T>(
    url: string,
    options?: RequestInit
  ): Promise<T> => {
    return trackApiCall(async () => {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return response.json();
    }, url);
  };

  return { trackFetch };
}
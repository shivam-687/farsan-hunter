/**
 * Performance monitoring and optimization utilities
 * Provides application monitoring, error tracking, and performance metrics
 */

// Performance metrics interface
export interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
  metadata?: Record<string, any>;
}

// Error tracking interface
export interface ErrorEvent {
  message: string;
  stack?: string;
  url: string;
  timestamp: number;
  userId?: string;
  metadata?: Record<string, any>;
}

// Performance monitoring class
export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: PerformanceMetric[] = [];
  private errors: ErrorEvent[] = [];
  private maxMetrics = 1000; // Keep last 1000 metrics
  private maxErrors = 100; // Keep last 100 errors

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  // Track performance metric
  trackMetric(name: string, value: number, metadata?: Record<string, any>): void {
    const metric: PerformanceMetric = {
      name,
      value,
      timestamp: Date.now(),
      metadata,
    };

    this.metrics.push(metric);

    // Keep only recent metrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Performance] ${name}: ${value}ms`, metadata);
    }
  }

  // Track error
  trackError(error: Error | string, metadata?: Record<string, any>): void {
    const errorEvent: ErrorEvent = {
      message: typeof error === 'string' ? error : error.message,
      stack: typeof error === 'object' ? error.stack : undefined,
      url: typeof window !== 'undefined' ? window.location.href : 'server',
      timestamp: Date.now(),
      metadata,
    };

    this.errors.push(errorEvent);

    // Keep only recent errors
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(-this.maxErrors);
    }

    // Log to console
    console.error('[Error Tracking]', errorEvent);
  }

  // Get performance summary
  getPerformanceSummary(): {
    metrics: PerformanceMetric[];
    errors: ErrorEvent[];
    averages: Record<string, number>;
  } {
    const averages: Record<string, number> = {};

    // Calculate averages for each metric type
    const metricGroups = this.metrics.reduce((groups, metric) => {
      if (!groups[metric.name]) {
        groups[metric.name] = [];
      }
      groups[metric.name].push(metric.value);
      return groups;
    }, {} as Record<string, number[]>);

    Object.entries(metricGroups).forEach(([name, values]) => {
      averages[name] = values.reduce((sum, val) => sum + val, 0) / values.length;
    });

    return {
      metrics: this.metrics.slice(-50), // Last 50 metrics
      errors: this.errors.slice(-20), // Last 20 errors
      averages,
    };
  }

  // Clear metrics and errors
  clear(): void {
    this.metrics = [];
    this.errors = [];
  }
}

// Performance timing decorator
export function measurePerformance(name: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const startTime = performance.now();
      const monitor = PerformanceMonitor.getInstance();

      try {
        const result = await originalMethod.apply(this, args);
        const duration = performance.now() - startTime;
        monitor.trackMetric(name, duration, { method: propertyKey });
        return result;
      } catch (error) {
        const duration = performance.now() - startTime;
        monitor.trackMetric(name, duration, { method: propertyKey, error: true });
        monitor.trackError(error as Error, { method: propertyKey });
        throw error;
      }
    };

    return descriptor;
  };
}

// Web Vitals tracking
export function trackWebVitals(): void {
  if (typeof window === 'undefined') return;

  const monitor = PerformanceMonitor.getInstance();

  // Track Core Web Vitals
  if ('web-vital' in window) {
    // This would integrate with web-vitals library if installed
    // For now, we'll track basic performance metrics
  }

  // Track page load time
  window.addEventListener('load', () => {
    const loadTime = performance.now();
    monitor.trackMetric('page_load_time', loadTime);
  });

  // Track navigation timing
  if (performance.getEntriesByType) {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (navigation) {
      monitor.trackMetric('dom_content_loaded', navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart);
      monitor.trackMetric('first_paint', navigation.loadEventEnd - navigation.fetchStart);
    }
  }

  // Track resource loading
  const observer = new PerformanceObserver((list) => {
    list.getEntries().forEach((entry) => {
      if (entry.entryType === 'resource') {
        const resourceEntry = entry as PerformanceResourceTiming;
        monitor.trackMetric('resource_load_time', resourceEntry.duration, {
          resource: resourceEntry.name,
          type: resourceEntry.initiatorType,
        });
      }
    });
  });

  observer.observe({ entryTypes: ['resource'] });
}

// Database query performance tracking
export async function trackDatabaseQuery<T>(
  queryName: string,
  queryFn: () => Promise<T>
): Promise<T> {
  const startTime = performance.now();
  const monitor = PerformanceMonitor.getInstance();

  try {
    const result = await queryFn();
    const duration = performance.now() - startTime;
    monitor.trackMetric('database_query', duration, { query: queryName });
    return result;
  } catch (error) {
    const duration = performance.now() - startTime;
    monitor.trackMetric('database_query', duration, { query: queryName, error: true });
    monitor.trackError(error as Error, { query: queryName });
    throw error;
  }
}

// API request performance tracking
export async function trackApiRequest<T>(
  endpoint: string,
  requestFn: () => Promise<T>
): Promise<T> {
  const startTime = performance.now();
  const monitor = PerformanceMonitor.getInstance();

  try {
    const result = await requestFn();
    const duration = performance.now() - startTime;
    monitor.trackMetric('api_request', duration, { endpoint });
    return result;
  } catch (error) {
    const duration = performance.now() - startTime;
    monitor.trackMetric('api_request', duration, { endpoint, error: true });
    monitor.trackError(error as Error, { endpoint });
    throw error;
  }
}

// Memory usage tracking
export function trackMemoryUsage(): void {
  if (typeof window === 'undefined' || !('memory' in performance)) return;

  const monitor = PerformanceMonitor.getInstance();
  const memory = (performance as any).memory;

  monitor.trackMetric('memory_used', memory.usedJSHeapSize / 1024 / 1024); // MB
  monitor.trackMetric('memory_total', memory.totalJSHeapSize / 1024 / 1024); // MB
  monitor.trackMetric('memory_limit', memory.jsHeapSizeLimit / 1024 / 1024); // MB
}

// Component render performance tracking
export function useRenderPerformance(componentName: string) {
  if (typeof window === 'undefined') return;

  const monitor = PerformanceMonitor.getInstance();
  const startTime = performance.now();

  // Track render time on next tick
  setTimeout(() => {
    const renderTime = performance.now() - startTime;
    monitor.trackMetric('component_render', renderTime, { component: componentName });
  }, 0);
}
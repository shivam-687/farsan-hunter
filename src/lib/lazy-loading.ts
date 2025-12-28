/**
 * Lazy loading utilities and code splitting helpers
 * Implements dynamic imports, component lazy loading, and resource optimization
 */

import { lazy, ComponentType, Suspense, ReactNode, createElement } from 'react';
import { trackApiRequest, PerformanceMonitor } from './performance-monitor';

// Lazy loading wrapper with error boundary
export function createLazyComponent<T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  fallback?: ReactNode
): ComponentType<any> {
  const LazyComponent = lazy(async () => {
    const monitor = PerformanceMonitor.getInstance();
    const startTime = performance.now();

    try {
      const module = await importFn();
      const loadTime = performance.now() - startTime;
      monitor.trackMetric('component_lazy_load', loadTime, { 
        component: module.default.name || 'anonymous' 
      });
      return module;
    } catch (error) {
      const loadTime = performance.now() - startTime;
      monitor.trackMetric('component_lazy_load', loadTime, { 
        error: true,
        component: 'failed_to_load'
      });
      monitor.trackError(error as Error, { operation: 'lazy_component_load' });
      throw error;
    }
  });

  return function LazyWrapper(props: any) {
    return createElement(
      Suspense,
      { fallback: fallback || createElement('div', null, 'Loading...') },
      createElement(LazyComponent, props)
    );
  };
}

// Image lazy loading with intersection observer
export class ImageLazyLoader {
  private static observer: IntersectionObserver | null = null;
  private static loadedImages = new Set<string>();

  static initialize(): void {
    if (typeof window === 'undefined' || this.observer) return;

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const img = entry.target as HTMLImageElement;
            this.loadImage(img);
            this.observer?.unobserve(img);
          }
        });
      },
      {
        rootMargin: '50px', // Start loading 50px before image enters viewport
        threshold: 0.1,
      }
    );
  }

  static observe(img: HTMLImageElement): void {
    if (!this.observer) this.initialize();
    this.observer?.observe(img);
  }

  private static async loadImage(img: HTMLImageElement): Promise<void> {
    const src = img.dataset.src;
    if (!src || this.loadedImages.has(src)) return;

    const monitor = PerformanceMonitor.getInstance();
    const startTime = performance.now();

    try {
      // Create a new image to preload
      const newImg = new Image();
      
      await new Promise((resolve, reject) => {
        newImg.onload = resolve;
        newImg.onerror = reject;
        newImg.src = src;
      });

      // Update the actual image
      img.src = src;
      img.classList.remove('lazy-loading');
      img.classList.add('lazy-loaded');

      this.loadedImages.add(src);

      const loadTime = performance.now() - startTime;
      monitor.trackMetric('image_lazy_load', loadTime, { src });

    } catch (error) {
      const loadTime = performance.now() - startTime;
      monitor.trackMetric('image_lazy_load', loadTime, { src, error: true });
      monitor.trackError(error as Error, { operation: 'image_lazy_load', src });
      
      // Show error placeholder
      img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkVycm9yPC90ZXh0Pjwvc3ZnPg==';
    }
  }

  static cleanup(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.loadedImages.clear();
  }
}

// Resource preloading utilities
export class ResourcePreloader {
  private static preloadedResources = new Set<string>();

  // Preload critical resources
  static preloadCriticalResources(): void {
    const resources = [
      '/api/ai/chat', // Preload AI chat endpoint
      '/api/passport/stamps', // Preload stamps endpoint
    ];

    resources.forEach(url => this.preloadResource(url));
  }

  // Preload a specific resource
  static async preloadResource(url: string, type: 'fetch' | 'link' = 'fetch'): Promise<void> {
    if (this.preloadedResources.has(url)) return;

    const monitor = PerformanceMonitor.getInstance();
    const startTime = performance.now();

    try {
      if (type === 'fetch') {
        // Preload API endpoints
        await fetch(url, { method: 'HEAD' });
      } else {
        // Preload static resources using link prefetch
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = url;
        document.head.appendChild(link);
      }

      this.preloadedResources.add(url);

      const loadTime = performance.now() - startTime;
      monitor.trackMetric('resource_preload', loadTime, { url, type });

    } catch (error) {
      const loadTime = performance.now() - startTime;
      monitor.trackMetric('resource_preload', loadTime, { url, type, error: true });
      monitor.trackError(error as Error, { operation: 'resource_preload', url });
    }
  }

  // Preload images that are likely to be needed
  static preloadImages(urls: string[]): void {
    urls.forEach(url => {
      if (!this.preloadedResources.has(url)) {
        const img = new Image();
        img.src = url;
        this.preloadedResources.add(url);
      }
    });
  }
}

// Code splitting utilities
export class CodeSplitter {
  // Dynamic import with performance tracking
  static async importModule<T>(
    importFn: () => Promise<T>,
    moduleName: string
  ): Promise<T> {
    return trackApiRequest(`dynamic_import_${moduleName}`, importFn);
  }

  // Route-based code splitting
  static createRouteComponent(
    importFn: () => Promise<{ default: ComponentType<any> }>,
    routeName: string
  ): ComponentType<any> {
    return createLazyComponent(
      () => this.importModule(importFn, `route_${routeName}`),
      createElement('div', { 
        className: 'flex items-center justify-center min-h-screen' 
      }, createElement('div', {
        className: 'animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500'
      }))
    );
  }

  // Feature-based code splitting
  static createFeatureComponent(
    importFn: () => Promise<{ default: ComponentType<any> }>,
    featureName: string
  ): ComponentType<any> {
    return createLazyComponent(
      () => this.importModule(importFn, `feature_${featureName}`),
      createElement('div', {
        className: 'animate-pulse bg-gray-200 rounded-lg h-32 w-full'
      })
    );
  }
}

// Bundle analyzer utilities
export class BundleAnalyzer {
  // Analyze loaded chunks and their sizes
  static analyzeLoadedChunks(): {
    chunks: Array<{ name: string; size: number }>;
    totalSize: number;
    recommendations: string[];
  } {
    const chunks: Array<{ name: string; size: number }> = [];
    let totalSize = 0;

    // This would integrate with webpack bundle analyzer in a real implementation
    // For now, we'll provide a basic analysis based on performance entries
    if (typeof window !== 'undefined' && performance.getEntriesByType) {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      
      resources
        .filter(resource => resource.name.includes('/_next/static/chunks/'))
        .forEach(resource => {
          const size = resource.transferSize || 0;
          chunks.push({
            name: resource.name.split('/').pop() || 'unknown',
            size,
          });
          totalSize += size;
        });
    }

    const recommendations: string[] = [];

    if (totalSize > 1024 * 1024) { // > 1MB
      recommendations.push('Consider splitting large chunks into smaller ones');
    }

    if (chunks.length > 20) {
      recommendations.push('Too many chunks - consider bundling related code together');
    }

    const largeChunks = chunks.filter(chunk => chunk.size > 200 * 1024); // > 200KB
    if (largeChunks.length > 0) {
      recommendations.push(`Large chunks detected: ${largeChunks.map(c => c.name).join(', ')}`);
    }

    return {
      chunks: chunks.sort((a, b) => b.size - a.size),
      totalSize,
      recommendations,
    };
  }
}

// Lazy loading hook for React components
export function useLazyLoading() {
  const monitor = PerformanceMonitor.getInstance();

  const loadComponent = async <T extends ComponentType<any>>(
    importFn: () => Promise<{ default: T }>,
    componentName: string
  ): Promise<T> => {
    const startTime = performance.now();

    try {
      const module = await importFn();
      const loadTime = performance.now() - startTime;
      monitor.trackMetric('component_dynamic_load', loadTime, { component: componentName });
      return module.default;
    } catch (error) {
      const loadTime = performance.now() - startTime;
      monitor.trackMetric('component_dynamic_load', loadTime, { 
        component: componentName, 
        error: true 
      });
      monitor.trackError(error as Error, { 
        operation: 'dynamic_component_load', 
        component: componentName 
      });
      throw error;
    }
  };

  return { loadComponent };
}

// Initialize lazy loading systems
export function initializeLazyLoading(): void {
  if (typeof window === 'undefined') return;

  // Initialize image lazy loader
  ImageLazyLoader.initialize();

  // Preload critical resources
  ResourcePreloader.preloadCriticalResources();

  // Set up intersection observer for lazy loading elements
  const lazyElements = document.querySelectorAll('[data-lazy]');
  lazyElements.forEach(element => {
    if (element instanceof HTMLImageElement) {
      ImageLazyLoader.observe(element);
    }
  });
}
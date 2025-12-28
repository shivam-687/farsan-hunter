/**
 * API performance monitoring and optimization middleware
 * Provides request/response tracking, caching, and optimization
 */

import { NextRequest, NextResponse } from 'next/server';
import { PerformanceMonitor, trackApiRequest } from './performance-monitor';

// API performance metrics
interface ApiMetrics {
  endpoint: string;
  method: string;
  statusCode: number;
  responseTime: number;
  requestSize: number;
  responseSize: number;
  timestamp: number;
  userId?: string;
  userAgent?: string;
  ip?: string;
}

// Response cache entry
interface CacheEntry {
  response: any;
  headers: Record<string, string>;
  timestamp: number;
  ttl: number;
}

// API performance monitor
export class ApiPerformanceMonitor {
  private static instance: ApiPerformanceMonitor;
  private cache = new Map<string, CacheEntry>();
  private metrics: ApiMetrics[] = [];
  private maxMetrics = 1000;
  private monitor = PerformanceMonitor.getInstance();

  static getInstance(): ApiPerformanceMonitor {
    if (!ApiPerformanceMonitor.instance) {
      ApiPerformanceMonitor.instance = new ApiPerformanceMonitor();
    }
    return ApiPerformanceMonitor.instance;
  }

  // Track API request performance
  trackRequest(metrics: ApiMetrics): void {
    this.metrics.push(metrics);

    // Keep only recent metrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }

    // Track in performance monitor
    this.monitor.trackMetric('api_response_time', metrics.responseTime, {
      endpoint: metrics.endpoint,
      method: metrics.method,
      statusCode: metrics.statusCode,
    });

    // Track request/response sizes
    this.monitor.trackMetric('api_request_size', metrics.requestSize, {
      endpoint: metrics.endpoint,
    });

    this.monitor.trackMetric('api_response_size', metrics.responseSize, {
      endpoint: metrics.endpoint,
    });

    // Log slow requests
    if (metrics.responseTime > 1000) {
      console.warn(`Slow API request: ${metrics.method} ${metrics.endpoint} - ${metrics.responseTime}ms`);
    }
  }

  // Cache response
  cacheResponse(key: string, response: any, headers: Record<string, string>, ttlMs: number): void {
    this.cache.set(key, {
      response,
      headers,
      timestamp: Date.now(),
      ttl: ttlMs,
    });
  }

  // Get cached response
  getCachedResponse(key: string): { response: any; headers: Record<string, string> } | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    // Check if expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return {
      response: entry.response,
      headers: entry.headers,
    };
  }

  // Get performance summary
  getApiPerformanceSummary(): {
    totalRequests: number;
    averageResponseTime: number;
    slowestEndpoints: Array<{ endpoint: string; avgTime: number; count: number }>;
    errorRate: number;
    cacheHitRate: number;
  } {
    const totalRequests = this.metrics.length;
    const averageResponseTime = totalRequests > 0 
      ? this.metrics.reduce((sum, m) => sum + m.responseTime, 0) / totalRequests 
      : 0;

    // Group by endpoint
    const endpointStats: Record<string, { times: number[]; errors: number }> = {};
    let totalErrors = 0;

    this.metrics.forEach(metric => {
      const key = `${metric.method} ${metric.endpoint}`;
      if (!endpointStats[key]) {
        endpointStats[key] = { times: [], errors: 0 };
      }
      endpointStats[key].times.push(metric.responseTime);
      
      if (metric.statusCode >= 400) {
        endpointStats[key].errors++;
        totalErrors++;
      }
    });

    // Find slowest endpoints
    const slowestEndpoints = Object.entries(endpointStats)
      .map(([endpoint, stats]) => ({
        endpoint,
        avgTime: stats.times.reduce((sum, time) => sum + time, 0) / stats.times.length,
        count: stats.times.length,
      }))
      .sort((a, b) => b.avgTime - a.avgTime)
      .slice(0, 10);

    const errorRate = totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0;
    const cacheHitRate = 0; // Would need hit/miss tracking for accurate rate

    return {
      totalRequests,
      averageResponseTime,
      slowestEndpoints,
      errorRate,
      cacheHitRate,
    };
  }

  // Clear cache
  clearCache(): void {
    this.cache.clear();
  }
}

// Performance monitoring middleware
export function withApiPerformance<T extends any[]>(
  handler: (...args: T) => Promise<NextResponse>,
  options: {
    cacheTtl?: number;
    cacheKey?: (...args: T) => string;
    skipCache?: boolean;
  } = {}
) {
  return async (...args: T): Promise<NextResponse> => {
    const request = args[0] as NextRequest;
    const monitor = ApiPerformanceMonitor.getInstance();
    const startTime = Date.now();

    // Extract request info
    const url = new URL(request.url);
    const endpoint = url.pathname;
    const method = request.method;
    const userAgent = request.headers.get('user-agent') || '';
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';

    // Calculate request size
    const requestSize = request.headers.get('content-length') 
      ? parseInt(request.headers.get('content-length')!, 10) 
      : 0;

    // Check cache if enabled
    if (!options.skipCache && options.cacheKey && method === 'GET') {
      const cacheKey = options.cacheKey(...args);
      const cached = monitor.getCachedResponse(cacheKey);
      
      if (cached) {
        const responseTime = Date.now() - startTime;
        
        monitor.trackRequest({
          endpoint,
          method,
          statusCode: 200,
          responseTime,
          requestSize,
          responseSize: JSON.stringify(cached.response).length,
          timestamp: startTime,
          userAgent,
          ip,
        });

        return NextResponse.json(cached.response, {
          headers: {
            ...cached.headers,
            'X-Cache': 'HIT',
          },
        });
      }
    }

    try {
      // Execute handler
      const response = await handler(...args);
      const responseTime = Date.now() - startTime;

      // Calculate response size
      const responseBody = await response.clone().text();
      const responseSize = responseBody.length;

      // Track metrics
      monitor.trackRequest({
        endpoint,
        method,
        statusCode: response.status,
        responseTime,
        requestSize,
        responseSize,
        timestamp: startTime,
        userAgent,
        ip,
      });

      // Cache successful GET responses
      if (!options.skipCache && options.cacheKey && method === 'GET' && response.status === 200) {
        const cacheKey = options.cacheKey(...args);
        const ttl = options.cacheTtl || 5 * 60 * 1000; // Default 5 minutes
        
        try {
          const responseData = JSON.parse(responseBody);
          const headers = Object.fromEntries(response.headers.entries());
          monitor.cacheResponse(cacheKey, responseData, headers, ttl);
        } catch (error) {
          // Ignore cache errors for non-JSON responses
        }
      }

      // Add performance headers
      const enhancedResponse = new NextResponse(responseBody, {
        status: response.status,
        statusText: response.statusText,
        headers: {
          ...Object.fromEntries(response.headers.entries()),
          'X-Response-Time': `${responseTime}ms`,
          'X-Cache': 'MISS',
        },
      });

      return enhancedResponse;

    } catch (error) {
      const responseTime = Date.now() - startTime;

      // Track error
      monitor.trackRequest({
        endpoint,
        method,
        statusCode: 500,
        responseTime,
        requestSize,
        responseSize: 0,
        timestamp: startTime,
        userAgent,
        ip,
      });

      // Track in performance monitor
      const performanceMonitor = PerformanceMonitor.getInstance();
      performanceMonitor.trackError(error as Error, {
        endpoint,
        method,
        responseTime,
      });

      throw error;
    }
  };
}

// Rate limiting utilities
export class RateLimiter {
  private requests = new Map<string, number[]>();
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests: number = 100, windowMs: number = 60 * 1000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  // Check if request is allowed
  isAllowed(identifier: string): boolean {
    const now = Date.now();
    const requests = this.requests.get(identifier) || [];

    // Remove old requests outside the window
    const validRequests = requests.filter(time => now - time < this.windowMs);

    if (validRequests.length >= this.maxRequests) {
      return false;
    }

    // Add current request
    validRequests.push(now);
    this.requests.set(identifier, validRequests);

    return true;
  }

  // Get remaining requests
  getRemaining(identifier: string): number {
    const now = Date.now();
    const requests = this.requests.get(identifier) || [];
    const validRequests = requests.filter(time => now - time < this.windowMs);
    
    return Math.max(0, this.maxRequests - validRequests.length);
  }

  // Reset rate limit for identifier
  reset(identifier: string): void {
    this.requests.delete(identifier);
  }
}

// Request compression utilities
export function compressResponse(data: any): string {
  // In a real implementation, this would use gzip or brotli compression
  // For now, we'll just stringify and note that compression should be handled by the server
  const jsonString = JSON.stringify(data);
  
  // Log compression opportunity
  if (jsonString.length > 1024) {
    console.log(`Response size: ${jsonString.length} bytes - consider enabling compression`);
  }

  return jsonString;
}

// API optimization recommendations
export function getApiOptimizationRecommendations(): string[] {
  const monitor = ApiPerformanceMonitor.getInstance();
  const summary = monitor.getApiPerformanceSummary();
  const recommendations: string[] = [];

  if (summary.averageResponseTime > 500) {
    recommendations.push('Average response time is high - consider caching and database optimization');
  }

  if (summary.errorRate > 5) {
    recommendations.push('High error rate detected - review error handling and input validation');
  }

  summary.slowestEndpoints.slice(0, 3).forEach(endpoint => {
    if (endpoint.avgTime > 1000) {
      recommendations.push(`Slow endpoint: ${endpoint.endpoint} (${endpoint.avgTime.toFixed(0)}ms avg)`);
    }
  });

  if (summary.cacheHitRate < 20) {
    recommendations.push('Low cache hit rate - consider implementing response caching');
  }

  return recommendations;
}
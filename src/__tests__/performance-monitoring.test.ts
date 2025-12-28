/**
 * Performance monitoring tests
 * Tests the performance monitoring and optimization utilities
 */

import { PerformanceMonitor, trackDatabaseQuery, trackApiRequest } from '@/lib/performance-monitor';
import { OptimizedDatabaseService, QueryOptimizer } from '@/lib/optimized-database';
import { ApiPerformanceMonitor } from '@/lib/api-performance';

// Mock performance.now for consistent testing
const mockPerformanceNow = jest.fn();
Object.defineProperty(global, 'performance', {
  value: {
    now: mockPerformanceNow,
  },
});

describe('Performance Monitoring', () => {
  beforeEach(() => {
    mockPerformanceNow.mockReturnValue(1000);
    // Clear any existing data
    PerformanceMonitor.getInstance().clear();
  });

  describe('PerformanceMonitor', () => {
    it('should track metrics correctly', () => {
      const monitor = PerformanceMonitor.getInstance();
      
      monitor.trackMetric('test_metric', 100, { test: true });
      
      const summary = monitor.getPerformanceSummary();
      expect(summary.metrics).toHaveLength(1);
      expect(summary.metrics[0].name).toBe('test_metric');
      expect(summary.metrics[0].value).toBe(100);
      expect(summary.averages.test_metric).toBe(100);
    });

    it('should track errors correctly', () => {
      const monitor = PerformanceMonitor.getInstance();
      
      monitor.trackError(new Error('Test error'), { context: 'test' });
      
      const summary = monitor.getPerformanceSummary();
      expect(summary.errors).toHaveLength(1);
      expect(summary.errors[0].message).toBe('Test error');
    });

    it('should limit stored metrics and errors', () => {
      const monitor = PerformanceMonitor.getInstance();
      
      // Add more than the limit
      for (let i = 0; i < 1100; i++) {
        monitor.trackMetric(`metric_${i}`, i);
      }
      
      const summary = monitor.getPerformanceSummary();
      expect(summary.metrics.length).toBeLessThanOrEqual(50); // Returns last 50
    });
  });

  describe('Database Query Tracking', () => {
    it('should track successful database queries', async () => {
      mockPerformanceNow.mockReturnValueOnce(1000).mockReturnValueOnce(1100);
      
      const mockQuery = jest.fn().mockResolvedValue(['result1', 'result2']);
      
      const result = await trackDatabaseQuery('test_query', mockQuery);
      
      expect(result).toEqual(['result1', 'result2']);
      expect(mockQuery).toHaveBeenCalled();
      
      const monitor = PerformanceMonitor.getInstance();
      const summary = monitor.getPerformanceSummary();
      
      expect(summary.metrics).toHaveLength(1);
      expect(summary.metrics[0].name).toBe('database_query');
      expect(summary.metrics[0].value).toBe(100);
      expect(summary.metrics[0].metadata?.query).toBe('test_query');
    });

    it('should track failed database queries', async () => {
      mockPerformanceNow.mockReturnValueOnce(1000).mockReturnValueOnce(1150);
      
      const mockQuery = jest.fn().mockRejectedValue(new Error('Database error'));
      
      await expect(trackDatabaseQuery('failed_query', mockQuery)).rejects.toThrow('Database error');
      
      const monitor = PerformanceMonitor.getInstance();
      const summary = monitor.getPerformanceSummary();
      
      expect(summary.metrics).toHaveLength(1);
      expect(summary.metrics[0].metadata?.error).toBe(true);
      expect(summary.errors).toHaveLength(1);
    });
  });

  describe('API Request Tracking', () => {
    it('should track successful API requests', async () => {
      mockPerformanceNow.mockReturnValueOnce(2000).mockReturnValueOnce(2200);
      
      const mockRequest = jest.fn().mockResolvedValue({ data: 'test' });
      
      const result = await trackApiRequest('/api/test', mockRequest);
      
      expect(result).toEqual({ data: 'test' });
      
      const monitor = PerformanceMonitor.getInstance();
      const summary = monitor.getPerformanceSummary();
      
      expect(summary.metrics).toHaveLength(1);
      expect(summary.metrics[0].name).toBe('api_request');
      expect(summary.metrics[0].value).toBe(200);
      expect(summary.metrics[0].metadata?.endpoint).toBe('/api/test');
    });
  });

  describe('Query Optimizer', () => {
    it('should analyze query performance and provide recommendations', () => {
      const monitor = PerformanceMonitor.getInstance();
      
      // Add some slow queries
      monitor.trackMetric('database_query', 150, { query: 'slow_query_1' });
      monitor.trackMetric('database_query', 200, { query: 'slow_query_1' });
      monitor.trackMetric('database_query', 50, { query: 'fast_query' });
      
      const analysis = QueryOptimizer.analyzeQueryPerformance();
      
      expect(analysis.slowQueries).toHaveLength(1);
      expect(analysis.slowQueries[0].query).toBe('slow_query_1');
      expect(analysis.slowQueries[0].avgTime).toBe(175);
      expect(analysis.recommendations.length).toBeGreaterThan(0);
    });
  });

  describe('ApiPerformanceMonitor', () => {
    it('should track API metrics correctly', () => {
      const apiMonitor = ApiPerformanceMonitor.getInstance();
      
      apiMonitor.trackRequest({
        endpoint: '/api/test',
        method: 'GET',
        statusCode: 200,
        responseTime: 100,
        requestSize: 1024,
        responseSize: 2048,
        timestamp: Date.now(),
      });
      
      const summary = apiMonitor.getApiPerformanceSummary();
      
      expect(summary.totalRequests).toBe(1);
      expect(summary.averageResponseTime).toBe(100);
      expect(summary.errorRate).toBe(0);
    });

    it('should calculate error rates correctly', () => {
      const apiMonitor = ApiPerformanceMonitor.getInstance();
      
      // Clear any existing data
      apiMonitor.clearCache();
      
      // Add successful request
      apiMonitor.trackRequest({
        endpoint: '/api/test',
        method: 'GET',
        statusCode: 200,
        responseTime: 100,
        requestSize: 1024,
        responseSize: 2048,
        timestamp: Date.now(),
      });
      
      // Add error request
      apiMonitor.trackRequest({
        endpoint: '/api/test',
        method: 'GET',
        statusCode: 500,
        responseTime: 50,
        requestSize: 1024,
        responseSize: 512,
        timestamp: Date.now(),
      });
      
      const summary = apiMonitor.getApiPerformanceSummary();
      
      expect(summary.totalRequests).toBeGreaterThanOrEqual(2);
      expect(summary.errorRate).toBeGreaterThan(0); // Should have some error rate
    });
  });

  describe('Cache Management', () => {
    it('should provide cache statistics', () => {
      const stats = OptimizedDatabaseService.getCacheStats();
      
      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('hitRate');
      expect(typeof stats.size).toBe('number');
      expect(typeof stats.hitRate).toBe('number');
    });

    it('should clear cache successfully', () => {
      // This test verifies the method exists and can be called
      expect(() => {
        OptimizedDatabaseService.clearCache();
      }).not.toThrow();
    });
  });
});
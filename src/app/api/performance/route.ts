/**
 * Performance monitoring API endpoint
 * Provides performance metrics, optimization recommendations, and system health
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { PerformanceMonitor } from '@/lib/performance-monitor';
import { ApiPerformanceMonitor, getApiOptimizationRecommendations } from '@/lib/api-performance';
import { OptimizedDatabaseService, QueryOptimizer } from '@/lib/optimized-database';
import { BundleAnalyzer } from '@/lib/lazy-loading';

// Get performance metrics and recommendations
export async function GET(request: NextRequest) {
  try {
    // Check authentication (optional - could be admin only)
    const { userId } = await auth();
    
    const url = new URL(request.url);
    const type = url.searchParams.get('type') || 'summary';

    const performanceMonitor = PerformanceMonitor.getInstance();
    const apiMonitor = ApiPerformanceMonitor.getInstance();

    switch (type) {
      case 'summary':
        return NextResponse.json({
          performance: performanceMonitor.getPerformanceSummary(),
          api: apiMonitor.getApiPerformanceSummary(),
          database: QueryOptimizer.analyzeQueryPerformance(),
          cache: OptimizedDatabaseService.getCacheStats(),
          recommendations: getApiOptimizationRecommendations(),
          timestamp: new Date().toISOString(),
        });

      case 'bundle':
        return NextResponse.json({
          bundle: BundleAnalyzer.analyzeLoadedChunks(),
          timestamp: new Date().toISOString(),
        });

      case 'health':
        // System health check
        const health = {
          status: 'healthy',
          services: {
            database: true,
            cache: true,
            api: true,
          },
          metrics: {
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            cpu: process.cpuUsage(),
          },
          timestamp: new Date().toISOString(),
        };

        // Check database connectivity
        try {
          await OptimizedDatabaseService.getAllPlaces();
        } catch (error) {
          health.services.database = false;
          health.status = 'degraded';
        }

        return NextResponse.json(health);

      case 'metrics':
        // Detailed metrics for monitoring systems
        return NextResponse.json({
          performance: performanceMonitor.getPerformanceSummary(),
          api: apiMonitor.getApiPerformanceSummary(),
          system: {
            memory: process.memoryUsage(),
            uptime: process.uptime(),
            version: process.version,
          },
          timestamp: new Date().toISOString(),
        });

      default:
        return NextResponse.json(
          { error: 'Invalid type parameter' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Error in performance monitoring:', error);
    
    return NextResponse.json(
      {
        error: 'Failed to retrieve performance metrics',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// Clear performance data (admin only)
export async function DELETE(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // In a real app, you'd check if user is admin
    // For now, we'll allow any authenticated user

    const url = new URL(request.url);
    const type = url.searchParams.get('type') || 'all';

    const performanceMonitor = PerformanceMonitor.getInstance();
    const apiMonitor = ApiPerformanceMonitor.getInstance();

    switch (type) {
      case 'performance':
        performanceMonitor.clear();
        break;
      
      case 'cache':
        OptimizedDatabaseService.clearCache();
        apiMonitor.clearCache();
        break;
      
      case 'all':
        performanceMonitor.clear();
        apiMonitor.clearCache();
        OptimizedDatabaseService.clearCache();
        break;
      
      default:
        return NextResponse.json(
          { error: 'Invalid type parameter' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      message: `${type} data cleared successfully`,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error clearing performance data:', error);
    
    return NextResponse.json(
      {
        error: 'Failed to clear performance data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// Update performance settings
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { action, ...params } = body;

    switch (action) {
      case 'preload_data':
        // Preload commonly accessed data
        await OptimizedDatabaseService.preloadCommonData();
        return NextResponse.json({
          message: 'Data preloading initiated',
          timestamp: new Date().toISOString(),
        });

      case 'optimize_cache':
        // Clear old cache entries and optimize
        OptimizedDatabaseService.clearCache();
        return NextResponse.json({
          message: 'Cache optimization completed',
          timestamp: new Date().toISOString(),
        });

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Error in performance action:', error);
    
    return NextResponse.json(
      {
        error: 'Failed to execute performance action',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
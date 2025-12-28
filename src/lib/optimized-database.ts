/**
 * Optimized database service with caching, query optimization, and performance monitoring
 */

import { DatabaseService, Place, UserStamp, PlaceEmbedding } from './database';
import { trackDatabaseQuery, PerformanceMonitor } from './performance-monitor';

// Cache interface
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

// Cache manager
class CacheManager {
  private cache = new Map<string, CacheEntry<any>>();
  private maxSize = 1000; // Maximum cache entries

  set<T>(key: string, data: T, ttlMs: number = 5 * 60 * 1000): void {
    // Remove oldest entries if cache is full
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        this.cache.delete(oldestKey);
      }
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttlMs,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    // Check if entry has expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  invalidate(pattern?: string): void {
    if (!pattern) {
      this.cache.clear();
      return;
    }

    // Remove entries matching pattern
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  getStats(): { size: number; hitRate: number } {
    return {
      size: this.cache.size,
      hitRate: 0, // Would need hit/miss tracking for accurate rate
    };
  }
}

// Optimized database service
export class OptimizedDatabaseService extends DatabaseService {
  private static cache = new CacheManager();
  private static monitor = PerformanceMonitor.getInstance();

  // Optimized nearby places with caching and spatial indexing
  static async getNearbyPlaces(
    latitude: number,
    longitude: number,
    radiusKm: number = 2
  ): Promise<Place[]> {
    const cacheKey = `nearby_${latitude.toFixed(4)}_${longitude.toFixed(4)}_${radiusKm}`;
    
    // Check cache first
    const cached = this.cache.get<Place[]>(cacheKey);
    if (cached) {
      this.monitor.trackMetric('database_cache_hit', 1, { query: 'nearby_places' });
      return cached;
    }

    // Execute optimized query with performance tracking
    const places = await trackDatabaseQuery('get_nearby_places', async () => {
      return super.getNearbyPlaces(latitude, longitude, radiusKm);
    });

    // Cache results for 2 minutes (places don't change frequently)
    this.cache.set(cacheKey, places, 2 * 60 * 1000);
    this.monitor.trackMetric('database_cache_miss', 1, { query: 'nearby_places' });

    return places;
  }

  // Optimized place search with vector similarity caching
  static async searchPlacesByEmbedding(
    queryEmbedding: number[],
    limit: number = 10,
    threshold: number = 0.8
  ): Promise<PlaceEmbedding[]> {
    // Create cache key from embedding hash (simplified)
    const embeddingHash = queryEmbedding.slice(0, 10).join(',');
    const cacheKey = `embedding_${embeddingHash}_${limit}_${threshold}`;

    const cached = this.cache.get<PlaceEmbedding[]>(cacheKey);
    if (cached) {
      this.monitor.trackMetric('database_cache_hit', 1, { query: 'search_embeddings' });
      return cached;
    }

    const results = await trackDatabaseQuery('search_places_by_embedding', async () => {
      return super.searchPlacesByEmbedding(queryEmbedding, limit, threshold);
    });

    // Cache embedding search results for 5 minutes
    this.cache.set(cacheKey, results, 5 * 60 * 1000);
    this.monitor.trackMetric('database_cache_miss', 1, { query: 'search_embeddings' });

    return results;
  }

  // Optimized user stamps with caching
  static async getUserStamps(userId: string): Promise<UserStamp[]> {
    const cacheKey = `user_stamps_${userId}`;
    
    const cached = this.cache.get<UserStamp[]>(cacheKey);
    if (cached) {
      this.monitor.trackMetric('database_cache_hit', 1, { query: 'user_stamps' });
      return cached;
    }

    const stamps = await trackDatabaseQuery('get_user_stamps', async () => {
      return super.getUserStamps(userId);
    });

    // Cache user stamps for 1 minute (they change when user gets new stamps)
    this.cache.set(cacheKey, stamps, 60 * 1000);
    this.monitor.trackMetric('database_cache_miss', 1, { query: 'user_stamps' });

    return stamps;
  }

  // Optimized add stamp with cache invalidation
  static async addUserStamp(stamp: Omit<UserStamp, 'id' | 'verified_at'>): Promise<UserStamp> {
    const result = await trackDatabaseQuery('add_user_stamp', async () => {
      return super.addUserStamp(stamp);
    });

    // Invalidate user stamps cache
    this.cache.invalidate(`user_stamps_${stamp.user_id}`);
    
    // Invalidate leaderboard cache
    this.cache.invalidate('leaderboard');

    return result;
  }

  // Optimized place by ID with caching
  static async getPlaceById(placeId: string): Promise<Place | null> {
    const cacheKey = `place_${placeId}`;
    
    const cached = this.cache.get<Place | null>(cacheKey);
    if (cached !== null) {
      this.monitor.trackMetric('database_cache_hit', 1, { query: 'get_place' });
      return cached;
    }

    const place = await trackDatabaseQuery('get_place_by_id', async () => {
      return super.getPlaceById(placeId);
    });

    // Cache place data for 10 minutes (places don't change often)
    this.cache.set(cacheKey, place, 10 * 60 * 1000);
    this.monitor.trackMetric('database_cache_miss', 1, { query: 'get_place' });

    return place;
  }

  // Batch operations for better performance
  static async getPlacesByIds(placeIds: string[]): Promise<Place[]> {
    const cacheKey = `places_batch_${placeIds.sort().join(',')}`;
    
    const cached = this.cache.get<Place[]>(cacheKey);
    if (cached) {
      this.monitor.trackMetric('database_cache_hit', 1, { query: 'get_places_batch' });
      return cached;
    }

    // Check individual cache entries first
    const cachedPlaces: Place[] = [];
    const uncachedIds: string[] = [];

    for (const id of placeIds) {
      const cachedPlace = this.cache.get<Place>(`place_${id}`);
      if (cachedPlace) {
        cachedPlaces.push(cachedPlace);
      } else {
        uncachedIds.push(id);
      }
    }

    // Fetch uncached places in batch
    let uncachedPlaces: Place[] = [];
    if (uncachedIds.length > 0) {
      uncachedPlaces = await trackDatabaseQuery('get_places_batch', async () => {
        const { data, error } = await (await import('./supabase')).supabase()
          .from('places')
          .select('*')
          .in('id', uncachedIds);

        if (error) throw error;

        return (data || []).map(place => ({
          ...place,
          location: place.location ? {
            latitude: (place.location as any).coordinates[1],
            longitude: (place.location as any).coordinates[0]
          } : { latitude: 0, longitude: 0 }
        })) as Place[];
      });

      // Cache individual places
      uncachedPlaces.forEach(place => {
        this.cache.set(`place_${place.id}`, place, 10 * 60 * 1000);
      });
    }

    const allPlaces = [...cachedPlaces, ...uncachedPlaces];
    
    // Cache batch result for 5 minutes
    this.cache.set(cacheKey, allPlaces, 5 * 60 * 1000);

    return allPlaces;
  }

  // Optimized leaderboard with caching
  static async getLeaderboard(limit: number = 50): Promise<any[]> {
    const cacheKey = `leaderboard_${limit}`;
    
    const cached = this.cache.get<any[]>(cacheKey);
    if (cached) {
      this.monitor.trackMetric('database_cache_hit', 1, { query: 'leaderboard' });
      return cached;
    }

    const leaderboard = await trackDatabaseQuery('get_leaderboard', async () => {
      const { data, error } = await (await import('./supabase')).supabase()
        .rpc('get_leaderboard', { limit_count: limit });

      if (error) throw error;
      return data || [];
    });

    // Cache leaderboard for 2 minutes
    this.cache.set(cacheKey, leaderboard, 2 * 60 * 1000);
    this.monitor.trackMetric('database_cache_miss', 1, { query: 'leaderboard' });

    return leaderboard;
  }

  // Cache management methods
  static clearCache(): void {
    this.cache.invalidate();
    this.monitor.trackMetric('cache_cleared', 1);
  }

  static getCacheStats(): { size: number; hitRate: number } {
    return this.cache.getStats();
  }

  // Preload frequently accessed data
  static async preloadCommonData(): Promise<void> {
    try {
      // Preload popular places
      await this.getAllPlaces();
      
      // Preload leaderboard
      await this.getLeaderboard();

      this.monitor.trackMetric('data_preload', 1, { success: true });
    } catch (error) {
      this.monitor.trackError(error as Error, { operation: 'preload_data' });
    }
  }
}

// Query optimization utilities
export class QueryOptimizer {
  // Analyze slow queries and suggest optimizations
  static analyzeQueryPerformance(): {
    slowQueries: Array<{ query: string; avgTime: number; count: number }>;
    recommendations: string[];
  } {
    const monitor = PerformanceMonitor.getInstance();
    const summary = monitor.getPerformanceSummary();
    
    const queryMetrics = summary.metrics.filter(m => m.name === 'database_query');
    const queryStats: Record<string, { times: number[]; count: number }> = {};

    // Group metrics by query name
    queryMetrics.forEach(metric => {
      const queryName = metric.metadata?.query || 'unknown';
      if (!queryStats[queryName]) {
        queryStats[queryName] = { times: [], count: 0 };
      }
      queryStats[queryName].times.push(metric.value);
      queryStats[queryName].count++;
    });

    // Find slow queries (>100ms average)
    const slowQueries = Object.entries(queryStats)
      .map(([query, stats]) => ({
        query,
        avgTime: stats.times.reduce((sum, time) => sum + time, 0) / stats.times.length,
        count: stats.count,
      }))
      .filter(q => q.avgTime > 100)
      .sort((a, b) => b.avgTime - a.avgTime);

    // Generate recommendations
    const recommendations: string[] = [];
    
    if (slowQueries.length > 0) {
      recommendations.push('Consider adding database indexes for slow queries');
      recommendations.push('Implement query result caching for frequently accessed data');
      recommendations.push('Use batch operations to reduce database round trips');
    }

    if (summary.averages.database_query > 50) {
      recommendations.push('Overall database performance is slow - consider connection pooling');
    }

    return { slowQueries, recommendations };
  }
}
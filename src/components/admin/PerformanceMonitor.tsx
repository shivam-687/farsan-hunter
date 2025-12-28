'use client';

/**
 * Performance monitoring dashboard component
 * Displays real-time performance metrics, optimization recommendations, and system health
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface PerformanceData {
  performance: {
    metrics: Array<{ name: string; value: number; timestamp: number; metadata?: any }>;
    errors: Array<{ message: string; timestamp: number; metadata?: any }>;
    averages: Record<string, number>;
  };
  api: {
    totalRequests: number;
    averageResponseTime: number;
    slowestEndpoints: Array<{ endpoint: string; avgTime: number; count: number }>;
    errorRate: number;
    cacheHitRate: number;
  };
  database: {
    slowQueries: Array<{ query: string; avgTime: number; count: number }>;
    recommendations: string[];
  };
  cache: {
    size: number;
    hitRate: number;
  };
  recommendations: string[];
  timestamp: string;
}

interface BundleData {
  bundle: {
    chunks: Array<{ name: string; size: number }>;
    totalSize: number;
    recommendations: string[];
  };
  timestamp: string;
}

export default function PerformanceMonitor() {
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
  const [bundleData, setBundleData] = useState<BundleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'api' | 'database' | 'bundle'>('overview');

  // Fetch performance data
  const fetchPerformanceData = async () => {
    try {
      const response = await fetch('/api/performance?type=summary');
      if (!response.ok) throw new Error('Failed to fetch performance data');
      const data = await response.json();
      setPerformanceData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  };

  // Fetch bundle data
  const fetchBundleData = async () => {
    try {
      const response = await fetch('/api/performance?type=bundle');
      if (!response.ok) throw new Error('Failed to fetch bundle data');
      const data = await response.json();
      setBundleData(data);
    } catch (err) {
      console.error('Failed to fetch bundle data:', err);
    }
  };

  // Clear performance data
  const clearData = async (type: 'performance' | 'cache' | 'all') => {
    try {
      const response = await fetch(`/api/performance?type=${type}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to clear data');
      await fetchPerformanceData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  };

  // Preload data
  const preloadData = async () => {
    try {
      const response = await fetch('/api/performance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'preload_data' }),
      });
      if (!response.ok) throw new Error('Failed to preload data');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchPerformanceData(), fetchBundleData()]);
      setLoading(false);
    };

    loadData();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchPerformanceData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <h3 className="text-red-800 font-semibold">Error Loading Performance Data</h3>
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => {
            setError(null);
            fetchPerformanceData();
          }}
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Performance Monitor</h1>
        <p className="text-gray-600">Real-time application performance metrics and optimization recommendations</p>
      </div>

      {/* Action Buttons */}
      <div className="mb-6 flex gap-4">
        <button
          onClick={() => fetchPerformanceData()}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Refresh Data
        </button>
        <button
          onClick={() => clearData('cache')}
          className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700"
        >
          Clear Cache
        </button>
        <button
          onClick={() => preloadData()}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          Preload Data
        </button>
        <button
          onClick={() => clearData('all')}
          className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Clear All Data
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'api', label: 'API Performance' },
            { id: 'database', label: 'Database' },
            { id: 'bundle', label: 'Bundle Analysis' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && performanceData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow border">
              <h3 className="text-sm font-medium text-gray-500">Avg Response Time</h3>
              <p className="text-2xl font-bold text-gray-900">
                {formatTime(performanceData.api.averageResponseTime)}
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow border">
              <h3 className="text-sm font-medium text-gray-500">Total Requests</h3>
              <p className="text-2xl font-bold text-gray-900">
                {performanceData.api.totalRequests.toLocaleString()}
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow border">
              <h3 className="text-sm font-medium text-gray-500">Error Rate</h3>
              <p className="text-2xl font-bold text-gray-900">
                {performanceData.api.errorRate.toFixed(1)}%
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow border">
              <h3 className="text-sm font-medium text-gray-500">Cache Size</h3>
              <p className="text-2xl font-bold text-gray-900">
                {performanceData.cache.size}
              </p>
            </div>
          </div>

          {/* Recommendations */}
          {performanceData.recommendations.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-yellow-800 mb-4">Optimization Recommendations</h3>
              <ul className="space-y-2">
                {performanceData.recommendations.map((rec, index) => (
                  <li key={index} className="flex items-start">
                    <span className="text-yellow-600 mr-2">•</span>
                    <span className="text-yellow-700">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recent Errors */}
          {performanceData.performance.errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-red-800 mb-4">Recent Errors</h3>
              <div className="space-y-2">
                {performanceData.performance.errors.slice(0, 5).map((error, index) => (
                  <div key={index} className="text-sm">
                    <span className="text-red-600 font-medium">{error.message}</span>
                    <span className="text-red-500 ml-2">
                      {new Date(error.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* API Performance Tab */}
      {activeTab === 'api' && performanceData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="bg-white rounded-lg shadow border p-6">
            <h3 className="text-lg font-semibold mb-4">Slowest Endpoints</h3>
            <div className="space-y-3">
              {performanceData.api.slowestEndpoints.map((endpoint, index) => (
                <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <span className="font-medium">{endpoint.endpoint}</span>
                  <div className="text-right">
                    <div className="text-sm text-gray-600">{formatTime(endpoint.avgTime)}</div>
                    <div className="text-xs text-gray-500">{endpoint.count} requests</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Database Tab */}
      {activeTab === 'database' && performanceData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="bg-white rounded-lg shadow border p-6">
            <h3 className="text-lg font-semibold mb-4">Slow Queries</h3>
            <div className="space-y-3">
              {performanceData.database.slowQueries.map((query, index) => (
                <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <span className="font-medium">{query.query}</span>
                  <div className="text-right">
                    <div className="text-sm text-gray-600">{formatTime(query.avgTime)}</div>
                    <div className="text-xs text-gray-500">{query.count} executions</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {performanceData.database.recommendations.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-blue-800 mb-4">Database Recommendations</h3>
              <ul className="space-y-2">
                {performanceData.database.recommendations.map((rec, index) => (
                  <li key={index} className="flex items-start">
                    <span className="text-blue-600 mr-2">•</span>
                    <span className="text-blue-700">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      )}

      {/* Bundle Analysis Tab */}
      {activeTab === 'bundle' && bundleData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="bg-white rounded-lg shadow border p-6">
            <h3 className="text-lg font-semibold mb-4">
              Bundle Analysis - Total Size: {formatBytes(bundleData.bundle.totalSize)}
            </h3>
            <div className="space-y-3">
              {bundleData.bundle.chunks.slice(0, 10).map((chunk, index) => (
                <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <span className="font-medium">{chunk.name}</span>
                  <span className="text-sm text-gray-600">{formatBytes(chunk.size)}</span>
                </div>
              ))}
            </div>
          </div>

          {bundleData.bundle.recommendations.length > 0 && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-purple-800 mb-4">Bundle Recommendations</h3>
              <ul className="space-y-2">
                {bundleData.bundle.recommendations.map((rec, index) => (
                  <li key={index} className="flex items-start">
                    <span className="text-purple-600 mr-2">•</span>
                    <span className="text-purple-700">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
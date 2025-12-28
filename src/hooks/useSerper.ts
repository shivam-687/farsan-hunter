import { useState, useCallback, useEffect } from 'react';
import { VendorStatus, VendorStatusQuery, SerperResponse } from '@/lib/serper-service';

interface UseSerperOptions {
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
}

interface UseSerperReturn {
  getVendorStatus: (query: VendorStatusQuery) => Promise<VendorStatus>;
  searchVendorInfo: (query: string) => Promise<SerperResponse>;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  clearError: () => void;
}

/**
 * React hook for using Serper API services
 */
export function useSerper(options: UseSerperOptions = {}): UseSerperReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const { autoRefresh = false, refreshInterval = 5 * 60 * 1000 } = options;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const getVendorStatus = useCallback(async (query: VendorStatusQuery): Promise<VendorStatus> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/serper/vendor-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(query),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch vendor status');
      }

      setLastUpdated(new Date());
      return result.data;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      
      // Return fallback status
      return {
        name: query.name,
        isOpen: true,
        hours: {},
        lastUpdated: new Date(),
        source: 'cached',
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const searchVendorInfo = useCallback(async (query: string): Promise<SerperResponse> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/serper/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to search vendor information');
      }

      setLastUpdated(new Date());
      return result.data;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      
      // Return empty response as fallback
      return {
        searchParameters: {
          q: query,
          type: 'search',
          engine: 'google',
        },
        organic: [],
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    getVendorStatus,
    searchVendorInfo,
    isLoading,
    error,
    lastUpdated,
    clearError,
  };
}

/**
 * Hook for managing vendor status with auto-refresh
 */
export function useVendorStatus(
  query: VendorStatusQuery | null,
  options: UseSerperOptions = {}
) {
  const [vendorStatus, setVendorStatus] = useState<VendorStatus | null>(null);
  const serper = useSerper(options);

  const { autoRefresh = false, refreshInterval = 5 * 60 * 1000 } = options;

  const refreshStatus = useCallback(async () => {
    if (!query) return;

    try {
      const status = await serper.getVendorStatus(query);
      setVendorStatus(status);
    } catch (error) {
      console.error('Failed to refresh vendor status:', error);
    }
  }, [query, serper.getVendorStatus]);

  // Initial load
  useEffect(() => {
    if (query) {
      refreshStatus();
    }
  }, [query, refreshStatus]);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh || !query) return;

    const interval = setInterval(refreshStatus, refreshInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshStatus, query]);

  return {
    vendorStatus,
    refreshStatus,
    isLoading: serper.isLoading,
    error: serper.error,
    lastUpdated: serper.lastUpdated,
    clearError: serper.clearError,
  };
}

/**
 * Hook for detecting data conflicts between cached and live data
 */
export function useDataConflictDetection() {
  const [conflicts, setConflicts] = useState<Array<{
    vendorName: string;
    conflictType: string;
    cachedValue: any;
    liveValue: any;
    timestamp: Date;
  }>>([]);

  const detectConflict = useCallback((
    vendorName: string,
    conflictType: string,
    cachedValue: any,
    liveValue: any
  ) => {
    const conflict = {
      vendorName,
      conflictType,
      cachedValue,
      liveValue,
      timestamp: new Date(),
    };

    setConflicts(prev => [...prev, conflict]);
  }, []);

  const clearConflicts = useCallback(() => {
    setConflicts([]);
  }, []);

  const resolveConflict = useCallback((index: number) => {
    setConflicts(prev => prev.filter((_, i) => i !== index));
  }, []);

  return {
    conflicts,
    detectConflict,
    clearConflicts,
    resolveConflict,
  };
}
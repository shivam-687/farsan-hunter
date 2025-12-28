import { useState, useEffect, useCallback } from 'react';
import { PassportStamp, UserStats } from '@/lib/passport-service';

export interface UsePassportReturn {
  stamps: PassportStamp[];
  stats: UserStats | null;
  loading: boolean;
  error: string | null;
  refreshPassport: () => Promise<void>;
}

export function usePassport(): UsePassportReturn {
  const [stamps, setStamps] = useState<PassportStamp[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPassportData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/passport/stamps?includeStats=true');
      
      if (!response.ok) {
        throw new Error('Failed to fetch passport data');
      }

      const data = await response.json();
      setStamps(data.stamps || []);
      setStats(data.stats || null);

    } catch (err) {
      console.error('Error fetching passport data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load passport data');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshPassport = useCallback(async () => {
    await fetchPassportData();
  }, [fetchPassportData]);

  useEffect(() => {
    fetchPassportData();
  }, [fetchPassportData]);

  return {
    stamps,
    stats,
    loading,
    error,
    refreshPassport,
  };
}

export interface LeaderboardEntry {
  userId: string;
  totalStamps: number;
  uniqueVendors: number;
  uniqueDishes: number;
  averageConfidence: number;
}

export interface UseLeaderboardReturn {
  leaderboard: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
  refreshLeaderboard: () => Promise<void>;
}

export function useLeaderboard(limit: number = 10): UseLeaderboardReturn {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/passport/leaderboard?limit=${limit}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch leaderboard');
      }

      const data = await response.json();
      setLeaderboard(data.leaderboard || []);

    } catch (err) {
      console.error('Error fetching leaderboard:', err);
      setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  const refreshLeaderboard = useCallback(async () => {
    await fetchLeaderboard();
  }, [fetchLeaderboard]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  return {
    leaderboard,
    loading,
    error,
    refreshLeaderboard,
  };
}
import { useState, useEffect } from 'react';
import { groupService } from '../services/group.service';

interface Player {
  _id: string;
  username: string;
  avatar?: string;
}

interface LeaderboardEntry {
  position: number;
  player: Player;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

interface UseLeaderboardReturn {
  leaderboard: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Custom hook to fetch and manage group leaderboard data
 * @param tournamentId - Tournament ID
 * @param groupId - Group ID
 * @param autoRefresh - Auto refresh interval in ms (0 = disabled)
 */
export const useLeaderboard = (
  tournamentId: string | undefined,
  groupId: string | undefined,
  autoRefresh: number = 0
): UseLeaderboardReturn => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = async () => {
    if (!tournamentId || !groupId) {
      setLeaderboard([]);
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const data = await groupService.getLeaderboard(groupId);
      setLeaderboard(data);
    } catch (err: any) {
      console.error('Error fetching leaderboard:', err);
      setError(err.response?.data?.message || 'Failed to load leaderboard');
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchLeaderboard();
  }, [tournamentId, groupId]);

  // Auto-refresh logic
  useEffect(() => {
    if (autoRefresh > 0 && tournamentId && groupId) {
      const interval = setInterval(() => {
        fetchLeaderboard();
      }, autoRefresh);

      return () => clearInterval(interval);
    }
  }, [tournamentId, groupId, autoRefresh]);

  return {
    leaderboard,
    loading,
    error,
    refetch: fetchLeaderboard
  };
};

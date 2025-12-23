import { useState, useEffect } from 'react';
import { matchService } from '../services/match.service';

interface Player {
  _id: string;
  username: string;
  avatar?: string;
}

interface Match {
  _id: string;
  tournament: string;
  group?: string;
  round?: string;
  player1: Player;
  player2: Player;
  player1Score: number;
  player2Score: number;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'LOCKED';
  scheduledDate?: Date;
  completedAt?: Date;
  winner?: Player;
  locked?: boolean;
}

interface UseMatchesReturn {
  matches: Match[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  updateScore: (matchId: string, player1Score: number, player2Score: number) => Promise<boolean>;
  updating: boolean;
}

/**
 * Custom hook to fetch and manage match data
 * @param tournamentId - Tournament ID (optional filter)
 * @param groupId - Group ID (optional filter)
 * @param autoRefresh - Auto refresh interval in ms (0 = disabled)
 */
export const useMatches = (
  tournamentId?: string,
  groupId?: string,
  autoRefresh: number = 0
): UseMatchesReturn => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [updating, setUpdating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMatches = async () => {
    try {
      setError(null);
      const params: any = {};
      if (tournamentId) params.tournament = tournamentId;
      if (groupId) params.group = groupId;

      const data = await matchService.getAllMatches(params);
      setMatches(data);
    } catch (err: any) {
      console.error('Error fetching matches:', err);
      setError(err.response?.data?.message || 'Failed to load matches');
      setMatches([]);
    } finally {
      setLoading(false);
    }
  };

  const updateScore = async (
    matchId: string,
    player1Score: number,
    player2Score: number
  ): Promise<boolean> => {
    try {
      setUpdating(true);
      setError(null);

      await matchService.updateMatchResult(matchId, player1Score, player2Score);
      
      // Refetch matches after successful update
      await fetchMatches();
      return true;
    } catch (err: any) {
      console.error('Error updating match score:', err);
      setError(err.response?.data?.message || 'Failed to update match score');
      return false;
    } finally {
      setUpdating(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchMatches();
  }, [tournamentId, groupId]);

  // Auto-refresh logic
  useEffect(() => {
    if (autoRefresh > 0) {
      const interval = setInterval(() => {
        fetchMatches();
      }, autoRefresh);

      return () => clearInterval(interval);
    }
  }, [tournamentId, groupId, autoRefresh]);

  return {
    matches,
    loading,
    error,
    refetch: fetchMatches,
    updateScore,
    updating
  };
};

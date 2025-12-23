import { useState, useEffect } from 'react';
import { tournamentService } from '../services/tournament.service';

interface Player {
  _id: string;
  username: string;
  avatar?: string;
}

interface BracketMatch {
  _id?: string;
  player1?: Player;
  player2?: Player;
  player1Score?: number;
  player2Score?: number;
  winner?: Player;
  status?: string;
}

interface Brackets {
  semifinals: BracketMatch[];
  finals: BracketMatch[];
  thirdPlace?: BracketMatch;
}

interface UseBracketReturn {
  brackets: Brackets | null;
  champion: Player | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Custom hook to fetch and manage tournament bracket data
 * @param tournamentId - Tournament ID
 * @param autoRefresh - Auto refresh interval in ms (0 = disabled)
 */
export const useBracket = (
  tournamentId: string | undefined,
  autoRefresh: number = 0
): UseBracketReturn => {
  const [brackets, setBrackets] = useState<Brackets | null>(null);
  const [champion, setChampion] = useState<Player | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBracket = async () => {
    if (!tournamentId) {
      setBrackets(null);
      setChampion(null);
      setLoading(false);
      return;
    }

    try {
      setError(null);
      
      // Fetch tournament to get brackets
      const tournament = await tournamentService.getTournamentById(tournamentId);
      
      if (tournament.brackets) {
        setBrackets(tournament.brackets);
      } else {
        setBrackets(null);
      }

      // Fetch champion if tournament is completed
      if (tournament.status === 'COMPLETED' || tournament.winner) {
        try {
          const championData = await tournamentService.getChampion(tournamentId);
          setChampion(championData.data?.champion || tournament.winner || null);
        } catch (champErr) {
          console.warn('Could not fetch champion:', champErr);
          setChampion(tournament.winner || null);
        }
      } else {
        setChampion(null);
      }
    } catch (err: any) {
      console.error('Error fetching bracket:', err);
      setError(err.response?.data?.message || 'Failed to load bracket');
      setBrackets(null);
      setChampion(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchBracket();
  }, [tournamentId]);

  // Auto-refresh logic
  useEffect(() => {
    if (autoRefresh > 0 && tournamentId) {
      const interval = setInterval(() => {
        fetchBracket();
      }, autoRefresh);

      return () => clearInterval(interval);
    }
  }, [tournamentId, autoRefresh]);

  return {
    brackets,
    champion,
    loading,
    error,
    refetch: fetchBracket
  };
};

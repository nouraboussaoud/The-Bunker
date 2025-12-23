import { useState, useEffect } from 'react';
import { tournamentService } from '../services/tournament.service';

interface Tournament {
  _id: string;
  name: string;
  game: string;
  description?: string;
  format: 'SINGLE_ELIMINATION' | 'DOUBLE_ELIMINATION' | 'ROUND_ROBIN' | 'GROUP_STAGE' | 'SWISS';
  maxParticipants: number;
  minParticipants: number;
  registeredPlayers: any[];
  participants?: any[];
  groups?: any[];
  matches?: any[];
  status: 'DRAFT' | 'REGISTRATION' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  currentPhase?: 'GROUP_STAGE' | 'KNOCKOUT';
  startDate: Date;
  endDate?: Date;
  prizePool?: string;
  createdBy: any;
  winner?: any;
  brackets?: any;
}

interface UseTournamentReturn {
  tournament: Tournament | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  generateGroups: (playersPerGroup: number) => Promise<boolean>;
  generateFinalPhase: () => Promise<boolean>;
  resetTournament: (force?: boolean) => Promise<boolean>;
  actionLoading: boolean;
}

/**
 * Custom hook to fetch and manage single tournament data
 * @param tournamentId - Tournament ID
 * @param autoRefresh - Auto refresh interval in ms (0 = disabled)
 */
export const useTournament = (
  tournamentId: string | undefined,
  autoRefresh: number = 0
): UseTournamentReturn => {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTournament = async () => {
    if (!tournamentId) {
      setTournament(null);
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const data = await tournamentService.getTournamentById(tournamentId);
      setTournament(data);
    } catch (err: any) {
      console.error('Error fetching tournament:', err);
      setError(err.response?.data?.message || 'Failed to load tournament');
      setTournament(null);
    } finally {
      setLoading(false);
    }
  };

  const generateGroups = async (playersPerGroup: number): Promise<boolean> => {
    if (!tournamentId) return false;

    try {
      setActionLoading(true);
      setError(null);

      await tournamentService.generateGroups(tournamentId, playersPerGroup);
      
      // Refetch tournament after successful generation
      await fetchTournament();
      return true;
    } catch (err: any) {
      console.error('Error generating groups:', err);
      setError(err.response?.data?.message || 'Failed to generate groups');
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  const generateFinalPhase = async (): Promise<boolean> => {
    if (!tournamentId) return false;

    try {
      setActionLoading(true);
      setError(null);

      await tournamentService.generateFinalPhase(tournamentId);
      
      // Refetch tournament after successful generation
      await fetchTournament();
      return true;
    } catch (err: any) {
      console.error('Error generating final phase:', err);
      setError(err.response?.data?.message || 'Failed to generate final phase');
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  const resetTournament = async (force: boolean = false): Promise<boolean> => {
    if (!tournamentId) return false;

    try {
      setActionLoading(true);
      setError(null);

      await tournamentService.resetTournament(tournamentId, force);
      
      // Refetch tournament after successful reset
      await fetchTournament();
      return true;
    } catch (err: any) {
      console.error('Error resetting tournament:', err);
      setError(err.response?.data?.message || 'Failed to reset tournament');
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchTournament();
  }, [tournamentId]);

  // Auto-refresh logic
  useEffect(() => {
    if (autoRefresh > 0 && tournamentId) {
      const interval = setInterval(() => {
        fetchTournament();
      }, autoRefresh);

      return () => clearInterval(interval);
    }
  }, [tournamentId, autoRefresh]);

  return {
    tournament,
    loading,
    error,
    refetch: fetchTournament,
    generateGroups,
    generateFinalPhase,
    resetTournament,
    actionLoading
  };
};

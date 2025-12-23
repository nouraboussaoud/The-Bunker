import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trophy, ArrowLeft, Users } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import FinalBracket from '../../components/FinalBracket/FinalBracket';
import api from '../../services/api';
import toast from 'react-hot-toast';
import './TournamentBracket.css';

interface Player {
  _id: string;
  username: string;
  avatar?: string;
}

interface BracketMatch {
  _id: string;
  matchNumber: number;
  player1: {
    user: Player | null;
    score: number | null;
    isWinner: boolean;
  };
  player2: {
    user: Player | null;
    score: number | null;
    isWinner: boolean;
  };
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'LOCKED';
  phase: 'SEMIFINAL' | 'FINAL';
  completedAt?: string;
}

interface Bracket {
  round: string;
  matches: BracketMatch[];
}

interface Tournament {
  _id: string;
  name: string;
  status: string;
  brackets: Bracket[];
}

function TournamentBracket() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [champions, setChampions] = useState<Player[]>([]);

  useEffect(() => {
    if (id) {
      fetchBracketData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchBracketData = async () => {
    if (!id) {
      toast.error('ID du tournoi manquant');
      return;
    }
    
    try {
      setLoading(true);
      
      // Fetch bracket data
      const response = await api.get(`/brackets/${id}/bracket`);
      const data = response.data.data;
      
      setTournament(data);

      // Extract champions from completed finals
      if (data.brackets) {
        const finalBracket = data.brackets.find((b: Bracket) => b.round === 'FINAL');
        if (finalBracket) {
          const winners: Player[] = [];
          finalBracket.matches.forEach((match: BracketMatch) => {
            if (match.status === 'COMPLETED') {
              const winner = match.player1.isWinner ? match.player1.user : match.player2.user;
              if (winner) {
                winners.push(winner);
              }
            }
          });
          setChampions(winners);
        }
      }

    } catch (error: any) {
      console.error('Error fetching bracket:', error);
      if (error.response?.status === 404) {
        toast.error('Bracket non trouvé - Générez-le d\'abord');
      } else {
        toast.error('Erreur lors du chargement du bracket');
      }
    } finally {
      setLoading(false);
    }
  };

  const generateBracket = async () => {
    if (!id) {
      toast.error('ID du tournoi manquant');
      return;
    }
    
    try {
      setGenerating(true);
      const response = await api.post(`/brackets/${id}/bracket/generate-from-groups`);
      toast.success(response.data.message || 'Bracket généré avec succès!');
      await fetchBracketData();
    } catch (error: any) {
      console.error('Error generating bracket:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de la génération du bracket');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="tournament-bracket-page loading">
          <div className="loading-spinner">
            <Trophy className="spinner-icon" size={48} />
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="tournament-bracket-page">
        {/* Header */}
        <div className="page-header">
          <button onClick={() => navigate(-1)} className="btn-back">
            <ArrowLeft size={20} />
            Retour
          </button>
          <div className="header-info">
            <h1>
              <Trophy size={32} />
              {tournament?.name || 'Tournament Bracket'}
            </h1>
          </div>
          {tournament?.brackets && tournament.brackets.length > 0 && (
            <button 
              onClick={() => navigate(`/admin/tournaments/${id}/bracket/manage`)}
              className="btn-manage-scores"
            >
              Gérer les Scores
            </button>
          )}
        </div>

        {/* Generate Bracket Button */}
        {(!tournament?.brackets || tournament.brackets.length === 0) && (
          <div className="generate-section">
            <div className="info-card">
              <Users size={48} />
              <h3>Générer le Bracket</h3>
              <p>Tous les matchs de groupe sont terminés. Cliquez pour créer les phases finales.</p>
              <button 
                onClick={generateBracket}
                disabled={generating}
                className="btn-generate"
              >
                {generating ? 'Génération...' : 'Générer le Bracket'}
              </button>
            </div>
          </div>
        )}

        {/* Bracket Display */}
        {tournament?.brackets && tournament.brackets.length > 0 && (
          <FinalBracket
            brackets={tournament.brackets}
            champions={champions.length > 0 ? champions : undefined}
            tournamentName={tournament.name}
          />
        )}
      </div>
    </AdminLayout>
  );
}

export default TournamentBracket;

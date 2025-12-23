import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Check, X } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import api from '../../services/api';
import toast from 'react-hot-toast';
import './ManageBracketMatches.css';

interface Player {
  user: {
    _id: string;
    username: string;
    avatar?: string;
  } | null;
  score: number | null;
  isWinner: boolean;
}

interface Match {
  _id: string;
  matchNumber: number;
  phase: 'SEMIFINAL' | 'FINAL';
  player1: Player;
  player2: Player;
  status: 'PENDING' | 'COMPLETED' | 'LOCKED';
  completedAt?: string;
}

interface Bracket {
  round: string;
  matches: Match[];
}

interface Tournament {
  _id: string;
  name: string;
  brackets: Bracket[];
}

function ManageBracketMatches() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [score1, setScore1] = useState('');
  const [score2, setScore2] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (id) {
      fetchBracketData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchBracketData = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const response = await api.get(`/brackets/${id}/bracket`);
      setTournament(response.data.data);
    } catch (error: any) {
      console.error('Error fetching bracket:', error);
      toast.error('Erreur lors du chargement des matchs');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMatch = (match: Match) => {
    if (match.status === 'LOCKED') {
      toast.error('Ce match est verrouillé. Complétez d\'abord les demi-finales.');
      return;
    }
    if (match.status === 'COMPLETED') {
      toast.error('Ce match est déjà terminé');
      return;
    }
    setSelectedMatch(match);
    setScore1(match.player1.score?.toString() || '');
    setScore2(match.player2.score?.toString() || '');
  };

  const handleUpdateScore = async () => {
    if (!selectedMatch || !id) return;

    const s1 = parseInt(score1);
    const s2 = parseInt(score2);

    if (isNaN(s1) || isNaN(s2)) {
      toast.error('Veuillez entrer des scores valides');
      return;
    }

    if (s1 === s2) {
      toast.error('Les égalités ne sont pas autorisées en phase finale');
      return;
    }

    try {
      setUpdating(true);
      await api.put(`/brackets/${id}/bracket/match/${selectedMatch._id}`, {
        score1: s1,
        score2: s2
      });

      toast.success('Score mis à jour avec succès!');
      setSelectedMatch(null);
      setScore1('');
      setScore2('');
      await fetchBracketData();
    } catch (error: any) {
      console.error('Error updating score:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de la mise à jour');
    } finally {
      setUpdating(false);
    }
  };

  const renderPlayer = (player: Player) => {
    if (!player.user) {
      return (
        <div className="match-player tbd">
          <div className="player-avatar-placeholder">?</div>
          <span className="player-name">À déterminer</span>
          <span className="player-score">-</span>
        </div>
      );
    }

    return (
      <div className={`match-player ${player.isWinner ? 'winner' : ''}`}>
        {player.user.avatar ? (
          <img src={player.user.avatar} alt={player.user.username} className="player-avatar" />
        ) : (
          <div className="player-avatar-placeholder">
            {player.user.username[0].toUpperCase()}
          </div>
        )}
        <span className="player-name">{player.user.username}</span>
        <span className="player-score">
          {player.score !== null ? player.score : '-'}
        </span>
      </div>
    );
  };

  const renderMatch = (match: Match) => {
    const isLocked = match.status === 'LOCKED';
    const isCompleted = match.status === 'COMPLETED';
    const isPending = match.status === 'PENDING';

    return (
      <div
        key={match._id}
        className={`bracket-match-card ${isCompleted ? 'completed' : ''} ${isLocked ? 'locked' : ''} ${isPending ? 'pending' : ''}`}
        onClick={() => isPending && handleSelectMatch(match)}
      >
        <div className="match-header">
          <span className="match-title">
            {match.phase === 'SEMIFINAL' ? 'Demi-finale' : 'Finale'} #{match.matchNumber}
          </span>
          <span className={`match-status-badge ${match.status.toLowerCase()}`}>
            {isLocked && 'Verrouillé'}
            {isPending && 'En attente'}
            {isCompleted && 'Terminé'}
          </span>
        </div>
        <div className="match-players">
          {renderPlayer(match.player1)}
          <div className="vs-divider">VS</div>
          {renderPlayer(match.player2)}
        </div>
        {isPending && (
          <button className="btn-edit-match">
            Entrer les scores
          </button>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="manage-bracket-matches loading">
          <div className="loading-spinner">
            <Trophy size={48} />
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!tournament) {
    return (
      <AdminLayout>
        <div className="manage-bracket-matches error">
          <p>Tournoi non trouvé</p>
          <button onClick={() => navigate(`/admin/tournaments/${id}`)} className="btn-back">
            Retour
          </button>
        </div>
      </AdminLayout>
    );
  }

  const semifinals = tournament.brackets.find(b => b.round === 'SEMIFINAL')?.matches || [];
  const finals = tournament.brackets.find(b => b.round === 'FINAL')?.matches || [];

  return (
    <AdminLayout>
      <div className="manage-bracket-matches">
        <div className="page-header">
          <button onClick={() => navigate(`/admin/tournaments/${id}`)} className="btn-back">
            <ArrowLeft size={20} />
            Retour
          </button>
          <div className="header-content">
            <h1 className="page-title">
              <Trophy size={32} />
              Gérer les Phases Finales
            </h1>
            <p className="page-subtitle">{tournament.name}</p>
          </div>
        </div>

        <div className="matches-container">
          {/* Demi-finales */}
          <div className="matches-section">
            <h2 className="section-title">
              Demi-finales
            </h2>
            <div className="matches-grid">
              {semifinals.map(match => renderMatch(match))}
            </div>
          </div>

          {/* Finales */}
          <div className="matches-section">
            <h2 className="section-title">
              Finales
            </h2>
            <div className="matches-grid">
              {finals.map(match => renderMatch(match))}
            </div>
          </div>
        </div>

        {/* Modal pour entrer les scores */}
        {selectedMatch && (
          <div className="modal-overlay" onClick={() => setSelectedMatch(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>
                  {selectedMatch.phase === 'SEMIFINAL' ? 'Demi-finale' : 'Finale'} #{selectedMatch.matchNumber}
                </h3>
                <button onClick={() => setSelectedMatch(null)} className="btn-close">
                  <X size={24} />
                </button>
              </div>

              <div className="modal-body">
                <div className="score-inputs">
                  <div className="score-input-group">
                    <label className="player-label">
                      {selectedMatch.player1.user?.avatar ? (
                        <img src={selectedMatch.player1.user.avatar} alt="" className="player-avatar-small" />
                      ) : (
                        <div className="player-avatar-placeholder-small">
                          {selectedMatch.player1.user?.username[0].toUpperCase()}
                        </div>
                      )}
                      <span>{selectedMatch.player1.user?.username}</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={score1}
                      onChange={(e) => setScore1(e.target.value)}
                      placeholder="Score"
                      className="score-input"
                    />
                  </div>

                  <div className="vs-text">VS</div>

                  <div className="score-input-group">
                    <label className="player-label">
                      {selectedMatch.player2.user?.avatar ? (
                        <img src={selectedMatch.player2.user.avatar} alt="" className="player-avatar-small" />
                      ) : (
                        <div className="player-avatar-placeholder-small">
                          {selectedMatch.player2.user?.username[0].toUpperCase()}
                        </div>
                      )}
                      <span>{selectedMatch.player2.user?.username}</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={score2}
                      onChange={(e) => setScore2(e.target.value)}
                      placeholder="Score"
                      className="score-input"
                    />
                  </div>
                </div>

                <div className="modal-actions">
                  <button
                    onClick={() => setSelectedMatch(null)}
                    className="btn-cancel"
                    disabled={updating}
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleUpdateScore}
                    className="btn-save"
                    disabled={updating || !score1 || !score2}
                  >
                    <Check size={20} />
                    {updating ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default ManageBracketMatches;

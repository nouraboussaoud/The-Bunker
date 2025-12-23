import { useState } from 'react';
import { Calendar, Users, Trophy, Target, Zap } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import { useMatches } from '../../hooks';
import { ConfirmationModal } from '../../components/ConfirmationModal/ConfirmationModal';
import toast from 'react-hot-toast';
import './ManageMatches.css';
import './ManageMatchesNew.css';

export default function ManageMatchesNew() {
  const { matches, loading, error, updateScore, updating } = useMatches(undefined, undefined, 15000);
  const [filter, setFilter] = useState('all');
  const [editingMatch, setEditingMatch] = useState<string | null>(null);
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [pendingMatchId, setPendingMatchId] = useState<string | null>(null);

  const filteredMatches = filter === 'all'
    ? matches
    : matches.filter((match: any) => match.status === filter);

  const handleEditClick = (match: any) => {
    setEditingMatch(match._id);
    setScore1(match.player1Score || 0);
    setScore2(match.player2Score || 0);
  };

  const handleCancelEdit = () => {
    setEditingMatch(null);
    setScore1(0);
    setScore2(0);
  };

  const handleSaveClick = (matchId: string) => {
    setPendingMatchId(matchId);
    setShowUpdateModal(true);
  };

  const handleConfirmUpdate = async () => {
    if (!pendingMatchId) return;

    const success = await updateScore(pendingMatchId, score1, score2);
    if (success) {
      toast.success('Score mis à jour avec succès !');
      setEditingMatch(null);
      setShowUpdateModal(false);
      setPendingMatchId(null);
    } else {
      toast.error('Erreur lors de la mise à jour du score');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: any = {
      SCHEDULED: { label: 'Programmé', class: 'scheduled' },
      IN_PROGRESS: { label: 'En cours', class: 'in-progress' },
      COMPLETED: { label: 'Terminé', class: 'completed' },
      CANCELLED: { label: 'Annulé', class: 'cancelled' }
    };

    const statusInfo = statusMap[status] || { label: status, class: 'default' };
    return <span className={`status-badge ${statusInfo.class}`}>{statusInfo.label}</span>;
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="manage-matches loading">
          <div className="spinner"></div>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="manage-matches">
          <div className="error-state">
            <Trophy size={64} />
            <h2>{error}</h2>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="manage-matches">
        <div className="container">
          <div className="page-header">
            <div>
              <h1 className="gradient-text">Gestion des Matchs</h1>
              <p>Consultez et modifiez tous les matchs de la plateforme</p>
            </div>
          </div>

          {/* Filters */}
          <div className="filters">
            <button
              className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Tous ({matches.length})
            </button>
            <button
              className={`filter-btn ${filter === 'SCHEDULED' ? 'active' : ''}`}
              onClick={() => setFilter('SCHEDULED')}
            >
              Programmés
            </button>
            <button
              className={`filter-btn ${filter === 'IN_PROGRESS' ? 'active' : ''}`}
              onClick={() => setFilter('IN_PROGRESS')}
            >
              En cours
            </button>
            <button
              className={`filter-btn ${filter === 'COMPLETED' ? 'active' : ''}`}
              onClick={() => setFilter('COMPLETED')}
            >
              Terminés
            </button>
          </div>

          {/* Matches Grid */}
          <div className="matches-grid">
            {filteredMatches.length === 0 ? (
              <div className="empty-state">
                <Trophy size={64} />
                <h3>Aucun match trouvé</h3>
                <p>Les matchs apparaîtront ici une fois les tournois créés</p>
              </div>
            ) : (
              filteredMatches.map((match: any) => (
                <div key={match._id} className="match-card">
                  <div className="match-header">
                    {getStatusBadge(match.status)}
                    <div className="match-date">
                      <Calendar size={14} />
                      {new Date(match.scheduledDate || match.createdAt).toLocaleDateString('fr-FR')}
                    </div>
                  </div>

                  <div className="match-body">
                    <div className="match-players">
                      <div className="player-info">
                        <Users size={20} />
                        <span className="player-name">
                          {match.player1?.username || 'Joueur 1'}
                        </span>
                      </div>

                      <div className="match-score">
                        {editingMatch === match._id ? (
                          <>
                            <input
                              type="number"
                              className="score-input"
                              value={score1}
                              onChange={(e) => setScore1(Number(e.target.value))}
                              min="0"
                              disabled={updating}
                            />
                            <span className="vs-separator">-</span>
                            <input
                              type="number"
                              className="score-input"
                              value={score2}
                              onChange={(e) => setScore2(Number(e.target.value))}
                              min="0"
                              disabled={updating}
                            />
                          </>
                        ) : (
                          <>
                            <span className="score">{match.player1Score ?? '-'}</span>
                            <span className="vs-separator">-</span>
                            <span className="score">{match.player2Score ?? '-'}</span>
                          </>
                        )}
                      </div>

                      <div className="player-info">
                        <Users size={20} />
                        <span className="player-name">
                          {match.player2?.username || 'Joueur 2'}
                        </span>
                      </div>
                    </div>

                    {match.winner && (
                      <div className="match-winner">
                        <Trophy size={16} />
                        Vainqueur: {match.winner.username}
                      </div>
                    )}
                  </div>

                  <div className="match-actions">
                    {editingMatch === match._id ? (
                      <>
                        <button
                          className="btn-save"
                          onClick={() => handleSaveClick(match._id)}
                          disabled={updating}
                        >
                          <Zap size={16} />
                          {updating ? 'Enregistrement...' : 'Enregistrer'}
                        </button>
                        <button
                          className="btn-cancel-edit"
                          onClick={handleCancelEdit}
                          disabled={updating}
                        >
                          Annuler
                        </button>
                      </>
                    ) : (
                      <button
                        className="btn-edit"
                        onClick={() => handleEditClick(match)}
                        disabled={match.status === 'CANCELLED' || match.locked}
                      >
                        <Target size={16} />
                        Modifier Score
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Confirmation Modal */}
          <ConfirmationModal
            isOpen={showUpdateModal}
            title="Mettre à jour le score ?"
            message={`Score: ${score1} - ${score2}. Cette action modifiera le classement et sera enregistrée dans l'historique.`}
            variant="warning"
            confirmText="Confirmer"
            cancelText="Annuler"
            onConfirm={handleConfirmUpdate}
            onCancel={() => {
              setShowUpdateModal(false);
              setPendingMatchId(null);
            }}
            loading={updating}
          />
        </div>
      </div>
    </AdminLayout>
  );
}

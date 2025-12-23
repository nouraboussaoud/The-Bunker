import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTournament } from '../../hooks';
import { Zap, Users, Trophy } from '../../components/Icons';
import { ConfirmationModal } from '../../components/ConfirmationModal/ConfirmationModal';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import toast from 'react-hot-toast';
import './GroupDraw.css';
import './GroupDrawNew.css';

export default function GroupDrawNew() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tournament, loading, error, generateGroups, actionLoading } = useTournament(id);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [playersPerGroup, setPlayersPerGroup] = useState(4);

  const handleGenerateGroups = async () => {
    const success = await generateGroups(playersPerGroup);
    if (success) {
      setShowConfirmModal(false);
      toast.success(`Groupes générés avec succès ! (${playersPerGroup} joueurs/groupe)`);
      // Redirect to tournament detail after 1.5 seconds
      setTimeout(() => {
        navigate(`/admin/tournaments/${id}`);
      }, 1500);
    } else {
      toast.error('Erreur lors de la génération des groupes');
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="group-draw loading">
          <div className="spinner"></div>
        </div>
      </AdminLayout>
    );
  }

  if (error || !tournament) {
    return (
      <AdminLayout>
        <div className="group-draw not-found">
          <h2>{error || 'Tournoi introuvable'}</h2>
          <button onClick={() => navigate('/admin')}>Retour au dashboard</button>
        </div>
      </AdminLayout>
    );
  }

  const playerCount = tournament.registeredPlayers?.length || 0;
  const canGenerateGroups = playerCount >= tournament.minParticipants;

  return (
    <AdminLayout>
      <div className="group-draw">
        <div className="container">
          <div className="draw-header">
            <h1 className="gradient-text">Génération des Groupes</h1>
            <p>{tournament.name}</p>
          </div>

          <div className="draw-info">
            <div className="info-card">
              <Users size={32} />
              <div>
                <span className="info-label">Participants</span>
                <span className="info-value">{playerCount}</span>
              </div>
            </div>
            <div className="info-card">
              <Trophy size={32} />
              <div>
                <span className="info-label">Type</span>
                <span className="info-value">{tournament.format}</span>
              </div>
            </div>
            <div className="info-card">
              <Zap size={32} />
              <div>
                <span className="info-label">Min Requis</span>
                <span className="info-value">{tournament.minParticipants}</span>
              </div>
            </div>
          </div>

          {!canGenerateGroups && (
            <div className="draw-warning">
              <p>⚠️ Pas assez de participants pour générer les groupes.</p>
              <p>Minimum requis: {tournament.minParticipants} joueurs (actuellement: {playerCount})</p>
            </div>
          )}

          {/* Players Per Group Selector */}
          <div className="group-config">
            <h3>Configuration des Groupes</h3>
            <div className="config-selector">
              <label>Joueurs par groupe:</label>
              <div className="selector-buttons">
                {[2, 3, 4, 5, 6, 8].map((num) => (
                  <button
                    key={num}
                    className={`selector-btn ${playersPerGroup === num ? 'active' : ''}`}
                    onClick={() => setPlayersPerGroup(num)}
                    disabled={actionLoading}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="config-hint">
                Avec {playerCount} joueurs et {playersPerGroup} joueurs/groupe, vous aurez environ{' '}
                <strong>{Math.ceil(playerCount / playersPerGroup)} groupes</strong>
              </p>
            </div>
          </div>

          <div className="draw-actions">
            <button
              className="btn-generate"
              onClick={() => setShowConfirmModal(true)}
              disabled={!canGenerateGroups || actionLoading}
            >
              <Zap size={20} />
              {actionLoading ? 'Génération...' : 'Générer les Groupes'}
            </button>

            <button
              className="btn-cancel"
              onClick={() => navigate(`/admin/tournaments/${id}`)}
              disabled={actionLoading}
            >
              Annuler
            </button>
          </div>

          {/* Participants List */}
          {tournament.registeredPlayers && tournament.registeredPlayers.length > 0 && (
            <div className="participants-list">
              <h2>Participants Inscrits ({playerCount})</h2>
              <div className="participants-grid">
                {tournament.registeredPlayers.map((player: any, index: number) => (
                  <div key={player._id || index} className="participant-item">
                    <div className="participant-avatar">
                      <Users size={20} />
                    </div>
                    <div className="participant-details">
                      <span className="participant-number">#{index + 1}</span>
                      <span className="participant-name">{player.username || `Joueur ${index + 1}`}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Confirmation Modal */}
          <ConfirmationModal
            isOpen={showConfirmModal}
            title="Générer les Groupes ?"
            message={`Cela va créer les groupes et générer tous les matchs de poules pour ${playerCount} joueurs (${playersPerGroup} joueurs/groupe). Cette action ne peut pas être annulée facilement.`}
            variant="warning"
            confirmText="Générer"
            cancelText="Annuler"
            onConfirm={handleGenerateGroups}
            onCancel={() => setShowConfirmModal(false)}
            loading={actionLoading}
          />
        </div>
      </div>
    </AdminLayout>
  );
}

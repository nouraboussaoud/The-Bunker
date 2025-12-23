import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTournament } from '../../hooks';
import { Trophy, Users, Target, Zap, TrendingUp, Award } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import { ConfirmationModal } from '../../components/ConfirmationModal/ConfirmationModal';
import toast from 'react-hot-toast';
import './AdminTournamentDetail.css';
import './AdminTournamentDetailNew.css';

export default function AdminTournamentDetailNew() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    tournament,
    loading,
    error,
    generateGroups,
    generateFinalPhase,
    resetTournament,
    actionLoading
  } = useTournament(id, 20000); // Auto-refresh every 20 seconds

  const [activeTab, setActiveTab] = useState<'overview' | 'participants' | 'groups'>('overview');
  const [showResetModal, setShowResetModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showFinalModal, setShowFinalModal] = useState(false);
  const [playersPerGroup, setPlayersPerGroup] = useState(4);

  // Handlers
  const handleGenerateGroups = async () => {
    const success = await generateGroups(playersPerGroup);
    if (success) {
      setShowGroupModal(false);
      toast.success(`Groupes générés avec succès ! (${playersPerGroup} joueurs/groupe)`);
    }
  };

  const handleGenerateFinal = async () => {
    const success = await generateFinalPhase();
    if (success) {
      setShowFinalModal(false);
      toast.success('Phase finale générée avec succès !');
    }
  };

  const handleReset = async () => {
    const success = await resetTournament(true); // force = true
    if (success) {
      setShowResetModal(false);
      toast.success('Tournoi réinitialisé avec succès !');
    }
  };

  // Loading state
  if (loading) {
    return (
      <AdminLayout>
        <div className="admin-tournament-detail loading">
          <div className="loading-spinner">
            <div className="spinner-ring"></div>
            <Zap size={32} className="spinner-icon" />
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Error state
  if (error || !tournament) {
    return (
      <AdminLayout>
        <div className="admin-tournament-detail">
          <div className="error-state">
            <Trophy size={64} />
            <h2>{error || 'Tournoi non trouvé'}</h2>
            <button onClick={() => navigate('/admin/tournaments')} className="btn-back-admin">
              Retour aux tournois
            </button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'REGISTRATION':
        return 'status-open';
      case 'IN_PROGRESS':
        return 'status-progress';
      case 'COMPLETED':
        return 'status-completed';
      case 'CANCELLED':
        return 'status-cancelled';
      default:
        return 'status-upcoming';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'REGISTRATION':
        return 'Inscriptions Ouvertes';
      case 'IN_PROGRESS':
        return 'En Cours';
      case 'COMPLETED':
        return 'Terminé';
      case 'CANCELLED':
        return 'Annulé';
      case 'DRAFT':
        return 'Brouillon';
      default:
        return status;
    }
  };

  return (
    <AdminLayout>
      <div className="admin-tournament-detail">
        {/* Header Section */}
        <div className="admin-detail-header">
          <button onClick={() => navigate('/admin/tournaments')} className="btn-back-admin">
            ← Retour
          </button>

          <div className="header-content">
            <div className="header-info">
              <h1 className="tournament-title-admin">{tournament.name}</h1>
              <span className={`status-badge-admin ${getStatusColor(tournament.status)}`}>
                {getStatusLabel(tournament.status)}
              </span>
            </div>

            <div className="header-actions">
              <button
                onClick={() => setShowGroupModal(true)}
                className="btn-action-secondary"
                disabled={actionLoading}
              >
                <Target size={18} />
                Générer Groupes
              </button>
              <button
                onClick={() => setShowFinalModal(true)}
                className="btn-action-secondary"
                disabled={actionLoading}
              >
                <Trophy size={18} />
                Phase Finale
              </button>
              <button
                onClick={() => setShowResetModal(true)}
                className="btn-action-secondary"
                disabled={actionLoading}
              >
                <Zap size={18} />
                Réinitialiser
              </button>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="admin-stats-overview">
          <div className="stat-card-admin">
            <div className="stat-icon-admin participants">
              <Users size={28} />
            </div>
            <div className="stat-content-admin">
              <h3>{tournament.registeredPlayers?.length || 0} / {tournament.maxParticipants}</h3>
              <p>Participants</p>
            </div>
          </div>

          <div className="stat-card-admin">
            <div className="stat-icon-admin groups">
              <Target size={28} />
            </div>
            <div className="stat-content-admin">
              <h3>{tournament.currentPhase || '-'}</h3>
              <p>Phase Actuelle</p>
            </div>
          </div>

          <div className="stat-card-admin">
            <div className="stat-icon-admin trophy">
              <Award size={28} />
            </div>
            <div className="stat-content-admin">
              <h3>{tournament.winner ? 'Winner' : '-'}</h3>
              <p>Champion</p>
            </div>
          </div>

          <div className="stat-card-admin">
            <div className="stat-icon-admin matches">
              <TrendingUp size={28} />
            </div>
            <div className="stat-content-admin">
              <h3>{tournament.format}</h3>
              <p>Format</p>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="admin-tabs">
          <button
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Trophy size={18} />
            Aperçu
          </button>
          <button
            className={`tab-btn ${activeTab === 'participants' ? 'active' : ''}`}
            onClick={() => setActiveTab('participants')}
          >
            <Users size={18} />
            Participants ({tournament.registeredPlayers?.length || 0})
          </button>
          <button
            className={`tab-btn ${activeTab === 'groups' ? 'active' : ''}`}
            onClick={() => setActiveTab('groups')}
          >
            <Target size={18} />
            Informations
          </button>
        </div>

        {/* Tab Content */}
        <div className="admin-tab-content">
          {activeTab === 'overview' && (
            <div className="overview-content">
              <div className="info-panel-admin">
                <h2 className="panel-title-admin">
                  <Trophy size={24} />
                  Informations du Tournoi
                </h2>
                <div className="info-grid-admin">
                  <div className="info-item-admin">
                    <label>Jeu</label>
                    <span>{tournament.game}</span>
                  </div>
                  <div className="info-item-admin">
                    <label>Format</label>
                    <span>{tournament.format}</span>
                  </div>
                  <div className="info-item-admin">
                    <label>Participants Max</label>
                    <span>{tournament.maxParticipants}</span>
                  </div>
                  <div className="info-item-admin">
                    <label>Participants Min</label>
                    <span>{tournament.minParticipants}</span>
                  </div>
                  <div className="info-item-admin">
                    <label>Date de Début</label>
                    <span>{new Date(tournament.startDate).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <div className="info-item-admin">
                    <label>Date de Fin</label>
                    <span>{tournament.endDate ? new Date(tournament.endDate).toLocaleDateString('fr-FR') : 'N/A'}</span>
                  </div>
                  <div className="info-item-admin">
                    <label>Phase</label>
                    <span>{tournament.currentPhase || 'Non démarrée'}</span>
                  </div>
                  <div className="info-item-admin">
                    <label>Créé par</label>
                    <span>{tournament.createdBy?.username || 'Admin'}</span>
                  </div>
                </div>
                {tournament.description && (
                  <div className="description-admin">
                    <label>Description</label>
                    <p>{tournament.description}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'participants' && (
            <div className="participants-content">
              <div className="info-panel-admin">
                <h2 className="panel-title-admin">
                  <Users size={24} />
                  Liste des Participants
                </h2>
                {tournament.registeredPlayers && tournament.registeredPlayers.length > 0 ? (
                  <div className="participants-list-admin">
                    {tournament.registeredPlayers.map((player: any, index: number) => (
                      <div key={player._id || index} className="participant-card-admin">
                        <div className="participant-number">#{index + 1}</div>
                        <div className="participant-info">
                          <h4>{player.username || player.name || `Joueur ${index + 1}`}</h4>
                          {player.email && <p>{player.email}</p>}
                        </div>
                        <div className="participant-status">
                          <span className="status-active">Actif</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state-admin">
                    <Users size={48} />
                    <p>Aucun participant inscrit</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'groups' && (
            <div className="groups-content">
              <div className="info-panel-admin">
                <h2 className="panel-title-admin">
                  <Target size={24} />
                  Gestion du Tournoi
                </h2>
                <div className="management-info">
                  <p>Utilisez les boutons ci-dessus pour:</p>
                  <ul>
                    <li><strong>Générer Groupes</strong> - Créer les groupes et matchs de poules</li>
                    <li><strong>Phase Finale</strong> - Générer les brackets (demi-finales + finale)</li>
                    <li><strong>Réinitialiser</strong> - Supprimer tous les groupes et matchs</li>
                  </ul>
                  <div className="info-cards-grid">
                    <div className="info-card-detail">
                      <h4>Phase Actuelle</h4>
                      <p>{tournament.currentPhase || 'Pas encore démarrée'}</p>
                    </div>
                    <div className="info-card-detail">
                      <h4>Champion</h4>
                      <p>{tournament.winner?.username || 'À déterminer'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Confirmation Modals */}
        <ConfirmationModal
          isOpen={showGroupModal}
          title="Générer les Groupes ?"
          message={`Cela va créer les groupes et tous les matchs pour ${tournament.registeredPlayers?.length || 0} joueurs. Nombre de joueurs par groupe: ${playersPerGroup}`}
          variant="warning"
          confirmText="Générer"
          onConfirm={handleGenerateGroups}
          onCancel={() => setShowGroupModal(false)}
          loading={actionLoading}
        />

        <ConfirmationModal
          isOpen={showFinalModal}
          title="Générer la Phase Finale ?"
          message="Cela va créer le bracket de phase finale (demi-finales + finale). Assurez-vous que tous les matchs de poules sont terminés."
          variant="info"
          confirmText="Générer"
          onConfirm={handleGenerateFinal}
          onCancel={() => setShowFinalModal(false)}
          loading={actionLoading}
        />

        <ConfirmationModal
          isOpen={showResetModal}
          title="Réinitialiser le Tournoi ?"
          message="⚠️ ATTENTION : Cela va SUPPRIMER tous les groupes, matchs et brackets. Cette action est IRRÉVERSIBLE !"
          variant="danger"
          confirmText="Réinitialiser"
          cancelText="Annuler"
          onConfirm={handleReset}
          onCancel={() => setShowResetModal(false)}
          loading={actionLoading}
        />
      </div>
    </AdminLayout>
  );
}

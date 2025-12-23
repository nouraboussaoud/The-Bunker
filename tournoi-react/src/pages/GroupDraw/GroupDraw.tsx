import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tournamentService } from '../../services/tournament.service';
import { Zap, Users, Trophy, Target } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import { ConfirmationModal } from '../../components/ConfirmationModal/ConfirmationModal';
import toast from 'react-hot-toast';
import './GroupDraw.css';

export default function GroupDraw() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [playersPerGroup, setPlayersPerGroup] = useState(4);

  useEffect(() => {
    if (id) {
      loadTournament();
    }
  }, [id]);

  const loadTournament = async () => {
    try {
      const data = await tournamentService.getTournamentById(id!);
      setTournament(data);
    } catch (error) {
      console.error('Error loading tournament:', error);
      toast.error('Erreur lors du chargement du tournoi');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateGroups = async () => {
    try {
      setGenerating(true);
      
      // Appeler l'API pour générer les groupes
      const response = await tournamentService.generateGroups(id!, playersPerGroup);
      
      toast.success(response.message || 'Groupes créés avec succès!');
      toast.success('📧 Notifications envoyées aux participants');
      
      setShowConfirmModal(false);
      
      // Rediriger vers la page du tournoi après 2 secondes
      setTimeout(() => {
        navigate(`/admin/tournaments/${id}`);
      }, 2000);
      
    } catch (error: any) {
      console.error('Error generating groups:', error);
      const errorMsg = error.response?.data?.message || 'Erreur lors de la génération des groupes';
      toast.error(errorMsg);
    } finally {
      setGenerating(false);
    }
  };

  const playerCount = tournament?.registeredPlayers?.length || tournament?.participants?.length || 0;
  const canGenerate = playerCount >= (tournament?.minParticipants || 2);
  const estimatedGroups = Math.ceil(playerCount / playersPerGroup);

  if (loading) {
    return (
      <AdminLayout>
        <div className="group-draw loading">
          <div className="spinner"></div>
        </div>
      </AdminLayout>
    );
  }

  if (!tournament) {
    return (
      <AdminLayout>
        <div className="group-draw not-found">
          <h2>Tournoi introuvable</h2>
          <button onClick={() => navigate('/admin')}>Retour au dashboard</button>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="group-draw">
        <div className="container">
          {/* Header */}
          <div className="draw-header">
            <button onClick={() => navigate(`/admin/tournaments/${id}`)} className="btn-back">
              ← Retour
            </button>
            <h1 className="gradient-text">
              <Zap size={32} />
              Génération des Groupes
            </h1>
            <p className="tournament-name">{tournament.name}</p>
          </div>

          {/* Info Cards */}
          <div className="draw-info-grid">
            <div className="info-card-draw">
              <div className="info-icon participants">
                <Users size={32} />
              </div>
              <div className="info-content">
                <span className="info-label">Participants Inscrits</span>
                <span className="info-value">{playerCount}</span>
              </div>
            </div>
            
            <div className="info-card-draw">
              <div className="info-icon format">
                <Trophy size={32} />
              </div>
              <div className="info-content">
                <span className="info-label">Format</span>
                <span className="info-value">{tournament.format}</span>
              </div>
            </div>

            <div className="info-card-draw">
              <div className="info-icon minimum">
                <Target size={32} />
              </div>
              <div className="info-content">
                <span className="info-label">Minimum Requis</span>
                <span className="info-value">{tournament.minParticipants || 2}</span>
              </div>
            </div>

            <div className="info-card-draw">
              <div className="info-icon groups">
                <Zap size={32} />
              </div>
              <div className="info-content">
                <span className="info-label">Groupes Prévus</span>
                <span className="info-value">{estimatedGroups}</span>
              </div>
            </div>
          </div>

          {/* Warning if not enough players */}
          {!canGenerate && (
            <div className="draw-warning error">
              <div className="warning-icon">⚠️</div>
              <div className="warning-content">
                <h3>Pas assez de participants</h3>
                <p>
                  Minimum requis: <strong>{tournament.minParticipants || 2}</strong> joueurs
                  <br />
                  Actuellement: <strong>{playerCount}</strong> joueur{playerCount > 1 ? 's' : ''}
                </p>
              </div>
            </div>
          )}

          {/* Configuration Section */}
          <div className="config-section">
            <h2 className="section-title">
              <Target size={24} />
              Configuration des Groupes
            </h2>
            
            <div className="config-card">
              <label className="config-label">
                Nombre de joueurs par groupe:
              </label>
              
              <div className="players-selector">
                {[2, 3, 4, 5, 6, 8].map((num) => (
                  <button
                    key={num}
                    className={`selector-option ${playersPerGroup === num ? 'active' : ''}`}
                    onClick={() => setPlayersPerGroup(num)}
                    disabled={generating}
                  >
                    <span className="option-number">{num}</span>
                    <span className="option-label">joueurs</span>
                  </button>
                ))}
              </div>

              <div className="config-preview">
                <div className="preview-item">
                  <span className="preview-label">Joueurs par groupe:</span>
                  <span className="preview-value cyan">{playersPerGroup}</span>
                </div>
                <div className="preview-divider">×</div>
                <div className="preview-item">
                  <span className="preview-label">Nombre de groupes:</span>
                  <span className="preview-value magenta">{estimatedGroups}</span>
                </div>
                <div className="preview-divider">=</div>
                <div className="preview-item">
                  <span className="preview-label">Total joueurs:</span>
                  <span className="preview-value green">{playerCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="draw-actions">
            <button
              className="btn-generate-main"
              onClick={() => setShowConfirmModal(true)}
              disabled={!canGenerate || generating}
            >
              <Zap size={24} />
              {generating ? 'Génération en cours...' : 'Générer les Groupes'}
            </button>
          </div>

          {/* Participants List */}
          {playerCount > 0 && (
            <div className="participants-section">
              <h2 className="section-title">
                <Users size={24} />
                Participants Inscrits ({playerCount})
              </h2>
              
              <div className="participants-grid-draw">
                {(tournament.registeredPlayers || tournament.participants || []).map((player: any, index: number) => {
                  const userData = player.user || player;
                  return (
                    <div key={userData._id || index} className="participant-card-draw">
                      <div className="participant-number-badge">#{index + 1}</div>
                      <div className="participant-avatar">
                        {userData.avatar ? (
                          <img src={userData.avatar} alt={userData.username} />
                        ) : (
                          <Users size={24} />
                        )}
                      </div>
                      <div className="participant-info-draw">
                        <span className="participant-name">{userData.username || `Joueur ${index + 1}`}</span>
                        {userData.email && <span className="participant-email">{userData.email}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Confirmation Modal */}
          <ConfirmationModal
            isOpen={showConfirmModal}
            title="Générer les Groupes ?"
            message={`
              Cette action va créer ${estimatedGroups} groupe${estimatedGroups > 1 ? 's' : ''} avec ${playersPerGroup} joueurs par groupe.
              
              • ${playerCount} participants seront répartis aléatoirement
              • Les matchs de poules seront générés automatiquement
              • Tous les participants recevront une notification
              • Le tournoi passera en statut "EN COURS"
              
              Cette action ne peut pas être annulée facilement.
            `}
            variant="warning"
            confirmText="Générer les Groupes"
            cancelText="Annuler"
            onConfirm={handleGenerateGroups}
            onCancel={() => setShowConfirmModal(false)}
            loading={generating}
          />
        </div>
      </div>
    </AdminLayout>
  );
}

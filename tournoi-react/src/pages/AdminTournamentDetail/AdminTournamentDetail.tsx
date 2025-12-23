import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTournament } from '../../hooks';
import { tournamentService } from '../../services/tournament.service';
import api from '../../services/api';
import { Trophy, Calendar, Users, Target, Award, Zap, TrendingUp } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import { ConfirmationModal } from '../../components/ConfirmationModal/ConfirmationModal';
import toast from 'react-hot-toast';
import './AdminTournamentDetail.css';

export default function AdminTournamentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tournament, loading, error, generateGroups, generateFinalPhase, resetTournament, actionLoading, refetch } = useTournament(id, 20000);
  const [activeTab, setActiveTab] = useState<'overview' | 'participants' | 'groups' | 'matches'>('overview');
  const [showResetModal, setShowResetModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showFinalModal, setShowFinalModal] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showBracketModal, setShowBracketModal] = useState(false);
  const [playersPerGroup, setPlayersPerGroup] = useState(4);
  const [allGroupMatchesCompleted, setAllGroupMatchesCompleted] = useState(false);
  const [generatingBracket, setGeneratingBracket] = useState(false);

  // Vérifier si tous les matchs de groupe sont terminés
  useEffect(() => {
    const checkGroupMatchesStatus = async () => {
      if (!id || !tournament?.groups || tournament.groups.length === 0) {
        setAllGroupMatchesCompleted(false);
        return;
      }

      try {
        // Vérifier si le bracket existe déjà
        if (tournament.brackets && tournament.brackets.length > 0) {
          setAllGroupMatchesCompleted(false);
          return;
        }

        // Vérifier que le tournoi a au moins 4 groupes
        if (!tournament.groups || tournament.groups.length < 4) {
          setAllGroupMatchesCompleted(false);
          return;
        }

        // Vérifier tous les matchs de tous les groupes
        let allCompleted = true;
        
        for (const group of tournament.groups) {
          const groupId = typeof group === 'string' ? group : group._id;
          
          // Utiliser l'endpoint /matches avec query params
          const matchesResponse = await api.get(`/matches?tournament=${id}&group=${groupId}`);
          const matches = matchesResponse.data.data || matchesResponse.data || [];
          
          if (matches.length === 0) {
            allCompleted = false;
            break;
          }

          // Vérifier que tous les matchs du groupe sont terminés
          const hasIncompleteMatches = matches.some((match: any) => 
            match.status !== 'COMPLETED'
          );

          if (hasIncompleteMatches) {
            allCompleted = false;
            break;
          }
        }

        setAllGroupMatchesCompleted(allCompleted);
      } catch (error) {
        console.error('Error checking group matches:', error);
        setAllGroupMatchesCompleted(false);
      }
    };

    checkGroupMatchesStatus();
  }, [id, tournament?.groups, tournament?.brackets]);

  const handleGenerateGroups = async () => {
    const success = await generateGroups(playersPerGroup);
    if (success) {
      setShowGroupModal(false);
      toast.success('Groupes générés avec succès !');
      refetch();
    } else {
      toast.error('Erreur lors de la génération des groupes');
    }
  };

  const handleGenerateBracket = async () => {
    try {
      setGeneratingBracket(true);
      const response = await api.post(`/brackets/${id}/bracket/generate-from-groups`);
      toast.success('Bracket généré avec succès ! Redirection...');
      await refetch();
      
      // Attendre un peu pour que le toast soit visible
      setTimeout(() => {
        navigate(`/admin/tournaments/${id}/bracket`);
      }, 1500);
    } catch (error: any) {
      console.error('Error generating bracket:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de la génération du bracket');
    } finally {
      setGeneratingBracket(false);
    }
  };

  const handleViewBracket = () => {
    navigate(`/admin/tournaments/${id}/bracket`);
  };

  const handleGenerateFinal = async () => {
    const success = await generateFinalPhase();
    if (success) {
      setShowFinalModal(false);
      toast.success('Phase finale générée avec succès !');
      refetch();
    } else {
      toast.error('Erreur lors de la génération de la phase finale');
    }
  };

  const handleReset = async () => {
    const success = await resetTournament(true);
    if (success) {
      setShowResetModal(false);
      toast.success('Tournoi réinitialisé avec succès !');
      refetch();
    } else {
      toast.error('Erreur lors de la réinitialisation');
    }
  };

  const handleStartTournament = async () => {
    try {
      await tournamentService.updateTournament(id!, { status: 'IN_PROGRESS' });
      toast.success('Tournoi démarré avec succès');
      setShowStartModal(false);
      refetch();
    } catch (error) {
      toast.error('Erreur lors du démarrage du tournoi');
    }
  };

  const handleCloseTournament = async () => {
    try {
      await tournamentService.updateTournament(id!, { status: 'COMPLETED' });
      toast.success('Tournoi clôturé avec succès');
      setShowCloseModal(false);
      refetch();
    } catch (error) {
      toast.error('Erreur lors de la clôture du tournoi');
    }
  };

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

  if (!tournament) {
    return (
      <AdminLayout>
        <div className="admin-tournament-detail">
          <div className="error-state">
            <Trophy size={64} />
            <h2>Tournoi non trouvé</h2>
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
      case 'REGISTRATION_OPEN':
      case 'INSCRIPTION_OUVERTE':
        return 'status-open';
      case 'IN_PROGRESS':
      case 'EN_COURS':
        return 'status-progress';
      case 'COMPLETED':
      case 'TERMINE':
        return 'status-completed';
      default:
        return 'status-upcoming';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'REGISTRATION_OPEN':
      case 'INSCRIPTION_OUVERTE':
        return 'Inscriptions Ouvertes';
      case 'IN_PROGRESS':
      case 'EN_COURS':
        return 'En Cours';
      case 'COMPLETED':
      case 'TERMINE':
        return 'Terminé';
      default:
        return 'À Venir';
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
              <button onClick={() => setShowGroupModal(true)} className="btn-action-secondary" disabled={actionLoading}>
                <Target size={18} />
                Générer Groupes
              </button>
              <button onClick={() => setShowFinalModal(true)} className="btn-action-secondary" disabled={actionLoading}>
                <Trophy size={18} />
                Phase Finale
              </button>
              {tournament.status === 'REGISTRATION' && (
                <button onClick={() => setShowStartModal(true)} className="btn-action-primary">
                  <Zap size={18} />
                  Démarrer
                </button>
              )}
              {tournament.status === 'IN_PROGRESS' && (
                <button onClick={() => setShowCloseModal(true)} className="btn-action-primary">
                  <Award size={18} />
                  Terminer
                </button>
              )}
              <button onClick={() => setShowResetModal(true)} className="btn-action-secondary" disabled={actionLoading}>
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
              <h3>{tournament.participants?.length || 0} / {tournament.maxParticipants}</h3>
              <p>Participants</p>
            </div>
          </div>

          <div className="stat-card-admin">
            <div className="stat-icon-admin groups">
              <Target size={28} />
            </div>
            <div className="stat-content-admin">
              <h3>{tournament.groups?.length || 0}</h3>
              <p>Groupes</p>
            </div>
          </div>

          <div className="stat-card-admin">
            <div className="stat-icon-admin matches">
              <Trophy size={28} />
            </div>
            <div className="stat-content-admin">
              <h3>{tournament.matches?.length || 0}</h3>
              <p>Matchs</p>
            </div>
          </div>

          <div className="stat-card-admin">
            <div className="stat-icon-admin calendar">
              <Calendar size={28} />
            </div>
            <div className="stat-content-admin">
              <h3>{new Date(tournament.startDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</h3>
              <p>Date de Début</p>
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
            Participants ({tournament.participants?.length || 0})
          </button>
          <button 
            className={`tab-btn ${activeTab === 'groups' ? 'active' : ''}`}
            onClick={() => setActiveTab('groups')}
          >
            <Target size={18} />
            Groupes ({tournament.groups?.length || 0})
          </button>
          <button 
            className={`tab-btn ${activeTab === 'matches' ? 'active' : ''}`}
            onClick={() => setActiveTab('matches')}
          >
            <TrendingUp size={18} />
            Matchs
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
                    <label>Date de Début</label>
                    <span>{new Date(tournament.startDate).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <div className="info-item-admin">
                    <label>Date de Fin</label>
                    <span>{new Date(tournament.endDate).toLocaleDateString('fr-FR')}</span>
                  </div>
                  {tournament.prizePool && (
                    <div className="info-item-admin">
                      <label>Prize Pool</label>
                      <span>{tournament.prizePool}</span>
                    </div>
                  )}
                </div>
                <div className="description-admin">
                  <label>Description</label>
                  <p>{tournament.description}</p>
                </div>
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
                {tournament.participants && tournament.participants.length > 0 ? (
                  <div className="participants-list-admin">
                    {tournament.participants.map((participant: any, index: number) => {
                      const user = participant.user || participant;
                      const displayName = user.username || user.name || user.email?.split('@')[0] || `Joueur ${index + 1}`;
                      
                      return (
                        <div key={user._id || participant._id || index} className="participant-card-admin">
                          <div className="participant-number">#{index + 1}</div>
                          <div className="participant-info">
                            <h4>{displayName}</h4>
                            {user.email && <p>{user.email}</p>}
                          </div>
                          <div className="participant-status">
                            <span className="status-active">Actif</span>
                          </div>
                        </div>
                      );
                    })}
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
                <div className="panel-header-admin">
                  <h2 className="panel-title-admin">
                    <Target size={24} />
                    Groupes du Tournoi
                  </h2>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {(!tournament.groups || tournament.groups.length === 0) && (
                      <button 
                        onClick={() => navigate(`/admin/tournaments/${id}/draw`)}
                        className="btn-action-secondary"
                      >
                        <Zap size={18} />
                        Créer les Groupes
                      </button>
                    )}
                    
                    {/* Bouton pour voir le bracket s'il existe */}
                    {tournament.brackets && (tournament.brackets as any).length > 0 && (
                      <>
                        <button 
                          onClick={handleViewBracket}
                          className="btn-action-primary"
                          style={{ 
                            background: 'linear-gradient(135deg, #ffb800 0%, #ff8c00 100%)',
                            border: 'none'
                          }}
                        >
                          <Trophy size={18} />
                          Voir le Bracket
                        </button>
                        <button 
                          onClick={() => navigate(`/admin/tournaments/${id}/bracket/manage`)}
                          className="btn-action-secondary"
                        >
                          Gérer les Scores
                        </button>
                      </>
                    )}
                    
                    {/* Bouton pour générer le bracket */}
                    {allGroupMatchesCompleted && (!tournament.brackets || (tournament.brackets as any).length === 0) && (
                      <button 
                        onClick={handleGenerateBracket}
                        disabled={generatingBracket}
                        className="btn-action-primary pulse"
                        style={{ 
                          background: 'linear-gradient(135deg, #00d9ff 0%, #0080ff 100%)',
                          border: 'none'
                        }}
                      >
                        <Trophy size={18} />
                        {generatingBracket ? 'Génération...' : 'Générer le Bracket !'}
                      </button>
                    )}
                  </div>
                </div>
                
                {/* Message informatif si tous les matchs sont terminés */}
                {allGroupMatchesCompleted && (!tournament.brackets || (tournament.brackets as any).length === 0) && (
                  <div className="bracket-ready-banner">
                    <Trophy size={32} />
                    <div>
                      <h3 style={{ 
                        margin: '0 0 8px 0', 
                        color: '#00d9ff',
                        fontSize: '18px',
                        fontWeight: '700'
                      }}>
                        Tous les matchs de groupe sont terminés !
                      </h3>
                      <p style={{ 
                        margin: 0, 
                        color: 'rgba(255, 255, 255, 0.8)',
                        fontSize: '14px'
                      }}>
                        Les 2 premiers de chaque groupe sont qualifiés. Cliquez sur "Générer le Bracket" pour créer les phases finales (demi-finales et finales).
                      </p>
                    </div>
                  </div>
                )}
                
                {tournament.groups && tournament.groups.length > 0 ? (
                  <div className="groups-grid-admin">
                    {tournament.groups.map((group: any, groupIdx: number) => (
                      <div key={group._id || groupIdx} className="group-card-admin-full">
                        <div className="group-header-admin">
                          <h3>{group.groupName || `Groupe ${String.fromCharCode(65 + groupIdx)}`}</h3>
                          <span className="group-status-badge">{group.status || 'PENDING'}</span>
                        </div>

                        {/* Leaderboard Table */}
                        {group.leaderboard && group.leaderboard.length > 0 ? (
                          <div className="leaderboard-table-container">
                            <table className="leaderboard-table-admin">
                              <thead>
                                <tr>
                                  <th>#</th>
                                  <th>Joueur</th>
                                  <th title="Matchs Joués">MJ</th>
                                  <th title="Victoires">V</th>
                                  <th title="Nuls">N</th>
                                  <th title="Défaites">D</th>
                                  <th title="Buts Pour">BP</th>
                                  <th title="Buts Contre">BC</th>
                                  <th title="Différence">Diff</th>
                                  <th title="Points">PTS</th>
                                </tr>
                              </thead>
                              <tbody>
                                {group.leaderboard
                                  .sort((a: any, b: any) => (b.PTS || 0) - (a.PTS || 0) || (b.Diff || 0) - (a.Diff || 0))
                                  .map((entry: any, idx: number) => (
                                    <tr key={entry.player?._id || idx}>
                                      <td className="position-cell">{idx + 1}</td>
                                      <td className="player-cell">
                                        <div className="player-info-cell">
                                          <div className="player-avatar-mini">
                                            <Users size={14} />
                                          </div>
                                          <span>{entry.player?.username || 'Joueur'}</span>
                                        </div>
                                      </td>
                                      <td>{entry.MJ || 0}</td>
                                      <td className="wins-cell">{entry.V || 0}</td>
                                      <td>{entry.N || 0}</td>
                                      <td className="losses-cell">{entry.D || 0}</td>
                                      <td>{entry.BP || 0}</td>
                                      <td>{entry.BC || 0}</td>
                                      <td className={entry.Diff >= 0 ? 'diff-positive' : 'diff-negative'}>
                                        {entry.Diff > 0 ? '+' : ''}{entry.Diff || 0}
                                      </td>
                                      <td className="points-cell">{entry.PTS || 0}</td>
                                    </tr>
                                  ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="group-players-list">
                            <h4>Joueurs du groupe:</h4>
                            {group.players?.map((player: any, idx: number) => (
                              <div key={player._id || idx} className="player-item-admin">
                                <span className="player-number">{idx + 1}</span>
                                <div className="player-avatar-mini">
                                  <Users size={16} />
                                </div>
                                <span className="player-name">{player.username || 'Joueur'}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Group Actions */}
                        <div className="group-actions-admin">
                          <button 
                            onClick={() => navigate(`/admin/groups/${group._id}/matches`)}
                            className="btn-group-action"
                          >
                            <Trophy size={16} />
                            Gérer les Matchs
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state-admin">
                    <Target size={48} />
                    <p>Aucun groupe créé</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'matches' && (
            <div className="matches-content">
              <div className="info-panel-admin">
                <h2 className="panel-title-admin">
                  <TrendingUp size={24} />
                  Matchs du Tournoi
                </h2>
                {tournament.matches && tournament.matches.length > 0 ? (
                  <div className="matches-list-admin">
                    {tournament.matches.map((match: any, index: number) => (
                      <div key={match._id || index} className="match-card-admin">
                        <div className="match-teams">
                          <span className="team-name">{match.team1?.name || 'TBD'}</span>
                          <span className="vs-separator">VS</span>
                          <span className="team-name">{match.team2?.name || 'TBD'}</span>
                        </div>
                        <div className="match-score">
                          {match.score ? (
                            <span>{match.score.team1} - {match.score.team2}</span>
                          ) : (
                            <span className="pending">À jouer</span>
                          )}
                        </div>
                        <div className="match-date">
                          <Calendar size={14} />
                          {new Date(match.date).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state-admin">
                    <TrendingUp size={48} />
                    <p>Aucun match planifié</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

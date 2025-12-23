import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { tournamentService } from '../../services/tournament.service';
import { Trophy, Calendar, Users, Target, Award } from '../../components/Icons';
import toast from 'react-hot-toast';
import './TournamentDetail.css';

export default function TournamentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [tournament, setTournament] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);

  // Redirect admins to admin tournament detail page
  useEffect(() => {
    if (user?.role === 'ADMIN' && id) {
      navigate(`/admin/tournaments/${id}/details`, { replace: true });
    }
  }, [user, id, navigate]);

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

  const handleRegister = async () => {
    if (!isAuthenticated) {
      toast.error('Veuillez vous connecter pour vous inscrire');
      navigate('/login', { state: { from: `/tournaments/${id}` } });
      return;
    }

    try {
      setIsRegistering(true);
      await tournamentService.registerToTournament(id!);
      toast.success('Inscription réussie !');
      loadTournament(); // Reload to update participant list
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Erreur lors de l\'inscription');
    } finally {
      setIsRegistering(false);
    }
  };

  const isUserRegistered = () => {
    if (!user || !tournament) return false;
    return tournament.participants?.some((p: any) => 
      (p._id || p) === user.id
    );
  };

  const canRegister = () => {
    if (!tournament) return false;
    return tournament.status === 'REGISTRATION_OPEN' && 
           tournament.participants?.length < tournament.maxParticipants;
  };

  if (loading) {
    return (
      <div className="tournament-detail loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="tournament-detail not-found">
        <h2>Tournoi introuvable</h2>
        <button onClick={() => navigate('/tournaments')}>Retour aux tournois</button>
      </div>
    );
  }

  return (
    <div className="tournament-detail">
      <div className="container">
        {/* Header */}
        <div className="tournament-header">
          <div className="tournament-image">
            {tournament.banner ? (
              <img src={tournament.banner} alt={tournament.name} />
            ) : (
              <div className="placeholder-image">
                <Trophy size={64} />
              </div>
            )}
            <div className="tournament-status">
              <span className={`status-badge ${tournament.status.toLowerCase()}`}>
                {tournament.status}
              </span>
            </div>
          </div>
          
          <div className="tournament-info-header">
            <h1 className="gradient-text">{tournament.name}</h1>
            <p className="tournament-game">{tournament.game}</p>
            
            <div className="tournament-meta">
              <div className="meta-item">
                <Calendar size={20} />
                <div>
                  <span className="meta-label">Date de début</span>
                  <span className="meta-value">
                    {new Date(tournament.startDate).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              </div>
              
              <div className="meta-item">
                <Users size={20} />
                <div>
                  <span className="meta-label">Participants</span>
                  <span className="meta-value">
                    {tournament.participants?.length || 0} / {tournament.maxParticipants}
                  </span>
                </div>
              </div>
              
              <div className="meta-item">
                <Target size={20} />
                <div>
                  <span className="meta-label">Format</span>
                  <span className="meta-value">{tournament.format}</span>
                </div>
              </div>

              {tournament.prizePool && (
                <div className="meta-item">
                  <Award size={20} />
                  <div>
                    <span className="meta-label">Prix</span>
                    <span className="meta-value">{tournament.prizePool}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Registration Button */}
            <div className="tournament-actions">
              {isUserRegistered() ? (
                <button className="btn-registered" disabled>
                  <Trophy size={20} />
                  Déjà inscrit
                </button>
              ) : canRegister() ? (
                <button 
                  className="btn-register"
                  onClick={handleRegister}
                  disabled={isRegistering}
                >
                  {isRegistering ? 'Inscription...' : 'S\'inscrire au tournoi'}
                </button>
              ) : tournament.status === 'REGISTRATION_OPEN' ? (
                <button className="btn-full" disabled>
                  Complet
                </button>
              ) : (
                <button className="btn-closed" disabled>
                  Inscriptions fermées
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="tournament-section">
          <h2 className="section-title">Description</h2>
          <div className="tournament-description">
            <p>{tournament.description}</p>
          </div>
        </div>

        {/* Rules */}
        {tournament.rules && (
          <div className="tournament-section">
            <h2 className="section-title">Règlement</h2>
            <div className="tournament-rules">
              <p>{tournament.rules}</p>
            </div>
          </div>
        )}

        {/* Participants */}
        <div className="tournament-section">
          <h2 className="section-title">
            Participants ({tournament.participants?.length || 0})
          </h2>
          
          {tournament.participants?.length > 0 ? (
            <div className="participants-grid">
              {tournament.participants.map((participant: any) => (
                <div key={participant._id || participant} className="participant-card">
                  <div className="participant-avatar">
                    <Users size={24} />
                  </div>
                  <span className="participant-name">
                    {participant.username || 'Joueur'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Aucun participant pour le moment</p>
            </div>
          )}
        </div>

        {/* Groups - Only visible if groups are created */}
        {tournament.groups && tournament.groups.length > 0 && (
          <div className="tournament-section">
            <h2 className="section-title">
              <Trophy size={24} />
              Groupes du Tournoi
            </h2>
            <div className="groups-container">
              {tournament.groups.map((group: any, groupIdx: number) => (
                <div key={group._id} className="group-card">
                  <div className="group-header">
                    <h3 className="group-name">{group.groupName || `Groupe ${String.fromCharCode(65 + groupIdx)}`}</h3>
                    <span className="group-status">{group.status || 'PENDING'}</span>
                  </div>
                  
                  {/* Leaderboard */}
                  {group.leaderboard && group.leaderboard.length > 0 ? (
                    <div className="group-leaderboard">
                      <table className="leaderboard-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Joueur</th>
                            <th>MJ</th>
                            <th>V</th>
                            <th>N</th>
                            <th>D</th>
                            <th>BP</th>
                            <th>BC</th>
                            <th>Diff</th>
                            <th>PTS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.leaderboard.map((entry: any, idx: number) => (
                            <tr key={entry.player?._id || idx} className={entry.player?._id === user?.id ? 'current-user' : ''}>
                              <td className="position">{idx + 1}</td>
                              <td className="player-name">
                                <div className="player-info">
                                  <div className="player-avatar">
                                    <Users size={16} />
                                  </div>
                                  <span>{entry.player?.username || 'Joueur'}</span>
                                </div>
                              </td>
                              <td>{entry.MJ || 0}</td>
                              <td className="wins">{entry.V || 0}</td>
                              <td>{entry.N || 0}</td>
                              <td className="losses">{entry.D || 0}</td>
                              <td>{entry.BP || 0}</td>
                              <td>{entry.BC || 0}</td>
                              <td className={entry.Diff >= 0 ? 'positive' : 'negative'}>
                                {entry.Diff > 0 ? '+' : ''}{entry.Diff || 0}
                              </td>
                              <td className="points">{entry.PTS || 0}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="group-players">
                      <h4>Joueurs du groupe:</h4>
                      <div className="players-grid">
                        {group.players?.map((player: any, idx: number) => (
                          <div key={player._id || idx} className={`player-card ${player._id === user?.id ? 'current-user' : ''}`}>
                            <div className="player-avatar">
                              <Users size={20} />
                            </div>
                            <div className="player-details">
                              <span className="player-name">{player.username || 'Joueur'}</span>
                              {player._id === user?.id && <span className="you-badge">VOUS</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Matches */}
        {tournament.matches && tournament.matches.length > 0 && (
          <div className="tournament-section">
            <h2 className="section-title">Matchs</h2>
            <div className="matches-list">
              {tournament.matches.map((match: any) => (
                <div key={match._id} className="match-card">
                  <div className="match-teams">
                    <div className="match-team">
                      <span className="team-name">{match.team1?.name || 'TBD'}</span>
                      {match.score && <span className="team-score">{match.score.team1}</span>}
                    </div>
                    <span className="vs">VS</span>
                    <div className="match-team">
                      {match.score && <span className="team-score">{match.score.team2}</span>}
                      <span className="team-name">{match.team2?.name || 'TBD'}</span>
                    </div>
                  </div>
                  <div className="match-info">
                    <span className="match-round">{match.round}</span>
                    {match.date && (
                      <span className="match-date">
                        {new Date(match.date).toLocaleString('fr-FR')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

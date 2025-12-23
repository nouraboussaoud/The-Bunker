import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { tournamentService } from '../../services/tournament.service';
import { Trophy, Calendar, Award, User, TrendingUp, Target, Zap, Shield } from '../../components/Icons';
import './UserDashboard.css';

export default function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [myTournaments, setMyTournaments] = useState<any[]>([]);
  const [upcomingMatches, setUpcomingMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTournaments: 0,
    activeTournaments: 0,
    upcomingMatches: 0,
    wins: 0,
    losses: 0,
    winRate: 0
  });

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      // Fetch tournaments where user is participant
      const allTournaments = await tournamentService.getAllTournaments();
      const userTournaments = allTournaments.filter((t: any) => 
        t.participants?.some((p: any) => p._id === user?.id || p === user?.id)
      );
      setMyTournaments(userTournaments);

      // Calculate stats
      const activeTournaments = userTournaments.filter((t: any) => 
        t.status === 'EN_COURS' || t.status === 'INSCRIPTION_OUVERTE'
      ).length;

      setStats({
        totalTournaments: userTournaments.length,
        activeTournaments,
        upcomingMatches: 0,
        wins: 0,
        losses: 0,
        winRate: 0
      });

      // TODO: Fetch user's upcoming matches
      setUpcomingMatches([]);
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="user-dashboard loading">
        <div className="loading-spinner">
          <div className="spinner-ring"></div>
          <Zap size={32} className="spinner-icon" />
        </div>
      </div>
    );
  }

  return (
    <div className="user-dashboard">
      {/* Hero Section */}
      <div className="dashboard-hero">
        <div className="hero-bg-effects">
          <div className="effect-circle circle-1"></div>
          <div className="effect-circle circle-2"></div>
          <div className="effect-circle circle-3"></div>
        </div>
        <div className="hero-content">
          <div className="user-profile-card slide-in-left">
            <div className="profile-avatar glow-pulse">
              <User size={48} />
              <div className="avatar-status online"></div>
            </div>
            <div className="profile-info">
              <h1 className="profile-name gradient-text">
                {user?.username}
              </h1>
              <p className="profile-email">{user?.email}</p>
              <div className="profile-badges">
                <span className="badge player-badge">
                  <Shield size={14} />
                  JOUEUR
                </span>
                <span className="badge level-badge">
                  <Target size={14} />
                  NIVEAU 1
                </span>
              </div>
            </div>
          </div>
          
          <button className="btn-profile-edit neon-border" onClick={() => navigate('/profile')}>
            <User size={18} />
            Voir Mon Profil
          </button>
        </div>
      </div>

      {/* Gaming Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card-gaming card-tournaments scale-in" style={{ animationDelay: '0.1s' }}>
          <div className="stat-header">
            <div className="stat-icon-wrapper tournaments-icon">
              <Trophy size={32} />
            </div>
            <span className="stat-label">TOURNOIS</span>
          </div>
          <div className="stat-value-section">
            <h2 className="stat-value">{stats.totalTournaments}</h2>
            <p className="stat-sublabel">
              <span className="highlight-primary">{stats.activeTournaments}</span> actif(s)
            </p>
          </div>
          <div className="stat-progress">
            <div className="progress-bar tournaments-progress" style={{ width: '60%' }}></div>
          </div>
        </div>

        <div className="stat-card-gaming card-matches scale-in" style={{ animationDelay: '0.2s' }}>
          <div className="stat-header">
            <div className="stat-icon-wrapper matches-icon">
              <Calendar size={32} />
            </div>
            <span className="stat-label">MATCHS</span>
          </div>
          <div className="stat-value-section">
            <h2 className="stat-value">{stats.upcomingMatches}</h2>
            <p className="stat-sublabel">À venir</p>
          </div>
          <div className="stat-progress">
            <div className="progress-bar matches-progress" style={{ width: '40%' }}></div>
          </div>
        </div>

        <div className="stat-card-gaming card-wins scale-in" style={{ animationDelay: '0.3s' }}>
          <div className="stat-header">
            <div className="stat-icon-wrapper wins-icon">
              <Award size={32} />
            </div>
            <span className="stat-label">VICTOIRES</span>
          </div>
          <div className="stat-value-section">
            <h2 className="stat-value">{stats.wins}</h2>
            <p className="stat-sublabel">
              {stats.losses} défaite(s)
            </p>
          </div>
          <div className="stat-progress">
            <div className="progress-bar wins-progress" style={{ width: `${stats.winRate}%` }}></div>
          </div>
        </div>

        <div className="stat-card-gaming card-winrate scale-in" style={{ animationDelay: '0.4s' }}>
          <div className="stat-header">
            <div className="stat-icon-wrapper winrate-icon">
              <TrendingUp size={32} />
            </div>
            <span className="stat-label">TAUX VICTOIRE</span>
          </div>
          <div className="stat-value-section">
            <h2 className="stat-value">{stats.winRate}%</h2>
            <p className="stat-sublabel">Performance</p>
          </div>
          <div className="stat-progress">
            <div className="progress-bar winrate-progress" style={{ width: `${stats.winRate}%` }}></div>
          </div>
        </div>
      </div>

      {/* My Tournaments */}
      <div className="section tournaments-section fade-in">
        <div className="section-header">
          <h2 className="section-title-gaming">
            <Trophy size={28} className="glow" />
            MES TOURNOIS
            <div className="title-underline"></div>
          </h2>
          <button 
            className="btn-action-gaming"
            onClick={() => navigate('/tournaments')}
          >
            <Zap size={18} />
            Tous les Tournois
          </button>
        </div>
        
        {myTournaments.length === 0 ? (
          <div className="empty-state-gaming scale-in">
            <div className="empty-icon-wrapper">
              <Trophy size={80} className="float" />
            </div>
            <h3>Prêt pour l'Action ?</h3>
            <p>Rejoignez un tournoi et commencez votre ascension vers la gloire !</p>
            <button 
              className="btn-cta-gaming neon-border"
              onClick={() => navigate('/tournaments')}
            >
              <Target size={20} />
              Découvrir les Tournois
            </button>
          </div>
        ) : (
          <div className="tournaments-gaming-grid">
            {myTournaments.map((tournament, index) => (
              <div 
                key={tournament._id} 
                className="tournament-gaming-card card-hover"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="tournament-card-glow"></div>
                <div className="tournament-card-header">
                  <h3 className="tournament-name">{tournament.name}</h3>
                  <span className={`status-badge-gaming ${tournament.status.toLowerCase()}`}>
                    {tournament.status === 'EN_COURS' ? 'EN COURS' :
                     tournament.status === 'INSCRIPTION_OUVERTE' ? 'INSCRIPTIONS OUVERTES' :
                     tournament.status === 'TERMINE' ? 'TERMINÉ' : tournament.status}
                  </span>
                </div>
                
                <div className="tournament-meta">
                  <div className="meta-item">
                    <Calendar size={16} />
                    <span>{new Date(tournament.startDate).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <div className="meta-item">
                    <User size={16} />
                    <span>{tournament.participants?.length || 0} / {tournament.maxParticipants}</span>
                  </div>
                </div>

                <p className="tournament-desc">{tournament.description}</p>
                
                <button 
                  className="btn-tournament-view"
                  onClick={() => navigate(`/tournaments/${tournament._id}`)}
                >
                  Voir les Détails
                  <TrendingUp size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming Matches */}
      <div className="section matches-section fade-in">
        <div className="section-header">
          <h2 className="section-title-gaming">
            <Calendar size={28} className="glow" />
            PROCHAINS MATCHS
            <div className="title-underline"></div>
          </h2>
        </div>
        
        {upcomingMatches.length === 0 ? (
          <div className="empty-state-small-gaming">
            <Calendar size={64} className="float" />
            <p>Aucun match prévu pour le moment</p>
          </div>
        ) : (
          <div className="matches-gaming-list">
            {upcomingMatches.map((match) => (
              <div key={match._id} className="match-gaming-card">
                <div className="match-teams-display">
                  <span className="team-name">{match.team1?.name || 'TBD'}</span>
                  <span className="vs-badge">VS</span>
                  <span className="team-name">{match.team2?.name || 'TBD'}</span>
                </div>
                <div className="match-info-display">
                  <Calendar size={16} />
                  <span>{new Date(match.date).toLocaleString('fr-FR')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

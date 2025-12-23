import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, Mail, Shield, Calendar, Trophy, Award, TrendingUp, Target, Zap } from '../../components/Icons';
import './Profile.css';

export default function Profile() {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || '',
  });
  
  const [stats] = useState({
    tournamentsPlayed: 0,
    totalWins: 0,
    totalLosses: 0,
    winRate: 0,
    currentStreak: 0,
    bestRank: '-',
    totalMatches: 0,
    achievements: 0,
  });

  const [recentActivity] = useState([
    { type: 'tournament', name: 'Championship Finals', date: '2024-12-01', status: 'completed' },
    { type: 'match', name: 'Quarterfinal Win', date: '2024-11-28', status: 'won' },
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement profile update
    console.log('Updating profile:', formData);
    setIsEditing(false);
  };

  return (
    <div className="profile-page">
      {/* Hero Section */}
      <div className="profile-hero">
        <div className="hero-effects">
          <div className="effect-orb orb-1"></div>
          <div className="effect-orb orb-2"></div>
          <div className="effect-orb orb-3"></div>
        </div>
        
        <div className="profile-header-card slide-in-left">
          <div className="profile-avatar-large glow-pulse">
            <User size={80} />
            <div className="avatar-badge online-badge">
              <Zap size={16} />
            </div>
          </div>
          
          <div className="profile-header-info">
            <h1 className="profile-username gradient-text">{user?.username}</h1>
            <p className="profile-email-display">
              <Mail size={18} />
              {user?.email}
            </p>
            <div className="profile-role-display">
              <Shield size={18} />
              <span className="role-badge-profile">{user?.role}</span>
              <span className="level-indicator">
                <Target size={14} />
                NIVEAU 1
              </span>
            </div>
          </div>
        </div>

        <button 
          className="btn-edit-profile neon-border"
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? 'Annuler' : 'Modifier le Profil'}
        </button>
      </div>

      {/* Edit Form */}
      {isEditing && (
        <div className="profile-edit-section scale-in">
          <h2 className="section-title-profile">
            <User size={24} />
            MODIFIER MES INFORMATIONS
          </h2>
          <form onSubmit={handleSubmit} className="profile-edit-form">
            <div className="form-group-gaming">
              <label htmlFor="username">
                <User size={18} />
                NOM D'UTILISATEUR
              </label>
              <input
                type="text"
                id="username"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="input-gaming"
              />
            </div>
            
            <div className="form-group-gaming">
              <label htmlFor="email">
                <Mail size={18} />
                EMAIL
              </label>
              <input
                type="email"
                id="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-gaming"
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-save-gaming">
                <Zap size={18} />
                SAUVEGARDER
              </button>
              <button 
                type="button" 
                className="btn-cancel-gaming"
                onClick={() => setIsEditing(false)}
              >
                ANNULER
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stats Dashboard */}
      <div className="profile-stats-dashboard fade-in">
        <h2 className="section-title-profile">
          <TrendingUp size={24} className="glow" />
          STATISTIQUES DE PERFORMANCE
        </h2>
        
        <div className="stats-grid-profile">
          <div className="stat-card-profile card-primary scale-in" style={{ animationDelay: '0.1s' }}>
            <div className="stat-icon-large tournaments-stat">
              <Trophy size={36} />
            </div>
            <div className="stat-content-profile">
              <h3 className="stat-value-profile">{stats.tournamentsPlayed}</h3>
              <p className="stat-label-profile">Tournois Joués</p>
            </div>
            <div className="stat-glow-effect"></div>
          </div>

          <div className="stat-card-profile card-success scale-in" style={{ animationDelay: '0.2s' }}>
            <div className="stat-icon-large wins-stat">
              <Award size={36} />
            </div>
            <div className="stat-content-profile">
              <h3 className="stat-value-profile">{stats.totalWins}</h3>
              <p className="stat-label-profile">Victoires</p>
            </div>
            <div className="stat-glow-effect"></div>
          </div>

          <div className="stat-card-profile card-danger scale-in" style={{ animationDelay: '0.3s' }}>
            <div className="stat-icon-large losses-stat">
              <Target size={36} />
            </div>
            <div className="stat-content-profile">
              <h3 className="stat-value-profile">{stats.totalLosses}</h3>
              <p className="stat-label-profile">Défaites</p>
            </div>
            <div className="stat-glow-effect"></div>
          </div>

          <div className="stat-card-profile card-info scale-in" style={{ animationDelay: '0.4s' }}>
            <div className="stat-icon-large winrate-stat">
              <TrendingUp size={36} />
            </div>
            <div className="stat-content-profile">
              <h3 className="stat-value-profile">{stats.winRate}%</h3>
              <p className="stat-label-profile">Taux de Victoire</p>
            </div>
            <div className="stat-glow-effect"></div>
          </div>
        </div>

        <div className="additional-stats-grid">
          <div className="mini-stat-card slide-in-left">
            <Zap size={24} className="mini-stat-icon" />
            <div>
              <p className="mini-stat-value">{stats.currentStreak}</p>
              <p className="mini-stat-label">Série Actuelle</p>
            </div>
          </div>

          <div className="mini-stat-card slide-in-right">
            <Trophy size={24} className="mini-stat-icon" />
            <div>
              <p className="mini-stat-value">{stats.bestRank}</p>
              <p className="mini-stat-label">Meilleur Rang</p>
            </div>
          </div>

          <div className="mini-stat-card slide-in-left">
            <Target size={24} className="mini-stat-icon" />
            <div>
              <p className="mini-stat-value">{stats.totalMatches}</p>
              <p className="mini-stat-label">Total Matchs</p>
            </div>
          </div>

          <div className="mini-stat-card slide-in-right">
            <Award size={24} className="mini-stat-icon" />
            <div>
              <p className="mini-stat-value">{stats.achievements}</p>
              <p className="mini-stat-label">Accomplissements</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="profile-activity-section fade-in">
        <h2 className="section-title-profile">
          <Calendar size={24} className="glow" />
          ACTIVITÉ RÉCENTE
        </h2>
        
        {recentActivity.length === 0 ? (
          <div className="empty-activity">
            <Calendar size={64} className="float" />
            <p>Aucune activité récente</p>
          </div>
        ) : (
          <div className="activity-timeline">
            {recentActivity.map((activity, index) => (
              <div 
                key={index} 
                className="activity-item card-hover"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="activity-icon-wrapper">
                  {activity.type === 'tournament' ? <Trophy size={20} /> : <Target size={20} />}
                </div>
                <div className="activity-content">
                  <h4 className="activity-name">{activity.name}</h4>
                  <p className="activity-date">
                    <Calendar size={14} />
                    {new Date(activity.date).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <span className={`activity-status ${activity.status}`}>
                  {activity.status === 'won' ? 'Victoire' : 
                   activity.status === 'completed' ? 'Complété' : 'En cours'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

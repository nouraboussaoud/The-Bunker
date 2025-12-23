import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { tournamentService } from '../../services/tournament.service';
import { Trophy, Users, Calendar, TrendingUp, Target, Zap } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import './AdminDashboardNew.css';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTournaments: 0,
    activeTournaments: 0,
    totalMatches: 0
  });
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const tournamentsData = await tournamentService.getAllTournaments();
      setTournaments(Array.isArray(tournamentsData) ? tournamentsData : []);
      
      // Calculate stats
      const activeTournaments = Array.isArray(tournamentsData) 
        ? tournamentsData.filter((t: any) => 
            t.status === 'REGISTRATION_OPEN' || t.status === 'IN_PROGRESS'
          ).length
        : 0;
      
      setStats({
        totalUsers: 0, // TODO: Add user count endpoint
        totalTournaments: Array.isArray(tournamentsData) ? tournamentsData.length : 0,
        activeTournaments,
        totalMatches: 0 // TODO: Add match count
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="admin-dashboard loading">
          <div className="spinner"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="admin-dashboard">
        {/* Stats Grid */}
        <div className="stats-grid-modern">
          <div className="stat-card-modern primary">
            <div className="stat-icon-modern">
              <Trophy size={32} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{stats.totalTournaments}</div>
              <div className="stat-label">Tournois Totaux</div>
            </div>
            <div className="stat-progress">
              <div className="progress-bar" style={{ width: '75%' }}></div>
            </div>
          </div>

          <div className="stat-card-modern success">
            <div className="stat-icon-modern">
              <TrendingUp size={32} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{stats.activeTournaments}</div>
              <div className="stat-label">Tournois Actifs</div>
            </div>
            <div className="stat-progress">
              <div className="progress-bar" style={{ width: '60%' }}></div>
            </div>
          </div>

          <div className="stat-card-modern info">
            <div className="stat-icon-modern">
              <Users size={32} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{stats.totalUsers}</div>
              <div className="stat-label">Utilisateurs</div>
            </div>
            <div className="stat-progress">
              <div className="progress-bar" style={{ width: '45%' }}></div>
            </div>
          </div>

          <div className="stat-card-modern warning">
            <div className="stat-icon-modern">
              <Calendar size={32} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{stats.totalMatches}</div>
              <div className="stat-label">Matchs Joués</div>
            </div>
            <div className="stat-progress">
              <div className="progress-bar" style={{ width: '90%' }}></div>
            </div>
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="quick-actions-panel">
          <h2 className="panel-title">Actions Rapides</h2>
          <div className="actions-grid">
            <button className="action-card create" onClick={() => navigate('/admin/tournaments/create')}>
              <div className="action-icon">
                <Trophy size={28} />
              </div>
              <div className="action-text">
                <h3>Créer Tournoi</h3>
                <p>Nouveau tournoi</p>
              </div>
            </button>

            <button className="action-card manage" onClick={() => navigate('/admin/tournaments')}>
              <div className="action-icon">
                <Target size={28} />
              </div>
              <div className="action-text">
                <h3>Gérer Tournois</h3>
                <p>Voir tous les tournois</p>
              </div>
            </button>

            <button className="action-card users" onClick={() => navigate('/admin/users')}>
              <div className="action-icon">
                <Users size={28} />
              </div>
              <div className="action-text">
                <h3>Utilisateurs</h3>
                <p>Gérer les joueurs</p>
              </div>
            </button>
          </div>
        </div>

        {/* Recent Tournaments */}
        <div className="tournaments-panel">
          <div className="panel-header">
            <h2 className="panel-title">Tournois Récents</h2>
            <button className="view-all-btn" onClick={() => navigate('/admin/tournaments')}>
              Voir tout →
            </button>
          </div>
          
          <div className="tournaments-list-modern">
            {tournaments.slice(0, 5).map((tournament) => (
              <div key={tournament._id} className="tournament-item-modern">
                <div className="tournament-info">
                  <div className="tournament-icon">
                    <Trophy size={24} />
                  </div>
                  <div>
                    <h3 className="tournament-title">{tournament.name}</h3>
                    <p className="tournament-meta">{tournament.game} • {tournament.format}</p>
                  </div>
                </div>

                <div className="tournament-stats-inline">
                  <span className="stat-badge">
                    <Users size={14} />
                    {tournament.participants?.length || 0}/{tournament.maxParticipants}
                  </span>
                  <span className={`status-badge-modern ${tournament.status.toLowerCase()}`}>
                    {tournament.status}
                  </span>
                </div>

                <div className="tournament-actions-inline">
                  <button className="action-btn-small view" onClick={() => navigate(`/admin/tournaments/${tournament._id}/details`)}>
                    <Target size={16} />
                  </button>
                  {(!tournament.groups || tournament.groups.length === 0) && (
                    <button className="action-btn-small draw" onClick={() => navigate(`/admin/tournaments/${tournament._id}/draw`)}>
                      <Zap size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

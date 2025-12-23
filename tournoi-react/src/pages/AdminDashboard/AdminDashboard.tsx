import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { tournamentService } from '../../services/tournament.service';
import { Users, Trophy, Calendar, TrendingUp } from '../../components/Icons';
import './AdminDashboard.css';

interface Stats {
  totalUsers: number;
  totalTournaments: number;
  activeTournaments: number;
  totalMatches: number;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({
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
      <div className="admin-dashboard loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <h1 className="gradient-text">Dashboard Administrateur</h1>
        <p>Bienvenue, {user?.username}</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon users">
            <Users size={32} />
          </div>
          <div className="stat-info">
            <h3>{stats.totalUsers}</h3>
            <p>Utilisateurs</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon tournaments">
            <Trophy size={32} />
          </div>
          <div className="stat-info">
            <h3>{stats.totalTournaments}</h3>
            <p>Tournois</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon active">
            <TrendingUp size={32} />
          </div>
          <div className="stat-info">
            <h3>{stats.activeTournaments}</h3>
            <p>Tournois Actifs</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon matches">
            <Calendar size={32} />
          </div>
          <div className="stat-info">
            <h3>{stats.totalMatches}</h3>
            <p>Matchs</p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <h2>Actions Rapides</h2>
        <div className="action-buttons">
          <button className="action-btn primary" onClick={() => window.location.href = '/admin/tournaments/create'}>
            <Trophy size={20} />
            Créer un Tournoi
          </button>
          <button className="action-btn secondary" onClick={() => window.location.href = '/admin/users'}>
            <Users size={20} />
            Gérer les Utilisateurs
          </button>
          <button className="action-btn tertiary" onClick={() => window.location.href = '/admin/tournaments'}>
            <Calendar size={20} />
            Gérer les Tournois
          </button>
        </div>
      </div>

      {/* Recent Tournaments */}
      <div className="recent-section">
        <h2>Tournois Récents</h2>
        <div className="tournaments-table">
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Type</th>
                <th>Statut</th>
                <th>Participants</th>
                <th>Date Début</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tournaments.slice(0, 5).map((tournament) => (
                <tr key={tournament._id}>
                  <td className="tournament-name">{tournament.name}</td>
                  <td>{tournament.format}</td>
                  <td>
                    <span className={`status-badge ${tournament.status.toLowerCase()}`}>
                      {tournament.status}
                    </span>
                  </td>
                  <td>
                    <div className="participants-cell">
                      <span className="participants-count">
                        {tournament.participants?.length || 0} / {tournament.maxParticipants}
                      </span>
                      {tournament.participants && tournament.participants.length > 0 && (
                        <div className="participants-tooltip">
                          {tournament.participants.map((participant: any, index: number) => (
                            <div key={index} className="participant-item">
                              {participant.user?.username || participant.username || 'Joueur'}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>
                  <td>{new Date(tournament.startDate).toLocaleDateString()}</td>
                  <td>
                    <div className="action-buttons-inline">
                      <button className="btn-small" onClick={() => window.location.href = `/tournaments/${tournament._id}`}>
                        Voir
                      </button>
                      {!tournament.groups || tournament.groups.length === 0 ? (
                        <button className="btn-small btn-primary" onClick={() => window.location.href = `/admin/tournaments/${tournament._id}/draw`}>
                          Tirage
                        </button>
                      ) : (
                        <button className="btn-small btn-success" disabled>
                          Groupes OK
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

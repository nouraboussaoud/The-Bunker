import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { tournamentService } from '../../services/tournament.service';
import { Trophy, Calendar, Users, Target, Zap } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import toast from 'react-hot-toast';
import './ManageTournaments.css';

export default function ManageTournaments() {
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadTournaments();
  }, [filter]);

  const loadTournaments = async () => {
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const data = await tournamentService.getAllTournaments(params);
      setTournaments(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading tournaments:', error);
      toast.error('Erreur lors du chargement des tournois');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer "${name}" ?`)) {
      return;
    }

    try {
      await tournamentService.deleteTournament(id);
      toast.success('Tournoi supprimé avec succès');
      loadTournaments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Erreur lors de la suppression');
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="manage-tournaments loading">
          <div className="spinner"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="manage-tournaments">
        <div className="container">
          <div className="page-header">
            <div>
              <h1 className="gradient-text">Gestion des Tournois</h1>
              <p>Gérez tous vos tournois depuis cette interface</p>
            </div>
            <button className="btn-create" onClick={() => navigate('/admin/tournaments/create')}>
              <Trophy size={20} />
              Nouveau Tournoi
            </button>
          </div>

        {/* Filters */}
        <div className="filters">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tous ({tournaments.length})
          </button>
          <button
            className={`filter-btn ${filter === 'REGISTRATION_OPEN' ? 'active' : ''}`}
            onClick={() => setFilter('REGISTRATION_OPEN')}
          >
            Inscriptions ouvertes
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

        {/* Tournaments Table */}
        <div className="tournaments-table">
          <table>
            <thead>
              <tr>
                <th>Tournoi</th>
                <th>Jeu</th>
                <th>Statut</th>
                <th>Participants</th>
                <th>Date</th>
                <th>Groupes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tournaments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    Aucun tournoi trouvé
                  </td>
                </tr>
              ) : (
                tournaments.map((tournament) => (
                  <tr key={tournament._id}>
                    <td>
                      <div className="tournament-cell">
                        <Trophy size={20} />
                        <span className="tournament-name">{tournament.name}</span>
                      </div>
                    </td>
                    <td>{tournament.game}</td>
                    <td>
                      <span className={`status-badge ${tournament.status.toLowerCase()}`}>
                        {tournament.status}
                      </span>
                    </td>
                    <td>
                      <div className="participants-cell">
                        <Users size={16} />
                        <div className="participants-info">
                          <span className="participants-count">
                            {tournament.participants?.length || 0} / {tournament.maxParticipants}
                          </span>
                          {tournament.participants && tournament.participants.length > 0 && (
                            <div className="participants-list">
                              {tournament.participants.map((participant: any, index: number) => (
                                <span key={index} className="participant-name">
                                  {participant.user?.username || participant.username || 'Joueur'}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>{new Date(tournament.startDate).toLocaleDateString('fr-FR')}</td>
                    <td>
                      {tournament.groups && tournament.groups.length > 0 ? (
                        <span className="groups-badge">
                          {tournament.groups.length} groupes
                        </span>
                      ) : (
                        <span className="groups-badge empty">Aucun</span>
                      )}
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="btn-action view"
                          onClick={() => navigate(`/tournaments/${tournament._id}`)}
                          title="Voir"
                        >
                          <Target size={16} />
                        </button>
                        
                        {(!tournament.groups || tournament.groups.length === 0) && tournament.status === 'REGISTRATION_OPEN' && (
                          <button
                            className="btn-action draw"
                            onClick={() => navigate(`/admin/tournaments/${tournament._id}/draw`)}
                            title="Tirage au sort"
                          >
                            <Zap size={16} />
                          </button>
                        )}
                        
                        <button
                          className="btn-action delete"
                          onClick={() => handleDelete(tournament._id, tournament.name)}
                          title="Supprimer"
                        >
                          ×
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>
    </AdminLayout>
  );
}

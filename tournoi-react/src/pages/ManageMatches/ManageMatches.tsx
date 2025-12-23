import { useState, useEffect } from 'react';
import { Calendar, Users, Trophy, Target } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import { matchService } from '../../services/match.service';
import toast from 'react-hot-toast';
import './ManageMatches.css';

export default function ManageMatches() {
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadMatches();
  }, [filter]);

  const loadMatches = async () => {
    try {
      const data = await matchService.getAllMatches();
      
      // Filter matches based on status
      let filteredMatches = Array.isArray(data) ? data : [];
      if (filter !== 'all') {
        filteredMatches = filteredMatches.filter((match: any) => match.status === filter);
      }
      
      setMatches(filteredMatches);
    } catch (error) {
      console.error('Error loading matches:', error);
      toast.error('Erreur lors du chargement des matchs');
      setMatches([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: any = {
      SCHEDULED: { label: 'Programmé', class: 'scheduled' },
      IN_PROGRESS: { label: 'En cours', class: 'in-progress' },
      COMPLETED: { label: 'Terminé', class: 'completed' },
      CANCELLED: { label: 'Annulé', class: 'cancelled' }
    };
    
    const statusInfo = statusMap[status] || { label: status, class: 'default' };
    return <span className={`status-badge ${statusInfo.class}`}>{statusInfo.label}</span>;
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="manage-matches loading">
          <div className="spinner"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="manage-matches">
        <div className="container">
          <div className="page-header">
            <div>
              <h1 className="gradient-text">Gestion des Matchs</h1>
              <p>Consultez tous les matchs de la plateforme</p>
            </div>
          </div>

          {/* Filters */}
          <div className="filters">
            <button
              className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Tous ({matches.length})
            </button>
            <button
              className={`filter-btn ${filter === 'SCHEDULED' ? 'active' : ''}`}
              onClick={() => setFilter('SCHEDULED')}
            >
              Programmés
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

          {/* Matches Grid */}
          <div className="matches-grid">
            {matches.length === 0 ? (
              <div className="empty-state">
                <Calendar size={64} />
                <p>Aucun match trouvé</p>
              </div>
            ) : (
              matches.map((match) => (
                <div key={match._id} className="match-card">
                  <div className="match-header">
                    <Trophy size={20} />
                    <div className="tournament-name">
                      {match.tournament?.name || 'Tournoi inconnu'}
                    </div>
                    {getStatusBadge(match.status)}
                  </div>

                  <div className="match-body">
                    <div className="participant">
                      <div className="participant-avatar">
                        <Users size={24} />
                      </div>
                      <div className="participant-info">
                        <div className="participant-name">
                          {match.participant1?.username || 'TBD'}
                        </div>
                        {match.score1 !== undefined && (
                          <div className="participant-score">{match.score1}</div>
                        )}
                      </div>
                    </div>

                    <div className="match-vs">VS</div>

                    <div className="participant">
                      <div className="participant-avatar">
                        <Users size={24} />
                      </div>
                      <div className="participant-info">
                        <div className="participant-name">
                          {match.participant2?.username || 'TBD'}
                        </div>
                        {match.score2 !== undefined && (
                          <div className="participant-score">{match.score2}</div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="match-footer">
                    <div className="match-info">
                      <Calendar size={16} />
                      <span>
                        {match.scheduledDate 
                          ? new Date(match.scheduledDate).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : 'Date non définie'
                        }
                      </span>
                    </div>
                    {match.round && (
                      <div className="match-round">
                        <Target size={16} />
                        <span>Round {match.round}</span>
                      </div>
                    )}
                  </div>

                  {match.winner && (
                    <div className="match-winner">
                      <Trophy size={16} />
                      <span>Vainqueur: {match.winner.username}</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

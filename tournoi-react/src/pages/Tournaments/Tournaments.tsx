import { useEffect, useState } from 'react';
import { tournamentService } from '../../services/tournament.service';
import type { Tournament } from '../../services/tournament.service';
import TournamentCard from '../../components/TournamentCard/TournamentCard';
import './Tournaments.css';

const Tournaments = () => {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadTournaments();
  }, [filter]);

  const loadTournaments = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? { status: filter } : {};
      const data = await tournamentService.getAllTournaments(params);
      setTournaments(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading tournaments:', error);
      setTournaments([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tournaments-page">
      <div className="container">
        <div className="tournaments-header">
          <h1 className="gradient-text">Tournois</h1>
          <p>Découvrez et rejoignez les meilleurs tournois</p>
        </div>

        <div className="tournaments-filters">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tous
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

        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            <p>Chargement des tournois...</p>
          </div>
        ) : tournaments.length === 0 ? (
          <div className="empty-state">
            <p>Aucun tournoi trouvé</p>
          </div>
        ) : (
          <div className="tournaments-grid">
            {tournaments.map((tournament) => (
              <TournamentCard key={tournament._id} tournament={tournament} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Tournaments;

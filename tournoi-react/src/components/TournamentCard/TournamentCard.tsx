import './TournamentCard.css';
import { Calendar, Users, Trophy } from '../Icons';
import type { Tournament } from '../../services/tournament.service';
import { Link } from 'react-router-dom';

interface TournamentCardProps {
  tournament: Tournament;
}

const TournamentCard = ({ tournament }: TournamentCardProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'REGISTRATION_OPEN':
        return 'status-open';
      case 'IN_PROGRESS':
        return 'status-progress';
      case 'COMPLETED':
        return 'status-completed';
      default:
        return 'status-upcoming';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'REGISTRATION_OPEN':
        return 'Inscriptions ouvertes';
      case 'IN_PROGRESS':
        return 'En cours';
      case 'COMPLETED':
        return 'Terminé';
      case 'REGISTRATION_CLOSED':
        return 'Inscriptions fermées';
      default:
        return 'À venir';
    }
  };

  return (
    <Link to={`/tournaments/${tournament._id}`} className="tournament-card card-hover">
      <div className="tournament-banner">
        {tournament.banner ? (
          <img src={tournament.banner} alt={tournament.name} />
        ) : (
          <div className="tournament-banner-placeholder">
            <Trophy size={48} />
          </div>
        )}
        <div className={`tournament-status ${getStatusColor(tournament.status)}`}>
          {getStatusLabel(tournament.status)}
        </div>
      </div>

      <div className="tournament-content">
        <h3 className="tournament-title">{tournament.name}</h3>
        <p className="tournament-game">{tournament.game}</p>
        <p className="tournament-description">{tournament.description}</p>

        <div className="tournament-info">
          <div className="info-item">
            <Users size={16} />
            <span>{tournament.participants?.length || 0}/{tournament.maxParticipants}</span>
          </div>
          <div className="info-item">
            <Calendar size={16} />
            <span>{new Date(tournament.startDate).toLocaleDateString('fr-FR')}</span>
          </div>
          {tournament.prizePool && (
            <div className="info-item">
              <Trophy size={16} />
              <span>{tournament.prizePool}</span>
            </div>
          )}
        </div>
      </div>

      <div className="tournament-glow"></div>
    </Link>
  );
};

export default TournamentCard;

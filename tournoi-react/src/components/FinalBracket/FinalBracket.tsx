import React from 'react';
import './FinalBracket.css';

interface BracketMatch {
  _id: string;
  matchNumber: number;
  player1: {
    user: {
      _id: string;
      username: string;
      avatar?: string;
    } | null;
    score: number | null;
    isWinner: boolean;
  };
  player2: {
    user: {
      _id: string;
      username: string;
      avatar?: string;
    } | null;
    score: number | null;
    isWinner: boolean;
  };
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'LOCKED';
  phase: 'SEMIFINAL' | 'FINAL';
  completedAt?: string;
}

interface Bracket {
  round: string;
  matches: BracketMatch[];
}

interface FinalBracketProps {
  brackets: Bracket[];
  champions?: Array<{
    _id: string;
    username: string;
    avatar?: string;
  }>;
  tournamentName?: string;
}

const FinalBracket: React.FC<FinalBracketProps> = ({
  brackets,
  champions,
  tournamentName
}) => {
  const semifinals = brackets.find(b => b.round === 'SEMIFINAL')?.matches || [];
  const finals = brackets.find(b => b.round === 'FINAL')?.matches || [];

  const renderPlayer = (player: any, score: number | null, isWinner: boolean) => {
    if (!player || !player.user) {
      return (
        <div className="bracket-player pending-player">
          <div className="player-info">
            <div className="player-avatar-placeholder">?</div>
            <span className="player-name">TBD</span>
          </div>
          <div className="player-score">-</div>
        </div>
      );
    }

    return (
      <div className={`bracket-player ${isWinner ? 'winner-player' : ''}`}>
        <div className="player-info">
          {player.user.avatar ? (
            <img
              src={player.user.avatar}
              alt={player.user.username}
              className="player-avatar"
            />
          ) : (
            <div className="player-avatar-placeholder">
              {player.user.username[0].toUpperCase()}
            </div>
          )}
          <span className="player-name">{player.user.username}</span>
        </div>
        <div className="player-score">
          {score !== null ? score : '-'}
        </div>
      </div>
    );
  };

  return (
    <div className="final-bracket">
      <div className="bracket-header">
        <h2 className="bracket-title">
          Tournament Schedule
        </h2>
        {tournamentName && (
          <p className="tournament-subtitle">{tournamentName}</p>
        )}
      </div>

      {/* Champions Banner - Show when all finals are completed */}
      {champions && champions.length > 0 && (
        <div className="champions-banner">
          <h3 className="champions-title">Tournament Champions</h3>
          <div className="champions-grid">
            {champions.map((champion, index) => (
              <div key={champion._id} className="champion-card">
                {champion.avatar ? (
                  <img
                    src={champion.avatar}
                    alt={champion.username}
                    className="champion-avatar"
                  />
                ) : (
                  <div className="champion-avatar-placeholder">
                    {champion.username[0].toUpperCase()}
                  </div>
                )}
                <h4 className="champion-name">{champion.username}</h4>
                <p className="champion-label">Final {index + 1} Winner</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bracket-layout">
        {/* Left Side - Semi Finals 1 & 2 (Groups A vs B) */}
        <div className="bracket-section">
          <div className="group-label">Groups A vs B</div>
          <div className="semifinals-group">
            {semifinals.slice(0, 2).map((match, index) => (
              <div
                key={match._id}
                className={`bracket-match ${match.status.toLowerCase()}`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="match-header-small">
                  <span className="match-label">Match {match.matchNumber}</span>
                  <span className={`match-status-badge ${match.status.toLowerCase()}`}>
                    {match.status === 'COMPLETED' ? 'C' : 
                     match.status === 'LOCKED' ? 'L' : 'P'}
                  </span>
                </div>
                <div className="match-players">
                  {renderPlayer(match.player1, match.player1.score, match.player1.isWinner)}
                  <div className="vs-divider">VS</div>
                  {renderPlayer(match.player2, match.player2.score, match.player2.isWinner)}
                </div>
                {match.completedAt && (
                  <div className="match-time">
                    {new Date(match.completedAt).toLocaleString()}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Center - Finals */}
        <div className="bracket-section finals-section">
          <div className="group-label finals-label">Finals</div>
          <div className="finals-container">
            {finals.map((finalMatch, index) => (
              <div
                key={finalMatch._id}
                className={`bracket-match final-match ${finalMatch.status.toLowerCase()}`}
                style={{ animationDelay: `${(index + 4) * 100}ms` }}
              >
                <div className="match-header-small">
                  <span className="match-label final-label">
                    FINAL {finalMatch.matchNumber}
                  </span>
                  <span className={`match-status-badge ${finalMatch.status.toLowerCase()}`}>
                    {finalMatch.status === 'COMPLETED' ? 'Champion' : 
                     finalMatch.status === 'LOCKED' ? 'L' : 'P'}
                  </span>
                </div>
                <div className="match-players">
                  {renderPlayer(finalMatch.player1, finalMatch.player1.score, finalMatch.player1.isWinner)}
                  <div className="vs-divider championship">VS</div>
                  {renderPlayer(finalMatch.player2, finalMatch.player2.score, finalMatch.player2.isWinner)}
                </div>
                {finalMatch.completedAt && (
                  <div className="match-time">
                    {new Date(finalMatch.completedAt).toLocaleString()}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Side - Semi Finals 3 & 4 (Groups C vs D) */}
        <div className="bracket-section">
          <div className="group-label">Groups C vs D</div>
          <div className="semifinals-group">
            {semifinals.slice(2, 4).map((match, index) => (
              <div
                key={match._id}
                className={`bracket-match ${match.status.toLowerCase()}`}
                style={{ animationDelay: `${(index + 2) * 100}ms` }}
              >
                <div className="match-header-small">
                  <span className="match-label">Match {match.matchNumber}</span>
                  <span className={`match-status-badge ${match.status.toLowerCase()}`}>
                    {match.status === 'COMPLETED' ? 'C' : 
                     match.status === 'LOCKED' ? 'L' : 'P'}
                  </span>
                </div>
                <div className="match-players">
                  {renderPlayer(match.player1, match.player1.score, match.player1.isWinner)}
                  <div className="vs-divider">VS</div>
                  {renderPlayer(match.player2, match.player2.score, match.player2.isWinner)}
                </div>
                {match.completedAt && (
                  <div className="match-time">
                    {new Date(match.completedAt).toLocaleString()}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="bracket-legend">
        <div className="legend-item">
          <span className="legend-icon status-pending">P</span>
          <span>Pending</span>
        </div>
        <div className="legend-item">
          <span className="legend-icon status-locked">L</span>
          <span>Locked</span>
        </div>
        <div className="legend-item">
          <span className="legend-icon status-completed">C</span>
          <span>Completed</span>
        </div>
        <div className="legend-item">
          <span className="legend-icon status-final">F</span>
          <span>Final</span>
        </div>
      </div>

      {brackets.length === 0 && (
        <div className="empty-state">
          <p>Final phase not yet generated.</p>
          <p className="empty-subtitle">Complete all group stages first.</p>
        </div>
      )}
    </div>
  );
};

export default FinalBracket;

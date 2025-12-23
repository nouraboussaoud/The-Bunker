import React from 'react';
import './FlashscoreLeaderboard.css';

interface LeaderboardEntry {
  player: {
    _id: string;
    username: string;
    avatar?: string;
    email?: string;
  };
  position: number;
  MJ: number;  // Matches Played
  V: number;   // Wins
  N: number;   // Draws
  D: number;   // Losses
  BP: number;  // Goals For
  BC: number;  // Goals Against
  Diff: number; // Goal Difference
  PTS: number; // Points
}

interface FlashscoreLeaderboardProps {
  groupName: string;
  leaderboard: LeaderboardEntry[];
  winner?: {
    _id: string;
    username: string;
    avatar?: string;
  };
  status?: string;
}

const FlashscoreLeaderboard: React.FC<FlashscoreLeaderboardProps> = ({
  groupName,
  leaderboard,
  winner,
  status
}) => {
  return (
    <div className="flashscore-leaderboard">
      <div className="leaderboard-header">
        <h2 className="group-title">{groupName}</h2>
        {status && (
          <span className={`status-badge status-${status.toLowerCase()}`}>
            {status}
          </span>
        )}
      </div>

      {winner && (
        <div className="winner-banner">
          <div className="trophy-icon">1st</div>
          <span className="winner-label">Group Winner:</span>
          <span className="winner-name">{winner.username}</span>
        </div>
      )}

      <div className="table-container">
        <table className="flashscore-table">
          <thead>
            <tr>
              <th className="col-pos">#</th>
              <th className="col-player">Player</th>
              <th className="col-stat" title="Matches Played">MJ</th>
              <th className="col-stat" title="Wins">V</th>
              <th className="col-stat" title="Draws">N</th>
              <th className="col-stat" title="Losses">D</th>
              <th className="col-stat" title="Goals For">BP</th>
              <th className="col-stat" title="Goals Against">BC</th>
              <th className="col-stat highlight" title="Goal Difference">Diff</th>
              <th className="col-pts highlight" title="Points">PTS</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((entry, index) => (
              <tr
                key={entry.player._id}
                className={`table-row ${entry.position === 1 ? 'winner-row' : ''}`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <td className="col-pos">
                  <span className={`position-badge ${entry.position === 1 ? 'pos-first' : ''}`}>
                    {entry.position}
                  </span>
                </td>
                <td className="col-player">
                  <div className="player-info">
                    {entry.player.avatar ? (
                      <img
                        src={entry.player.avatar}
                        alt={entry.player.username}
                        className="player-avatar"
                      />
                    ) : (
                      <div className="player-avatar-placeholder">
                        {entry.player.username[0].toUpperCase()}
                      </div>
                    )}
                    <span className="player-name">{entry.player.username}</span>
                  </div>
                </td>
                <td className="col-stat">{entry.MJ}</td>
                <td className="col-stat win-stat">{entry.V}</td>
                <td className="col-stat draw-stat">{entry.N}</td>
                <td className="col-stat loss-stat">{entry.D}</td>
                <td className="col-stat">{entry.BP}</td>
                <td className="col-stat">{entry.BC}</td>
                <td className={`col-stat highlight ${entry.Diff > 0 ? 'positive' : entry.Diff < 0 ? 'negative' : ''}`}>
                  {entry.Diff > 0 ? '+' : ''}{entry.Diff}
                </td>
                <td className="col-pts highlight">
                  <span className="points-value">{entry.PTS}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {leaderboard.length === 0 && (
        <div className="empty-state">
          <p>No leaderboard data available yet.</p>
          <p className="empty-subtitle">Matches need to be completed first.</p>
        </div>
      )}
    </div>
  );
};

export default FlashscoreLeaderboard;

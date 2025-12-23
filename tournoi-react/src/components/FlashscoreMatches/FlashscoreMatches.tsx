import React, { useState } from 'react';
import './FlashscoreMatches.css';

interface Match {
  _id: string;
  matchNumber: number;
  player1: {
    user: {
      _id: string;
      username: string;
      avatar?: string;
    };
    score: number | null;
    isWinner: boolean;
  };
  player2: {
    user: {
      _id: string;
      username: string;
      avatar?: string;
    };
    score: number | null;
    isWinner: boolean;
  };
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  phase: 'GROUP_STAGE' | 'SEMIFINAL' | 'FINAL';
  scheduledTime?: string;
  completedAt?: string;
}

interface FlashscoreMatchesProps {
  matches: Match[];
  groupName?: string;
  isAdmin?: boolean;
  onScoreUpdate?: (matchId: string, score1: number, score2: number) => Promise<void>;
}

const FlashscoreMatches: React.FC<FlashscoreMatchesProps> = ({
  matches,
  groupName,
  isAdmin = false,
  onScoreUpdate
}) => {
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [score1, setScore1] = useState<number>(0);
  const [score2, setScore2] = useState<number>(0);
  const [updating, setUpdating] = useState(false);

  const handleEditClick = (match: Match) => {
    setEditingMatchId(match._id);
    setScore1(match.player1.score || 0);
    setScore2(match.player2.score || 0);
  };

  const handleSaveScore = async (matchId: string) => {
    if (!onScoreUpdate) return;
    
    setUpdating(true);
    try {
      await onScoreUpdate(matchId, score1, score2);
      setEditingMatchId(null);
    } catch (error) {
      console.error('Error updating score:', error);
    } finally {
      setUpdating(false);
    }
  };

  const handleCancel = () => {
    setEditingMatchId(null);
    setScore1(0);
    setScore2(0);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'C';
      case 'IN_PROGRESS':
        return '⏱';
      case 'CANCELLED':
        return '✗';
      default:
        return '○';
    }
  };

  const getPhaseLabel = (phase: string) => {
    switch (phase) {
      case 'SEMIFINAL':
        return 'Semi-Final';
      case 'FINAL':
        return 'Final';
      default:
        return 'Group Stage';
    }
  };

  return (
    <div className="flashscore-matches">
      {groupName && (
        <div className="matches-header">
          <h3 className="matches-title">{groupName} - Matches</h3>
        </div>
      )}

      <div className="matches-container">
        {matches.map((match, index) => (
          <div
            key={match._id}
            className={`match-card ${match.status.toLowerCase()}`}
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="match-info">
              <span className="match-number">#{match.matchNumber}</span>
              <span className={`match-status status-${match.status.toLowerCase()}`}>
                {getStatusIcon(match.status)} {match.status}
              </span>
              <span className="match-phase">{getPhaseLabel(match.phase)}</span>
            </div>

            <div className="match-content">
              {/* Player 1 */}
              <div className={`player-section ${match.player1.isWinner ? 'winner' : ''}`}>
                <div className="player-identity">
                  {match.player1.user.avatar ? (
                    <img
                      src={match.player1.user.avatar}
                      alt={match.player1.user.username}
                      className="player-avatar"
                    />
                  ) : (
                    <div className="player-avatar-placeholder">
                      {match.player1.user.username[0].toUpperCase()}
                    </div>
                  )}
                  <span className="player-username">{match.player1.user.username}</span>
                </div>
                
                {editingMatchId === match._id && isAdmin ? (
                  <input
                    type="number"
                    min="0"
                    value={score1}
                    onChange={(e) => setScore1(parseInt(e.target.value) || 0)}
                    className="score-input"
                  />
                ) : (
                  <div className="score-display">
                    {match.player1.score !== null ? match.player1.score : '-'}
                  </div>
                )}
              </div>

              {/* VS Separator */}
              <div className="vs-separator">
                <span className="vs-text">VS</span>
              </div>

              {/* Player 2 */}
              <div className={`player-section ${match.player2.isWinner ? 'winner' : ''}`}>
                {editingMatchId === match._id && isAdmin ? (
                  <input
                    type="number"
                    min="0"
                    value={score2}
                    onChange={(e) => setScore2(parseInt(e.target.value) || 0)}
                    className="score-input"
                  />
                ) : (
                  <div className="score-display">
                    {match.player2.score !== null ? match.player2.score : '-'}
                  </div>
                )}
                
                <div className="player-identity">
                  {match.player2.user.avatar ? (
                    <img
                      src={match.player2.user.avatar}
                      alt={match.player2.user.username}
                      className="player-avatar"
                    />
                  ) : (
                    <div className="player-avatar-placeholder">
                      {match.player2.user.username[0].toUpperCase()}
                    </div>
                  )}
                  <span className="player-username">{match.player2.user.username}</span>
                </div>
              </div>
            </div>

            {/* Admin Actions */}
            {isAdmin && match.status !== 'CANCELLED' && (
              <div className="match-actions">
                {editingMatchId === match._id ? (
                  <>
                    <button
                      className="action-btn save-btn"
                      onClick={() => handleSaveScore(match._id)}
                      disabled={updating}
                    >
                      {updating ? 'Saving...' : 'Save Score'}
                    </button>
                    <button
                      className="action-btn cancel-btn"
                      onClick={handleCancel}
                      disabled={updating}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    className="action-btn edit-btn"
                    onClick={() => handleEditClick(match)}
                  >
                    {match.status === 'COMPLETED' ? 'Edit Score' : 'Enter Score'}
                  </button>
                )}
              </div>
            )}

            {/* Match Time */}
            {match.completedAt && (
              <div className="match-time">
                Completed: {new Date(match.completedAt).toLocaleString()}
              </div>
            )}
          </div>
        ))}
      </div>

      {matches.length === 0 && (
        <div className="empty-state">
          <p>No matches available yet.</p>
          <p className="empty-subtitle">Matches will be generated after group creation.</p>
        </div>
      )}
    </div>
  );
};

export default FlashscoreMatches;

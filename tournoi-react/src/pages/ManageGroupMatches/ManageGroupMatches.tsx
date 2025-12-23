import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trophy, Users, Target, ArrowLeft, X } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import toast from 'react-hot-toast';
import api from '../../services/api';
import './ManageGroupMatches.css';

interface Player {
  _id: string;
  username: string;
}

interface MatchPlayer {
  user: Player;
  score: number | null;
  isWinner: boolean;
}

interface Match {
  _id: string;
  player1: MatchPlayer;
  player2: MatchPlayer;
  round: number;
  status: 'PENDING' | 'COMPLETED';
}

interface LeaderboardEntry {
  player: Player;
  MJ: number;  // Matches Played
  V: number;   // Wins
  N: number;   // Draws
  D: number;   // Losses
  BP: number;  // Goals For
  BC: number;  // Goals Against
  Diff: number; // Goal Difference
  PTS: number; // Points
}

interface Group {
  _id: string;
  groupName: string;
  tournament: string;
  players: Player[];
  matches: Match[];
  leaderboard: LeaderboardEntry[];
  currentRound: number;
  totalRounds: number;
  activePlayers: Player[];
  winner: Player | null;
  status: string;
}

function ManageGroupMatches() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [matchesGenerated, setMatchesGenerated] = useState(false);
  const [generatingMatches, setGeneratingMatches] = useState(false);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [scoreP1, setScoreP1] = useState('');
  const [scoreP2, setScoreP2] = useState('');

  useEffect(() => {
    setMatchesGenerated(false); // Reset when changing groups
    fetchGroupData();
  }, [groupId]);

  useEffect(() => {
    // Auto-generate matches if none exist and not already attempted
    if (group && !matchesGenerated) {
      const currentRound = group.currentRound || 1;
      const currentRoundMatches = group.matches.filter(m => m.round === currentRound);
      
      if (currentRoundMatches.length === 0 && group.players.length > 0) {
        generateMatches();
      }
    }
  }, [group?.currentRound]); // Only trigger when round changes

  const fetchGroupData = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/groups/${groupId}`);
      const groupData = response.data.data;
      console.log('Group data loaded:', groupData);
      console.log('Sample match:', groupData.matches?.[0]);
      setGroup(groupData);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Erreur lors du chargement du groupe');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const generateMatches = async () => {
    if (matchesGenerated || generatingMatches) return; // Prevent multiple calls
    
    try {
      setGeneratingMatches(true);
      setMatchesGenerated(true);
      await api.post(`/groups/${groupId}/matches/generate`);
      await fetchGroupData();
    } catch (error: any) {
      setMatchesGenerated(false); // Reset on error
      if (error.response?.data?.message !== 'Matches already generated for this round') {
        toast.error(error.response?.data?.message || 'Erreur lors de la génération des matchs');
      }
    } finally {
      setGeneratingMatches(false);
    }
  };



  const openScoreModal = (match: Match) => {
    // Only open modal if match is not completed
    if (match.status === 'COMPLETED') {
      return;
    }
    setSelectedMatch(match);
    setScoreP1(match.player1.score?.toString() || '');
    setScoreP2(match.player2.score?.toString() || '');
    setShowMatchModal(true);
  };

  const closeModal = () => {
    setShowMatchModal(false);
    setSelectedMatch(null);
    setScoreP1('');
    setScoreP2('');
  };

  const submitScore = async () => {
    if (!selectedMatch) return;

    // Convert to numbers, treating empty strings as 0
    const p1Score = scoreP1 === '' ? 0 : parseInt(scoreP1, 10);
    const p2Score = scoreP2 === '' ? 0 : parseInt(scoreP2, 10);

    console.log('Frontend submitting scores:', { 
      original: { scoreP1, scoreP2 },
      converted: { p1Score, p2Score },
      types: { p1Score: typeof p1Score, p2Score: typeof p2Score }
    });

    // Validate: must be valid numbers >= 0
    if (isNaN(p1Score) || isNaN(p2Score)) {
      toast.error('Veuillez entrer des nombres valides');
      return;
    }

    if (p1Score < 0 || p2Score < 0) {
      toast.error('Les scores ne peuvent pas être négatifs');
      return;
    }

    try {
      const payload = {
        score1: p1Score,
        score2: p2Score
      };
      console.log('Sending payload to backend:', payload);
      
      await api.put(`/matches/${selectedMatch._id}/score`, payload);
      toast.success('Score enregistré avec succès!');
      closeModal();
      await fetchGroupData();
      
      // Check if round is complete and advance if needed
      await checkRoundCompletion();
    } catch (error: any) {
      console.error('Error submitting score:', error.response?.data || error);
      toast.error(error.response?.data?.message || 'Erreur lors de l\'enregistrement du score');
    }
  };

  const checkRoundCompletion = async () => {
    if (!group?.tournament) return;
    
    try {
      // Check if ALL groups in the tournament have completed their rounds
      const response = await api.post(`/tournaments/${group.tournament}/advance-round`);
      
      if (response.data.success) {
        toast.success(response.data.message);
        // Reload group data to show new matches
        await fetchGroupData();
      } else {
        // Not all groups completed yet
        const groupsStatus = response.data.data?.groupsStatus || [];
        const incomplete = groupsStatus.filter((g: any) => !g.completed);
        
        if (incomplete.length > 0) {
          toast(`En attente: ${incomplete.length} groupe(s) doivent terminer leurs matchs`, {
            duration: 3000
          });
        }
      }
    } catch (error: any) {
      console.error('Error checking round:', error);
      // Don't show error toast, just log it
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="manage-group-matches loading">
          <div className="loading-spinner">
            <div className="spinner-ring"></div>
            <Trophy className="spinner-icon" size={32} />
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!group) return null;

  const sortedLeaderboard = [...(group.leaderboard || [])].sort((a, b) => {
    if (b.PTS !== a.PTS) return b.PTS - a.PTS;
    return b.Diff - a.Diff;
  });

  const currentRound = group.currentRound || 1;
  const currentRoundMatches = group.matches.filter(m => m.round === currentRound);
  
  // Determine round name based on active players
  let roundName = `Tour ${currentRound}`;
  if (group.activePlayers) {
    if (group.activePlayers.length === 2) {
      roundName = 'FINALE';
    } else if (group.activePlayers.length === 4) {
      roundName = 'DEMI-FINALE';
    }
  }

  return (
    <AdminLayout>
      <div className="manage-group-matches">
        <div className="page-header-mgm">
          <button onClick={() => navigate(-1)} className="btn-back-mgm">
            <ArrowLeft size={20} />
            Retour
          </button>
          <div className="header-title-mgm">
            <h1>
              <Target size={28} />
              {group.groupName}
            </h1>
            <div className="group-status-badge">{group.status || 'IN_PROGRESS'}</div>
          </div>
        </div>

        <div className="round-indicator-mgm">
          <span className="round-name">{roundName}</span>
          {group.activePlayers && group.activePlayers.length > 0 && (
            <span className="active-players">{group.activePlayers.length} joueurs actifs</span>
          )}
        </div>

      {/* Winner Banner */}
      {group.winner && (
        <div className="winner-banner-mgm">
          <Trophy size={48} />
          <div className="winner-info-mgm">
            <h2>Champion du Groupe</h2>
            <p className="winner-name-mgm">{group.winner.username}</p>
          </div>
        </div>
      )}

      <div className="mgm-layout">
        {/* Leaderboard Section - Sidebar */}
        <div className="mgm-sidebar">
          <div className="mgm-card-sidebar">
            <div className="mgm-card-header-sidebar">
              <h2>
                <Trophy size={22} />
                Classement
              </h2>
            </div>
            {sortedLeaderboard.length > 0 ? (
              <div className="leaderboard-compact">
                {sortedLeaderboard.map((entry, idx) => (
                  <div key={entry.player._id} className="leaderboard-item-compact">
                    <div className="player-rank-compact">#{idx + 1}</div>
                    <div className="player-details-compact">
                      <div className="player-name-compact">
                        <Users size={14} />
                        {entry.player.username}
                      </div>
                      <div className="player-stats-compact">
                        <span>MJ: {entry.MJ}</span>
                        <span className="pts-highlight">{entry.PTS} pts</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state-sidebar">
                <p>Aucun classement</p>
              </div>
            )}
          </div>
        </div>

        {/* Matches Section - Main Content */}
        <div className="mgm-main">
          <div className="mgm-card-main">
            <div className="mgm-card-header-main">
              <h2>
                <Target size={24} />
                Matchs - {roundName}
              </h2>
            </div>
            {currentRoundMatches && currentRoundMatches.length > 0 ? (
              <div className="matches-grid-mgm">
                {currentRoundMatches.map((match) => {
                  const player1Name = match.player1?.user?.username || 'Joueur 1';
                  const player2Name = match.player2?.user?.username || 'Joueur 2';
                  
                  return (
                    <div 
                      key={match._id} 
                      className={`match-card-mgm ${match.status === 'COMPLETED' ? 'completed' : 'pending'}`}
                      onClick={() => match.status !== 'COMPLETED' && openScoreModal(match)}
                      style={{ cursor: match.status === 'COMPLETED' ? 'default' : 'pointer' }}
                    >
                      {match.status === 'COMPLETED' ? (
                        <>
                          <div className="match-players-top">
                            <div className="match-player">
                              <Users size={16} />
                              <span>{player1Name}</span>
                            </div>
                            <span className="vs-text">VS</span>
                            <div className="match-player">
                              <Users size={16} />
                              <span>{player2Name}</span>
                            </div>
                          </div>
                          <div className="match-score-display">
                            <span className="score">{match.player1.score} - {match.player2.score}</span>
                            <span className="status-badge completed">Terminé</span>
                          </div>
                        </>
                      ) : (
                        <div className="match-pending-content">
                          <div className="pending-players-names">
                            <span className="player-name">{player1Name}</span>
                            <span className="vs-small">VS</span>
                            <span className="player-name">{player2Name}</span>
                          </div>
                          <span className="status-badge pending">Cliquez pour entrer le score</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state-mgm">
                <Target size={48} />
                <p>Génération des matchs en cours...</p>
                <p className="empty-subtitle">Les matchs seront créés automatiquement</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Score Modal */}
      {showMatchModal && selectedMatch && (
        <div className="modal-overlay-mgm" onClick={closeModal}>
          <div className="modal-content-mgm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-mgm">
              <h3>Entrer le Score</h3>
              <button onClick={closeModal} className="btn-close-modal">
                <X size={20} />
              </button>
            </div>
            <div className="modal-body-mgm">
              <div className="score-input-row">
                <div className="score-input-group">
                  <label>{selectedMatch.player1?.user?.username || 'Joueur 1'}</label>
                  <input
                    type="number"
                    min="0"
                    value={scoreP1}
                    onChange={(e) => setScoreP1(e.target.value)}
                    placeholder="0"
                    autoFocus
                  />
                </div>
                <span className="score-separator">-</span>
                <div className="score-input-group">
                  <label>{selectedMatch.player2?.user?.username || 'Joueur 2'}</label>
                  <input
                    type="number"
                    min="0"
                    value={scoreP2}
                    onChange={(e) => setScoreP2(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer-mgm">
              <button onClick={closeModal} className="btn-cancel-mgm">
                Annuler
              </button>
              <button onClick={submitScore} className="btn-submit-mgm">
                <Trophy size={18} />
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
    </AdminLayout>
  );
}

export default ManageGroupMatches;

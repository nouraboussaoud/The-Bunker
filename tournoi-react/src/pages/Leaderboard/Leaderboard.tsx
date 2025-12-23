import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Award, Trophy, Target, TrendingUp } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import { userService } from '../../services/user.service';
import toast from 'react-hot-toast';
import './Leaderboard.css';

export default function Leaderboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    try {
      const data = await userService.getAllUsers();
      
      // Sort users by points (descending)
      const sortedUsers = Array.isArray(data) 
        ? data.sort((a: any, b: any) => {
            const pointsA = a.stats?.points || 0;
            const pointsB = b.stats?.points || 0;
            return pointsB - pointsA;
          })
        : [];
      
      setUsers(sortedUsers);
    } catch (error) {
      console.error('Error loading leaderboard:', error);
      toast.error('Erreur lors du chargement du classement');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  const getRankClass = (rank: number) => {
    if (rank === 1) return 'gold';
    if (rank === 2) return 'silver';
    if (rank === 3) return 'bronze';
    return '';
  };

  if (loading) {
    const content = (
      <div className="leaderboard loading">
        <div className="spinner"></div>
      </div>
    );
    return isAdminRoute ? <AdminLayout>{content}</AdminLayout> : <div className="container">{content}</div>;
  }

  const content = (
    <div className="leaderboard">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="gradient-text">Classement Général</h1>
            <p>Classement des joueurs par points</p>
          </div>
        </div>

          {/* Top 3 Podium */}
          {users.length >= 3 && (
            <div className="podium">
              {/* Second Place */}
              <div className="podium-item second">
                <div className="podium-rank">🥈</div>
                <div className="podium-avatar">
                  <Award size={32} />
                </div>
                <div className="podium-name">{users[1].username}</div>
                <div className="podium-points">{users[1].stats?.points || 0} pts</div>
                <div className="podium-base">2</div>
              </div>

              {/* First Place */}
              <div className="podium-item first">
                <div className="podium-rank">🥇</div>
                <div className="podium-avatar">
                  <Trophy size={40} />
                </div>
                <div className="podium-name">{users[0].username}</div>
                <div className="podium-points">{users[0].stats?.points || 0} pts</div>
                <div className="podium-base">1</div>
              </div>

              {/* Third Place */}
              <div className="podium-item third">
                <div className="podium-rank">🥉</div>
                <div className="podium-avatar">
                  <Award size={32} />
                </div>
                <div className="podium-name">{users[2].username}</div>
                <div className="podium-points">{users[2].stats?.points || 0} pts</div>
                <div className="podium-base">3</div>
              </div>
            </div>
          )}

          {/* Leaderboard Table */}
          <div className="leaderboard-table">
            <table>
              <thead>
                <tr>
                  <th>Rang</th>
                  <th>Joueur</th>
                  <th>Points</th>
                  <th>Victoires</th>
                  <th>Matchs</th>
                  <th>Ratio</th>
                  <th>Tournois</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      <Award size={48} />
                      <p>Aucun joueur trouvé</p>
                    </td>
                  </tr>
                ) : (
                  users.map((user, index) => {
                    const rank = index + 1;
                    const matchesPlayed = user.stats?.matchesPlayed || 0;
                    const matchesWon = user.stats?.matchesWon || 0;
                    const winRate = matchesPlayed > 0 
                      ? ((matchesWon / matchesPlayed) * 100).toFixed(0)
                      : 0;

                    return (
                      <tr key={user._id} className={getRankClass(rank)}>
                        <td>
                          <div className={`rank-badge ${getRankClass(rank)}`}>
                            {getRankBadge(rank)}
                          </div>
                        </td>
                        <td>
                          <div className="player-info">
                            <div className="player-avatar">
                              <Award size={24} />
                            </div>
                            <div>
                              <div className="player-name">{user.username}</div>
                              <div className="player-email">{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="points-cell">
                            <TrendingUp size={16} />
                            <span className="points-value">{user.stats?.points || 0}</span>
                          </div>
                        </td>
                        <td>
                          <div className="stat-cell">
                            <Trophy size={16} />
                            <span>{user.stats?.tournamentsWon || 0}</span>
                          </div>
                        </td>
                        <td>
                          <div className="stat-cell">
                            <Target size={16} />
                            <span>{matchesPlayed}</span>
                          </div>
                        </td>
                        <td>
                          <div className="ratio-cell">
                            <div className="ratio-bar">
                              <div 
                                className="ratio-fill" 
                                style={{ width: `${winRate}%` }}
                              ></div>
                            </div>
                            <span className="ratio-text">{winRate}%</span>
                          </div>
                        </td>
                        <td>
                          <span className="tournaments-count">
                            {user.stats?.tournamentsPlayed || 0}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
  );

  return isAdminRoute ? <AdminLayout>{content}</AdminLayout> : content;
}

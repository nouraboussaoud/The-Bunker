import api from './api';

export interface GroupLeaderboardEntry {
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

export interface Group {
  _id: string;
  groupName: string;
  tournament: string;
  players: any[];
  leaderboard: GroupLeaderboardEntry[];
  matches: any[];
  winner?: any;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
}

export const groupService = {
  async generateMatches(groupId: string) {
    const response = await api.post(`/groups/${groupId}/matches/generate`);
    return response.data;
  },

  async getLeaderboard(groupId: string) {
    const response = await api.get(`/groups/${groupId}/leaderboard`);
    return response.data;
  },

  async getWinner(groupId: string) {
    const response = await api.get(`/groups/${groupId}/winner`);
    return response.data;
  },
};

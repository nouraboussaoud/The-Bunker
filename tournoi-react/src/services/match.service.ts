import api from './api';

export const matchService = {
  async getAllMatches(params?: any) {
    const response = await api.get('/matches', { params });
    return response.data;
  },

  async getMatch(id: string) {
    const response = await api.get(`/matches/${id}`);
    return response.data;
  },

  async updateMatchScore(id: string, player1Score: number, player2Score: number) {
    const response = await api.put(`/matches/${id}/score`, { player1Score, player2Score });
    return response.data;
  },

  // New endpoint with score1/score2 format
  async updateMatchResult(id: string, score1: number, score2: number) {
    const response = await api.patch(`/matches/${id}/result`, { score1, score2 });
    return response.data;
  },

  async getGroupStandings(groupId: string) {
    const response = await api.get(`/admin/groups/${groupId}/standings`);
    return response.data;
  },
};

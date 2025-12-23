import api from './api';

export interface Tournament {
  _id: string;
  name: string;
  game: string;
  description: string;
  banner: string;
  format: string;
  maxParticipants: number;
  registrationStart: string;
  registrationEnd: string;
  startDate: string;
  endDate: string;
  status: string;
  prizePool: string;
  participants: any[];
  groups: any[];
  matches?: any[];
  brackets?: any[];
  winner?: any;
  createdBy: any;
  createdAt: string;
}

export const tournamentService = {
  async getAllTournaments(params?: any) {
    const response = await api.get('/tournaments', { params });
    return response.data.data || response.data;
  },

  async getTournamentById(id: string) {
    const response = await api.get(`/tournaments/${id}`);
    return response.data.data || response.data;
  },

  async createTournament(data: any) {
    const response = await api.post('/tournaments', data);
    return response.data;
  },

  async updateTournament(id: string, data: any) {
    const response = await api.put(`/tournaments/${id}`, data);
    return response.data;
  },

  async deleteTournament(id: string) {
    const response = await api.delete(`/tournaments/${id}`);
    return response.data;
  },

  async registerToTournament(id: string) {
    const response = await api.post(`/tournaments/${id}/register`);
    return response.data;
  },

  async unregisterFromTournament(id: string) {
    const response = await api.delete(`/tournaments/${id}/register`);
    return response.data;
  },

  async getLeaderboard(id: string) {
    const response = await api.get(`/tournaments/${id}/leaderboard`);
    return response.data;
  },

  async drawGroups(id: string, data: any) {
    const response = await api.post(`/tournaments/${id}/draw-groups`, data);
    return response.data;
  },

  // New tournament logic endpoints
  async generateGroups(id: string, playersPerGroup: number = 4) {
    const response = await api.post(`/tournaments/${id}/groups/generate`, { playersPerGroup });
    return response.data;
  },

  async generateFinalPhase(id: string) {
    const response = await api.post(`/tournaments/${id}/final-phase/generate`);
    return response.data;
  },

  async generateBracketFromGroups(id: string) {
    const response = await api.post(`/brackets/${id}/bracket/generate-from-groups`);
    return response.data;
  },

  async getChampion(id: string) {
    const response = await api.get(`/tournaments/${id}/champion`);
    return response.data;
  },

  async resetTournament(id: string, force: boolean = false) {
    const response = await api.post(`/tournaments/${id}/reset`, { force });
    return response.data;
  }
};

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tournamentService } from '../../services/tournament.service';
import { Trophy, Calendar, Target } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import toast from 'react-hot-toast';
import './CreateTournament.css';

export default function CreateTournament() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    game: '',
    format: 'GROUP_STAGE',
    maxParticipants: 16,
    startDate: '',
    endDate: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.name || !formData.game) {
      toast.error('Veuillez remplir le nom et le jeu');
      return;
    }

    if (!formData.startDate || !formData.endDate) {
      toast.error('Veuillez remplir les dates du tournoi');
      return;
    }

    // Validate dates
    const tournamentStart = new Date(formData.startDate);
    const tournamentEnd = new Date(formData.endDate);

    if (tournamentEnd <= tournamentStart) {
      toast.error('La date de fin du tournoi doit être après la date de début');
      return;
    }

    try {
      setLoading(true);
      console.log('Sending tournament data:', formData);
      await tournamentService.createTournament(formData);
      toast.success('Tournoi créé avec succès !');
      navigate('/admin/tournaments');
    } catch (error: any) {
      console.error('Error creating tournament:', error);
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Erreur lors de la création du tournoi';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="create-tournament">
        <div className="container">
          <div className="page-header">
            <h1 className="gradient-text">Créer un Tournoi</h1>
            <p>Configurez tous les paramètres de votre nouveau tournoi</p>
          </div>

        <form onSubmit={handleSubmit} className="tournament-form">
          {/* Basic Info */}
          <div className="form-section">
            <h2 className="section-title">
              <Trophy size={24} />
              Informations de base
            </h2>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="name">Nom du tournoi *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ex: Championnat FIFA 2024"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="game">Jeu *</label>
                <input
                  type="text"
                  id="game"
                  name="game"
                  value={formData.game}
                  onChange={handleChange}
                  placeholder="Ex: FIFA 24, Tekken 8, Mario Kart"
                  required
                />
              </div>
            </div>
          </div>

          {/* Tournament Settings */}
          <div className="form-section">
            <h2 className="section-title">
              <Target size={24} />
              Configuration
            </h2>
            
            <div className="form-group">
              <label htmlFor="maxParticipants">Nombre maximum de participants *</label>
              <input
                type="number"
                id="maxParticipants"
                name="maxParticipants"
                value={formData.maxParticipants}
                onChange={handleChange}
                min="4"
                max="128"
                required
              />
            </div>
          </div>

          {/* Dates */}
          <div className="form-section">
            <h2 className="section-title">
              <Calendar size={24} />
              Dates du tournoi
            </h2>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="startDate">Date de début *</label>
                <input
                  type="datetime-local"
                  id="startDate"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="endDate">Date de fin *</label>
                <input
                  type="datetime-local"
                  id="endDate"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="form-actions">
            <button 
              type="button" 
              className="btn-cancel"
              onClick={() => navigate('/admin')}
              disabled={loading}
            >
              Annuler
            </button>
            <button 
              type="submit" 
              className="btn-submit"
              disabled={loading}
            >
              {loading ? 'Création...' : 'Créer le tournoi'}
            </button>
          </div>
        </form>
      </div>
      </div>
    </AdminLayout>
  );
}

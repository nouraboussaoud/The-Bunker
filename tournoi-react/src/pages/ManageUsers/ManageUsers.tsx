import { useState, useEffect } from 'react';
import { Users, Trophy, Award, Target } from '../../components/Icons';
import AdminLayout from '../../components/AdminLayout/AdminLayout';
import { userService } from '../../services/user.service';
import toast from 'react-hot-toast';
import './ManageUsers.css';

export default function ManageUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [usersPerPage] = useState(10);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await userService.getAllUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Erreur lors du chargement des utilisateurs');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user => 
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination logic
  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="manage-users loading">
          <div className="spinner"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="manage-users">
        <div className="container">
          <div className="page-header">
            <div>
              <h1 className="gradient-text">Gestion des Utilisateurs</h1>
              <p>Gérez tous les utilisateurs de la plateforme</p>
            </div>
          </div>

        {/* Search Bar */}
        <div className="search-bar">
          <input
            type="text"
            placeholder="Rechercher par nom ou email..."
            value={searchTerm}
            onChange={handleSearchChange}
          />
          <span className="search-results">
            {filteredUsers.length} utilisateur{filteredUsers.length > 1 ? 's' : ''} trouvé{filteredUsers.length > 1 ? 's' : ''}
          </span>
        </div>

        {/* Users List */}
        <div className="users-list">
          {currentUsers.length === 0 ? (
            <div className="empty-state">
              <Users size={64} />
              <p>Aucun utilisateur trouvé</p>
            </div>
          ) : (
            <>
              <div className="users-table">
                <div className="table-header">
                  <div className="col-user">#</div>
                  <div className="col-user">Utilisateur</div>
                  <div className="col-role">Rôle</div>
                  <div className="col-stats">Tournois gagnés</div>
                  <div className="col-stats">Matchs joués</div>
                  <div className="col-stats">Points</div>
                  <div className="col-date">Inscrit le</div>
                </div>
                {currentUsers.map((user, index) => (
                  <div key={user._id} className="table-row">
                    <div className="col-user user-number">
                      {indexOfFirstUser + index + 1}
                    </div>
                    <div className="col-user user-identity">
                      <div className="user-avatar-small">
                        <Users size={20} />
                      </div>
                      <div className="user-details">
                        <span className="username">{user.username}</span>
                        <span className="email">{user.email}</span>
                      </div>
                    </div>
                    <div className="col-role">
                      <span className={`role-badge ${user.role.toLowerCase()}`}>
                        {user.role}
                      </span>
                    </div>
                    <div className="col-stats">
                      <Trophy size={16} />
                      {user.stats?.tournamentsWon || 0}
                    </div>
                    <div className="col-stats">
                      <Target size={16} />
                      {user.stats?.matchesPlayed || 0}
                    </div>
                    <div className="col-stats highlight">
                      <Award size={16} />
                      {user.stats?.points || 0}
                    </div>
                    <div className="col-date">
                      {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="pagination-btn"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Précédent
                  </button>
                  
                  <div className="pagination-numbers">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                      // Show first page, last page, current page, and pages around current
                      if (
                        pageNum === 1 ||
                        pageNum === totalPages ||
                        (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                      ) {
                        return (
                          <button
                            key={pageNum}
                            className={`pagination-number ${currentPage === pageNum ? 'active' : ''}`}
                            onClick={() => handlePageChange(pageNum)}
                          >
                            {pageNum}
                          </button>
                        );
                      } else if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                        return <span key={pageNum} className="pagination-ellipsis">...</span>;
                      }
                      return null;
                    })}
                  </div>

                  <button
                    className="pagination-btn"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Suivant
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      </div>
    </AdminLayout>
  );
}

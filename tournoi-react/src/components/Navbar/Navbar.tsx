import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Moon, Sun, User, LogOut, Trophy, Menu, X } from '../Icons';
import { useState } from 'react';
import NotificationPanel from '../NotificationPanel/NotificationPanel';
import './Navbar.css';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMenuOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="container navbar-content">
        <Link to="/" className="navbar-logo">
          <Trophy className="logo-icon" />
          <span className="logo-text gradient-text">THE BUNKER</span>
        </Link>

        <button className="menu-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? <X /> : <Menu />}
        </button>

        <div className={`navbar-menu ${isMenuOpen ? 'active' : ''}`}>
          <Link to="/tournaments" className="nav-link" onClick={() => setIsMenuOpen(false)}>
            Tournois
          </Link>
          <Link to="/leaderboard" className="nav-link" onClick={() => setIsMenuOpen(false)}>
            Classement
          </Link>

          {isAuthenticated ? (
            <>
              <Link 
                to={user?.role === 'ADMIN' ? '/admin' : '/dashboard'} 
                className="nav-link" 
                onClick={() => setIsMenuOpen(false)}
              >
                Dashboard
              </Link>
              {user?.role === 'ADMIN' && (
                <Link to="/admin/tournaments" className="nav-link admin-link" onClick={() => setIsMenuOpen(false)}>
                  Gestion
                </Link>
              )}
              <div className="navbar-actions">
                <button className="theme-toggle" onClick={toggleTheme}>
                  {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                </button>
                <NotificationPanel />
                <div className="user-menu">
                  <button className="user-button">
                    <div className="user-avatar-placeholder">
                      <User size={20} />
                    </div>
                    <span>{user?.username}</span>
                    {user?.role === 'ADMIN' && <span className="admin-badge">ADMIN</span>}
                  </button>
                  <div className="user-dropdown">
                    <Link to={user?.role === 'ADMIN' ? '/admin' : '/dashboard'} className="dropdown-item">
                      <User size={16} />
                      Dashboard
                    </Link>
                    <button onClick={handleLogout} className="dropdown-item">
                      <LogOut size={16} />
                      Déconnexion
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="navbar-actions">
              <button className="theme-toggle" onClick={toggleTheme}>
                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <Link to="/login" className="btn btn-secondary" onClick={() => setIsMenuOpen(false)}>
                Connexion
              </Link>
              <Link to="/register" className="btn btn-primary btn-glow" onClick={() => setIsMenuOpen(false)}>
                Inscription
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

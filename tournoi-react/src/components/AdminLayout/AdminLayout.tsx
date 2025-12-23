import { useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Trophy, Users, Target, Award, LogOut } from '../Icons';
import './AdminLayout.css';

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  const [sidebarOpen] = useState(true);

  const navItems = [
    { icon: Target, label: 'Dashboard', path: '/admin' },
    { icon: Trophy, label: 'Tournois', path: '/admin/tournaments' },
    { icon: Users, label: 'Utilisateurs', path: '/admin/users' },
    { icon: Award, label: 'Classement', path: '/admin/leaderboard' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="admin-logo">
          <h1>THE BUNKER</h1>
          <p>Admin Panel</p>
        </div>

        <nav className="admin-nav">
          <div className="nav-section">
            <div className="nav-section-title">Management</div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <div
                  key={item.path}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Account</div>
            <div className="nav-item" onClick={handleLogout}>
              <LogOut size={20} />
              <span>Déconnexion</span>
            </div>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className={`admin-main ${sidebarOpen ? '' : 'expanded'}`}>
        {/* Page Content */}
        {children}
      </main>
    </div>
  );
}

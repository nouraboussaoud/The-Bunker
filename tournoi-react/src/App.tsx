import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home/Home';
import Login from './pages/Login/Login';
import Register from './pages/Register/Register';
import Tournaments from './pages/Tournaments/Tournaments';
import TournamentDetail from './pages/TournamentDetail/TournamentDetail';
import UserDashboard from './pages/UserDashboard/UserDashboard';
import Profile from './pages/Profile/Profile';
import AdminDashboard from './pages/AdminDashboard/AdminDashboardNew';
import AdminTournamentDetail from './pages/AdminTournamentDetail/AdminTournamentDetail';
import GroupDraw from './pages/GroupDraw/GroupDraw';
import CreateTournament from './pages/CreateTournament/CreateTournament';
import ManageTournaments from './pages/ManageTournaments/ManageTournaments';
import ManageUsers from './pages/ManageUsers/ManageUsers';
import ManageMatches from './pages/ManageMatches/ManageMatches';
import ManageGroupMatches from './pages/ManageGroupMatches/ManageGroupMatches';
import ManageBracketMatches from './pages/ManageBracketMatches/ManageBracketMatches';
import Leaderboard from './pages/Leaderboard/Leaderboard';
import TournamentBracket from './pages/TournamentBracket/TournamentBracket';

function AppContent() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <div className="app">
      {!isAdminRoute && <Navbar />}
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/tournaments" element={<Tournaments />} />
          <Route path="/tournaments/:id" element={<TournamentDetail />} />
          <Route path="/tournaments/:id/bracket" element={<TournamentBracket />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          
          {/* Protected Routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <UserDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute requireAdmin={true}>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
                <Route 
                  path="/admin/tournaments" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <ManageTournaments />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/tournaments/create" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <CreateTournament />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/tournaments/:id" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <AdminTournamentDetail />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/tournaments/:id/draw" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <GroupDraw />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/groups/:groupId/matches" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <ManageGroupMatches />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/tournaments/:id/bracket" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <TournamentBracket />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/tournaments/:id/bracket/manage" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <ManageBracketMatches />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/tournaments/:id/details" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <AdminTournamentDetail />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/users" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <ManageUsers />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/matches" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <ManageMatches />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/leaderboard" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <Leaderboard />
                    </ProtectedRoute>
                  } 
          />
        </Routes>
      </main>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--color-bg-elevated)',
            color: 'var(--color-text-primary)',
            border: '1px solid var(--color-border)',
          },
          success: {
            iconTheme: {
              primary: 'var(--color-accent)',
              secondary: 'var(--color-bg-elevated)',
            },
          },
          error: {
            iconTheme: {
              primary: 'var(--color-danger)',
              secondary: 'var(--color-bg-elevated)',
            },
          },
        }}
      />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppContent />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

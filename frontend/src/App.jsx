import { useState, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './components/LoginPage';
import TicketForm from './components/TicketForm';
import TicketList from './components/TicketList';
import StatsDashboard from './components/StatsDashboard';
import './App.css';

function AppShell() {
  const { user, loading, logout } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeView, setActiveView] = useState('dashboard');

  const handleTicketCreated = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  // ── Loading splash ──
  if (loading) {
    return (
      <div className="auth-page">
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <div className="spinner" style={{ width: 28, height: 28, borderTopColor: 'var(--accent-indigo)', borderColor: 'var(--border-color)', margin: '0 auto 1rem' }} />
          <p>Loading…</p>
        </div>
      </div>
    );
  }

  // ── Not authenticated → show login page ──
  if (!user) {
    return <LoginPage />;
  }

  // ── Authenticated → show main app ──
  return (
    <>
      <div className="mesh-bg">
        <div className="mesh-blob-3" />
      </div>

      <div className="app-layout">
        {/* ─── Sidebar ─── */}
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-icon">
              <span className="brand-icon-inner">⚡</span>
            </div>
            <div className="brand-text">
              <span className="brand-name">TicketFlow</span>
              <span className="brand-tag">AI-Powered</span>
            </div>
          </div>

          <nav className="sidebar-nav">
            <button
              className={`nav-item ${activeView === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveView('dashboard')}
            >
              <span className="nav-icon">📊</span>
              <span className="nav-label">Dashboard</span>
            </button>
            <button
              className={`nav-item ${activeView === 'tickets' ? 'active' : ''}`}
              onClick={() => setActiveView('tickets')}
            >
              <span className="nav-icon">📋</span>
              <span className="nav-label">Tickets</span>
            </button>
            <button
              className={`nav-item ${activeView === 'create' ? 'active' : ''}`}
              onClick={() => setActiveView('create')}
            >
              <span className="nav-icon">✨</span>
              <span className="nav-label">New Ticket</span>
            </button>
          </nav>

          <div className="sidebar-footer">
            {/* User info + logout */}
            <div className="user-info">
              <div className="user-avatar">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <div className="user-details">
                <span className="user-name">{user.username}</span>
                <button className="logout-btn" onClick={logout}>Sign out</button>
              </div>
            </div>
            <div className="system-status">
              <span className="status-dot" />
              <span className="status-text">System Online</span>
            </div>
            <div className="powered-badge">
              <span className="powered-icon">🧠</span>
              <span>OpenAI Integrated</span>
            </div>
          </div>
        </aside>

        {/* ─── Main Content ─── */}
        <main className="main-content">
          <header className="topbar">
            <div className="topbar-left">
              <h1 className="page-title">
                {activeView === 'dashboard' && '📊 Analytics Dashboard'}
                {activeView === 'tickets' && '📋 Ticket Management'}
                {activeView === 'create' && '✨ Create New Ticket'}
              </h1>
              <p className="page-subtitle">
                {activeView === 'dashboard' && 'Real-time insights into your support pipeline'}
                {activeView === 'tickets' && 'Browse, filter, and manage all support tickets'}
                {activeView === 'create' && 'Submit a new ticket with AI-powered classification'}
              </p>
            </div>
            <div className="topbar-right">
              <div className="live-indicator">
                <span className="live-dot" />
                <span>Live</span>
              </div>
            </div>
          </header>

          {activeView === 'dashboard' && (
            <div className="view-content animate-view">
              <StatsDashboard refreshKey={refreshKey} />
              <div className="section-divider">
                <span className="divider-text">Recent Activity</span>
              </div>
              <TicketList refreshKey={refreshKey} compact />
            </div>
          )}

          {activeView === 'tickets' && (
            <div className="view-content animate-view">
              <TicketList refreshKey={refreshKey} />
            </div>
          )}

          {activeView === 'create' && (
            <div className="view-content animate-view">
              <div className="create-layout">
                <div className="create-main">
                  <TicketForm onTicketCreated={() => {
                    handleTicketCreated();
                    setActiveView('tickets');
                  }} />
                </div>
                <div className="create-side">
                  <StatsDashboard refreshKey={refreshKey} mini />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

export default App;

import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Bookmark,
  Building2,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function AppShell({ title, subtitle, actions, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, firebaseUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const displayName = profile?.fullName || firebaseUser?.displayName || firebaseUser?.email || 'User';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleLogout = async () => {
    try {
      await logout();
      toast.info('You have been signed out.');
      navigate('/', { replace: true });
    } catch {
      toast.error('Could not sign out. Please try again.');
    }
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />
      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand flex items-center justify-between">
          <NavLink to="/dashboard" onClick={closeSidebar}>
            <Logo light size="md" />
          </NavLink>
          <button
            type="button"
            className="mobile-menu-btn btn btn-ghost btn-icon"
            style={{ color: '#cbd5e1' }}
            onClick={closeSidebar}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <NavLink to="/dashboard" end className="nav-link" onClick={closeSidebar}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          <div className="sidebar-section-label">Personal Support</div>
          <NavLink to="/personal/sectors" className="nav-link" onClick={closeSidebar}>
            <Compass size={18} />
            <span>Explore Companies</span>
          </NavLink>
          <NavLink to="/personal/saved" className="nav-link" onClick={closeSidebar}>
            <Bookmark size={18} />
            <span>Saved Websites</span>
          </NavLink>

          <div className="sidebar-section-label">Organization Support</div>
          <NavLink to="/organizations" end className="nav-link" onClick={closeSidebar}>
            <Building2 size={18} />
            <span>Organizations</span>
          </NavLink>
          <NavLink to="/organizations/new" className="nav-link" onClick={closeSidebar}>
            <Plus size={18} />
            <span>Create AI Agent</span>
          </NavLink>

          <div className="sidebar-section-label">Account</div>
          <NavLink to="/settings" className="nav-link" onClick={closeSidebar}>
            <Settings size={18} />
            <span>Profile & Language</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div
            className="flex items-center gap-3"
            style={{ padding: '8px 10px 12px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'var(--gradient-brand)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.82rem',
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  color: '#fff',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {displayName}
              </div>
              <div
                style={{
                  color: '#94a3b8',
                  fontSize: '0.75rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {profile?.preferredLanguage || 'English'}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="nav-link"
            style={{ marginTop: 8, color: '#fca5a5' }}
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="flex items-center gap-3" style={{ minWidth: 0 }}>
            <button
              type="button"
              className="mobile-menu-btn btn btn-ghost btn-icon"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h1
                style={{
                  fontSize: '1.15rem',
                  fontWeight: 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {title}
              </h1>
              {subtitle && (
                <p
                  className="text-xs text-muted"
                  style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}

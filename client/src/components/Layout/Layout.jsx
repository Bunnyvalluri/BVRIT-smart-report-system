import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { SECTIONS } from '../../config/sections';
import NotificationDrawer from './NotificationDrawer';
import api from '../../services/api';

const SECTION_NAV = [
  { key: 'faculty_achievements', label: 'Faculty Achievements', icon: '🏆', color: '#f59e0b' },
  { key: 'placements',           label: 'Placements',           icon: '💼', color: '#22c55e' },
  { key: 'mous',                 label: 'MoUs',                 icon: '🤝', color: '#fb923c' },
  { key: 'faculty_events',       label: 'Faculty Events',       icon: '📅', color: '#06b6d4' },
  { key: 'student_achievements', label: 'Student Achievem.',    icon: '🎓', color: '#3b82f6' },
  { key: 'hackathons',           label: 'Hackathons',           icon: '💻', color: '#a855f7' },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { unreadCount, onlineUsers } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeWeek, setActiveWeek] = useState(null);
  const navigate  = useNavigate();
  const location  = useLocation();

  useEffect(() => {
    api.get('/weeks').then(r => {
      const w = r.data.weeks?.find(w => w.status === 'active') || r.data.weeks?.[0];
      if (w) setActiveWeek(w);
    }).catch(() => {});
  }, []);

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const initial = user?.displayName?.charAt(0).toUpperCase() || '?';
  const roleLabel = user?.role?.charAt(0).toUpperCase() + (user?.role?.slice(1) || '');

  const formatWeekRange = (w) => {
    if (!w) return 'No active week';
    const s = new Date(w.startDate);
    const e = new Date(w.endDate);
    const fmt = d => d.toLocaleDateString('en-IN', { day:'numeric', month:'short' });
    return `${fmt(s)} – ${fmt(e)} ${s.getFullYear()}`;
  };

  return (
    <div className="app-layout">
      {/* ── SIDEBAR ── */}
      <aside className="sidebar">
        {/* Brand */}
        <div className="sidebar-brand" style={{ padding: '32px 24px 24px', border: 'none' }}>
          <div className="sidebar-logo" style={{ borderRadius: 12, boxShadow: '0 8px 16px rgba(99,102,241,0.4)', fontSize: '1.2rem' }}>
            🛸
          </div>
          <div style={{ marginLeft: 4 }}>
            <div className="brand-name" style={{ fontSize: '1.15rem', fontWeight: 900, letterSpacing: '-0.5px' }}>INSTITUTHUB</div>
            <div className="brand-sub" style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)' }}>Smart Systems v2.4</div>
          </div>
        </div>

        {/* Current week */}
        <div className="sidebar-week-card">
          <div className="wk-label">📅 Active Week</div>
          <div className="wk-val">{activeWeek ? `W${activeWeek.weekNumber} · ${formatWeekRange(activeWeek)}` : 'No active week'}</div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          <div className="nav-section-label">Overview</div>

          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">🎛️</span> Dashboard
          </NavLink>

          {(user?.role === 'admin' || user?.role === 'coordinator') && (
            <NavLink to="/report-preview" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📄</span> Report Preview
            </NavLink>
          )}
          {(user?.role === 'admin' || user?.role === 'coordinator') && (
            <NavLink to="/analytics" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📈</span> Analytics
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/weeks" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🗓️</span> Week Setup
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/users" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">👥</span> Users
            </NavLink>
          )}

          <div className="nav-section-label" style={{ marginTop: 10 }}>Sections</div>

          {SECTION_NAV.map(s => {
            const isActive = location.pathname === `/section/${s.key}`;
            return (
              <NavLink key={s.key} to={`/section/${s.key}`} className={`nav-item ${isActive ? 'active' : ''}`} style={{ transition: 'var(--t-spring)' }}>
                <span className="nav-icon" style={{ opacity: isActive ? 1 : 0.6 }}>{s.icon}</span>
                <span style={{ fontSize: '0.8rem', fontWeight: isActive ? 700 : 500 }}>{s.label}</span>
                {isActive && <div style={{ marginLeft: 'auto', width: 4, height: 4, borderRadius: '50%', background: s.color || 'white' }} />}
              </NavLink>
            );
          })}

          <div className="nav-section-label" style={{ marginTop: 10 }}>More Sections</div>
          {SECTIONS.filter(s => !SECTION_NAV.find(n => n.key === s.key)).map(s => (
            <NavLink key={s.key} to={`/section/${s.key}`} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">{s.icon}</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="sidebar-user">
          <div className="user-avatar-sidebar" style={{ background: `linear-gradient(135deg, #6366f1, #8b5cf6)` }}>
            {initial}
          </div>
          <div className="user-info-sidebar">
            <div className="user-name-sidebar">{user?.displayName || 'User'}</div>
            <div className="user-role-sidebar">{roleLabel} · {user?.department || 'Dept'}</div>
          </div>
          <button className="btn-logout" onClick={handleLogout} title="Logout">⏻</button>
        </div>
      </aside>

      {/* ── MAIN AREA ── */}
      <div className="main-content">
        {/* Topbar */}
        <div className="topbar">
          <div className="topbar-left">
            <div className="topbar-status-badge">
              <span className="topbar-status-dot" />
              Live · {onlineUsers} online
            </div>
          </div>
          <div className="topbar-right">
            <div className="topbar-status-badge" style={{ borderRadius: 12, border: '1px solid #f1f5f9', background: 'rgba(255,255,255,0.6)' }}>
              <span className="topbar-status-dot" style={{ background: '#10b981' }} />
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>SYSTEM ACTIVE · {onlineUsers}</span>
            </div>
            
            <button
              className="topbar-icon-btn"
              title="Notifications"
              onClick={() => setNotifOpen(true)}
              style={{ borderRadius: 12, border: 'none' }}
            >
              🔔
              {unreadCount > 0 && <span className="notif-dot" />}
            </button>
            <div className="topbar-user-chip" onClick={handleLogout} style={{ borderRadius: 14, padding: '4px 14px 4px 4px', border: 'none', background: 'transparent' }}>
              <div className="topbar-user-avatar" style={{ borderRadius: 10, width: 32, height: 32 }}>{initial}</div>
              <div style={{ display:'flex', flexDirection:'column' }}>
                <span className="topbar-user-name" style={{ fontSize: '0.8rem' }}>{user?.displayName?.split(' ')[0]}</span>
                <span style={{ fontSize: '0.62rem', color: '#94a3b8', fontWeight: 700 }}>{roleLabel}</span>
              </div>
            </div>
          </div>
        </div>

        <main>{children}</main>
      </div>

      <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
}

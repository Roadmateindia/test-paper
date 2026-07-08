import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: '📊', end: true },
  { to: '/admin/questions', label: 'Questions', icon: '❓' },
  { to: '/admin/bulk-upload', label: 'Bulk Upload', icon: '📥' },
  { to: '/admin/categories', label: 'Categories & Subjects', icon: '📚' },
  { to: '/admin/institutes', label: 'Institutes', icon: '🏫' },
  { to: '/admin/users', label: 'Users', icon: '👥' },
  { to: '/admin/tests', label: 'Test History', icon: '📝' },
  { to: '/admin/requests', label: 'User Requests', icon: '📬' },
  { to: '/admin/notifications', label: 'Notifications', icon: '📢' },
  { to: '/admin/promo-codes', label: 'Promo Codes', icon: '🎟️' },
  { to: '/admin/withdrawals', label: 'Withdrawals', icon: '💸' },
  { to: '/admin/market-papers', label: 'Market Papers', icon: '🛒' },
  { to: '/admin/referrals', label: 'Referrals & Live', icon: '🎁' },
];

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div style={styles.shell}>
      {/* Sidebar */}
      <aside style={{ ...styles.sidebar, width: collapsed ? 64 : 220 }}>
        <div style={styles.sidebarHeader}>
          {!collapsed && <span style={styles.logo}>Admin Panel</span>}
          <button style={styles.collapseBtn} onClick={() => setCollapsed(c => !c)}>
            {collapsed ? '→' : '←'}
          </button>
        </div>

        <nav style={styles.nav}>
          {NAV.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              style={({ isActive }) => ({
                ...styles.navItem,
                ...(isActive ? styles.navItemActive : {}),
              })}
              title={collapsed ? item.label : undefined}
            >
              <span style={styles.navIcon}>{item.icon}</span>
              {!collapsed && <span style={styles.navLabel}>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div style={styles.sidebarFooter}>
          {!collapsed && <div style={styles.adminName}>{user?.name || user?.mobile}</div>}
          <button style={styles.backBtn} onClick={() => navigate('/dashboard')} title="Back to app">
            🏠
          </button>
          <button style={styles.logoutBtn} onClick={handleLogout} title="Logout">
            🚪
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}

const styles = {
  shell: { display: 'flex', minHeight: '100vh', background: 'var(--bg)' },
  sidebar: {
    display: 'flex', flexDirection: 'column',
    background: 'var(--bg-card)', borderRight: '1px solid var(--border)',
    transition: 'width 0.2s', flexShrink: 0, position: 'sticky', top: 0, height: '100vh',
  },
  sidebarHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '20px 16px', borderBottom: '1px solid var(--border)', gap: 8,
  },
  logo: { fontWeight: 800, fontSize: 15, color: 'var(--primary-light)', whiteSpace: 'nowrap' },
  collapseBtn: {
    background: 'var(--bg-elevated)', border: '1px solid var(--border)',
    borderRadius: 6, color: 'var(--text-muted)', padding: '4px 8px',
    cursor: 'pointer', fontSize: 12, flexShrink: 0,
  },
  nav: { flex: 1, display: 'flex', flexDirection: 'column', padding: '12px 8px', gap: 4, overflowY: 'auto' },
  navItem: {
    display: 'flex', alignItems: 'center', gap: 10, padding: '10px 10px',
    borderRadius: 8, color: 'var(--text-muted)', textDecoration: 'none',
    fontSize: 14, fontWeight: 600, transition: 'all 0.15s', whiteSpace: 'nowrap',
  },
  navItemActive: { background: 'rgba(108,71,255,0.15)', color: 'var(--primary-light)' },
  navIcon: { fontSize: 16, flexShrink: 0 },
  navLabel: { overflow: 'hidden', textOverflow: 'ellipsis' },
  sidebarFooter: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '12px 12px', borderTop: '1px solid var(--border)',
  },
  adminName: { flex: 1, fontSize: 13, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  backBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, padding: 4 },
  logoutBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, padding: 4 },
  main: { flex: 1, overflowY: 'auto', padding: '32px', minWidth: 0 },
};

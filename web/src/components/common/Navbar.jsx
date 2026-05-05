import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <nav style={styles.nav}>
      <div style={styles.logo} onClick={() => navigate('/dashboard')}>
        📚 <span style={styles.logoText}>TestPrep</span>
      </div>
      <div style={styles.links}>
        <button
          className={`btn btn-sm ${pathname === '/dashboard' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => navigate('/dashboard')}
        >
          Dashboard
        </button>
        <button
          className={`btn btn-sm ${pathname === '/history' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => navigate('/history')}
        >
          History
        </button>
      </div>
      <div style={styles.user}>
        {isAdmin && (
          <button className="btn btn-sm btn-outline" onClick={() => navigate('/admin')} style={{ borderColor: '#6C47FF', color: '#8B6FFF' }}>
            ⚙️ Admin
          </button>
        )}
        <div style={styles.avatar}>{user?.name?.[0]?.toUpperCase() || '?'}</div>
        <span style={styles.userName}>{user?.name?.split(' ')[0]}</span>
        <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
}

const styles = {
  nav: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 24px', background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 50 },
  logo: { display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 18 },
  logoText: { fontFamily: 'Sora', fontWeight: 800 },
  links: { display: 'flex', gap: 4 },
  user: { display: 'flex', alignItems: 'center', gap: 10 },
  avatar: { width: 32, height: 32, borderRadius: '50%', background: '#6C47FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 },
  userName: { fontSize: 14, fontWeight: 600, color: '#8888AA' },
};

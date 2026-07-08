import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';
import { getNotifications, markAllNotificationsRead } from '../../utils/api';
import { useLang } from '../../contexts/LangContext';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { lang, setLang, t } = useLang();
  const [unread, setUnread] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    getNotifications()
      .then(({ data }) => { setUnread(data.unread_count); setNotifs(data.notifications.slice(0, 8)); })
      .catch(() => {});
  }, [pathname]);

  // Close mobile menu on route change
  useEffect(() => { setMenuOpen(false); }, [pathname]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  const handleNotifClick = async () => {
    setShowNotifs((v) => !v);
    setMenuOpen(false);
    if (unread > 0) {
      markAllNotificationsRead().then(() => setUnread(0)).catch(() => {});
    }
  };

  const goTo = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  const isActive = (path) => pathname.startsWith(path);

  const navLinks = [
    { label: t('nav_dashboard'), path: '/dashboard', exact: true },
    { label: t('nav_groups'), path: '/groups' },
    { label: t('nav_study_log'), path: '/study-log' },
    { label: t('nav_papers'), path: '/papers' },
    { label: t('nav_revision'), path: '/revision' },
    { label: t('nav_history'), path: '/history', exact: true },
    { label: t('nav_market'), path: '/market' },
    { label: t('nav_wallet'), path: '/wallet' },
    { label: '🎁 Refer', path: '/referral' },
  ];

  const isLinkActive = (link) => link.exact ? pathname === link.path : isActive(link.path);

  return (
    <nav style={styles.nav}>
      {/* Logo */}
      <div style={styles.logo} onClick={() => goTo('/dashboard')}>
        📚 <span style={styles.logoText}>TestPrep</span>
      </div>

      {/* Desktop nav links */}
      <div style={styles.links} className="desktop-only">
        {navLinks.map((link) => (
          <button
            key={link.path}
            className={`btn btn-sm ${isLinkActive(link) ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => goTo(link.path)}
          >
            {link.label}
          </button>
        ))}
      </div>

      {/* Desktop user controls */}
      <div style={styles.user} className="desktop-only">
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
          title={lang === 'en' ? 'Switch to Hindi' : 'Switch to English'}
          style={{ fontSize: 16, padding: '4px 8px' }}
        >
          {lang === 'en' ? '🇮🇳' : '🇬🇧'}
        </button>
        {isAdmin && (
          <button className="btn btn-sm btn-outline" onClick={() => goTo('/admin')} style={{ borderColor: '#6C47FF', color: '#8B6FFF' }}>⚙️ {t('nav_admin')}</button>
        )}
        <div style={{ position: 'relative' }}>
          <button className="btn btn-ghost btn-sm" onClick={handleNotifClick} style={{ position: 'relative', padding: '6px 10px' }}>
            🔔
            {unread > 0 && <span style={styles.badge}>{unread}</span>}
          </button>
          {showNotifs && <NotifPanel notifs={notifs} styles={styles} onClose={() => setShowNotifs(false)} />}
        </div>
        <div style={styles.avatar}>{user?.name?.[0]?.toUpperCase() || '?'}</div>
        <span style={styles.userName}>{user?.name?.split(' ')[0]}</span>
        <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Logout</button>
      </div>

      {/* Mobile right controls: bell + hamburger */}
      <div className="mobile-only" style={{ alignItems: 'center', gap: 4 }}>
        <div style={{ position: 'relative' }}>
          <button className="btn btn-ghost btn-sm" onClick={handleNotifClick} style={{ padding: '6px 10px' }}>
            🔔
            {unread > 0 && <span style={styles.badge}>{unread}</span>}
          </button>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => { setMenuOpen((v) => !v); setShowNotifs(false); }}
          style={{ fontSize: 20, padding: '4px 10px', lineHeight: 1 }}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="nav-mobile-menu">
          {navLinks.map((link) => (
            <button
              key={link.path}
              className={`btn btn-sm ${isLinkActive(link) ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => goTo(link.path)}
            >
              {link.label}
            </button>
          ))}
          <div className="nav-mobile-divider" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 2px' }}>
            <div style={styles.avatar}>{user?.name?.[0]?.toUpperCase() || '?'}</div>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{user?.name}</span>
          </div>
          {isAdmin && (
            <button className="btn btn-sm btn-outline" onClick={() => goTo('/admin')} style={{ borderColor: '#6C47FF', color: '#8B6FFF' }}>⚙️ Admin</button>
          )}
          <button
          className="btn btn-ghost btn-sm"
          onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
          style={{ fontSize: 16 }}
        >
          {lang === 'en' ? '🇮🇳 हिंदी' : '🇬🇧 English'}
        </button>
        <button className="btn btn-sm btn-ghost" onClick={handleLogout} style={{ color: '#EF4444' }}>{t('nav_logout')}</button>
        </div>
      )}

      {/* Notification panel */}
      {showNotifs && (
        <div style={{ ...styles.notifPanel, right: menuOpen ? 'auto' : 8, top: 56 }} onClick={(e) => e.stopPropagation()}>
          <div style={styles.notifHeader}>Notifications</div>
          {notifs.length === 0 ? (
            <div style={styles.notifEmpty}>No notifications</div>
          ) : notifs.map((n) => (
            <div key={n.id} style={{ ...styles.notifItem, ...(n.is_read ? {} : styles.notifUnread) }}>
              <div style={styles.notifTitle}>{n.title}</div>
              <div style={styles.notifBody}>{n.body}</div>
            </div>
          ))}
        </div>
      )}

      {/* Click-away overlay for dropdowns */}
      {(showNotifs || menuOpen) && (
        <div style={styles.overlay} onClick={() => { setShowNotifs(false); setMenuOpen(false); }} />
      )}
    </nav>
  );
}

function NotifPanel({ notifs, styles, onClose }) {
  return (
    <div style={styles.notifPanel} onClick={(e) => e.stopPropagation()}>
      <div style={styles.notifHeader}>Notifications</div>
      {notifs.length === 0 ? (
        <div style={styles.notifEmpty}>No notifications</div>
      ) : notifs.map((n) => (
        <div key={n.id} style={{ ...styles.notifItem, ...(n.is_read ? {} : styles.notifUnread) }}>
          <div style={styles.notifTitle}>{n.title}</div>
          <div style={styles.notifBody}>{n.body}</div>
        </div>
      ))}
    </div>
  );
}

const styles = {
  nav: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 50, overflow: 'visible' },
  logo: { display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 18, flexShrink: 0 },
  logoText: { fontFamily: 'Sora', fontWeight: 800 },
  links: { display: 'flex', gap: 2, flexWrap: 'wrap' },
  user: { display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 },
  avatar: { width: 32, height: 32, borderRadius: '50%', background: '#6C47FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 },
  userName: { fontSize: 14, fontWeight: 600, color: '#8888AA' },
  badge: { position: 'absolute', top: 0, right: 0, background: '#FF4D4F', color: '#fff', fontSize: 9, fontWeight: 800, width: 16, height: 16, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  notifPanel: { position: 'fixed', top: 56, right: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, width: 'min(320px, calc(100vw - 16px))', maxHeight: 400, overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.4)', zIndex: 300 },
  notifHeader: { padding: '12px 16px', fontWeight: 700, borderBottom: '1px solid var(--border)', fontSize: 14 },
  notifItem: { padding: '10px 16px', borderBottom: '1px solid var(--border)' },
  notifUnread: { background: '#6C47FF11' },
  notifTitle: { fontWeight: 600, fontSize: 13, marginBottom: 3 },
  notifBody: { fontSize: 12, color: '#8888AA' },
  notifEmpty: { padding: '20px 16px', color: '#8888AA', fontSize: 13 },
  overlay: { position: 'fixed', inset: 0, zIndex: 49 },
};

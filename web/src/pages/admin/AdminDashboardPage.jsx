import React, { useEffect, useState } from 'react';
import { adminGetDashboard } from '../../utils/api';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminGetDashboard().then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div style={styles.center}><div className="loader" /></div>;

  const { stats, recentTests } = data || {};

  const statCards = [
    { label: 'Total Users', value: stats?.users?.total || 0, sub: `${stats?.users?.profiled || 0} completed profile`, color: '#6C47FF' },
    { label: 'Active Users', value: stats?.users?.active || 0, sub: 'accounts enabled', color: '#22C55E' },
    { label: 'Questions', value: stats?.questions?.total || 0, sub: `${stats?.questions?.active || 0} active`, color: '#F59E0B' },
    { label: 'Tests Taken', value: stats?.tests?.total || 0, sub: `${stats?.tests?.completed || 0} completed`, color: '#EC4899' },
  ];

  return (
    <div style={styles.page}>
      <h1 style={styles.title}>Admin Dashboard</h1>

      <div style={styles.grid}>
        {statCards.map(s => (
          <div key={s.label} className="card" style={{ ...styles.statCard, borderTopColor: s.color }}>
            <div style={{ ...styles.statValue, color: s.color }}>{s.value}</div>
            <div style={styles.statLabel}>{s.label}</div>
            <div style={styles.statSub}>{s.sub}</div>
          </div>
        ))}
      </div>

      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Recent Tests</h2>
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                {['User', 'Mobile', 'Test Title', 'Status', 'Score', 'Date'].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(recentTests || []).map(t => (
                <tr key={t.id} style={styles.tr}>
                  <td style={styles.td}>{t.user_name || '—'}</td>
                  <td style={styles.td}>{t.mobile}</td>
                  <td style={styles.td}>{t.title}</td>
                  <td style={styles.td}>
                    <span className={`badge badge-${t.status === 'completed' ? 'success' : t.status === 'active' ? 'warning' : 'primary'}`}>
                      {t.status}
                    </span>
                  </td>
                  <td style={styles.td}>
                    {t.score != null ? `${parseFloat(t.score).toFixed(1)}%` : '—'}
                  </td>
                  <td style={styles.td}>{new Date(t.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 28 },
  center: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 },
  title: { fontSize: 26, fontWeight: 800 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 },
  statCard: { borderTop: '3px solid', padding: '20px', display: 'flex', flexDirection: 'column', gap: 4 },
  statValue: { fontSize: 32, fontWeight: 800 },
  statLabel: { fontSize: 14, fontWeight: 600, color: 'var(--text)' },
  statSub: { fontSize: 12, color: 'var(--text-muted)' },
  section: {},
  sectionTitle: { fontSize: 18, fontWeight: 700, marginBottom: 12 },
  tableWrap: { overflowX: 'auto', background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid var(--border)' },
  tr: { borderBottom: '1px solid var(--border)' },
  td: { padding: '12px 16px', fontSize: 14, color: 'var(--text)' },
};

import React, { useEffect, useState } from 'react';
import { adminGetReferralStats, getLiveUsers } from '../../utils/api';

export default function AdminReferralsPage() {
  const [data, setData] = useState(null);
  const [live, setLive] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([adminGetReferralStats(), getLiveUsers()])
      .then(([r, l]) => { setData(r.data); setLive(l.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  return (
    <div style={s.page}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={s.title}>Referrals & Live Users</h1>
          <div style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>
            {data && `${data.total_users_referred} total referred · ₹${parseFloat(data.total_referral_rewards || 0).toFixed(0)} paid out`}
          </div>
        </div>
        <button className="btn btn-outline btn-sm" onClick={load}>Refresh</button>
      </div>

      {/* Live users */}
      <div className="card" style={s.liveCard}>
        <div style={s.liveHeader}>
          <span style={s.liveDot} />
          <span style={{ fontWeight: 700, fontSize: 16 }}>
            {live ? `${live.total_live} students online right now` : 'Loading…'}
          </span>
          <span style={{ color: 'var(--text-muted)', fontSize: 12, marginLeft: 'auto' }}>Active in last 15 min</span>
        </div>
        <div style={s.liveGrid}>
          {live?.by_category?.map(c => (
            <div key={c.category_id} style={s.liveChip}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{c.category_name}</span>
              <span style={s.liveCount}>{c.live_count}</span>
            </div>
          ))}
          {live && !live.by_category?.length && (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No students online right now</p>
          )}
        </div>
      </div>

      {/* Referral leaderboard */}
      <div style={s.tableWrap}>
        <table style={s.table}>
          <thead>
            <tr>
              {['User', 'Code', 'Total Referred', 'Completed Setup', 'Earned'].map(h => (
                <th key={h} style={s.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ ...s.td, textAlign: 'center', padding: 32 }}>
                <div className="loader" style={{ width: 28, height: 28 }} />
              </td></tr>
            ) : data?.leaderboard?.map(row => (
              <tr key={row.id} style={s.tr}>
                <td style={s.td}>
                  <div style={{ fontWeight: 600 }}>{row.name || '—'}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{row.mobile}</div>
                </td>
                <td style={s.td}><span style={s.code}>{row.referral_code}</span></td>
                <td style={s.td}>{row.total_referred}</td>
                <td style={s.td}>
                  <span style={{ color: 'var(--success)', fontWeight: 700 }}>{row.completed}</span>
                </td>
                <td style={s.td}>
                  {parseFloat(row.total_reward_earned) > 0
                    ? <span style={{ color: '#22C55E', fontWeight: 700 }}>₹{parseFloat(row.total_reward_earned)}</span>
                    : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                </td>
              </tr>
            ))}
            {!loading && !data?.leaderboard?.length && (
              <tr><td colSpan={5} style={{ ...s.td, textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No referral activity yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const s = {
  page: { display: 'flex', flexDirection: 'column', gap: 20 },
  title: { fontSize: 26, fontWeight: 800 },
  liveCard: { display: 'flex', flexDirection: 'column', gap: 12 },
  liveHeader: { display: 'flex', alignItems: 'center', gap: 10 },
  liveDot: { width: 12, height: 12, borderRadius: '50%', background: '#22C55E', boxShadow: '0 0 8px #22C55E', flexShrink: 0 },
  liveGrid: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  liveChip: { display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-elevated)', borderRadius: 8, padding: '8px 14px' },
  liveCount: { background: 'var(--primary)', color: '#fff', fontSize: 12, fontWeight: 700, borderRadius: 20, padding: '2px 8px' },
  tableWrap: { overflowX: 'auto', background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' },
  tr: { borderBottom: '1px solid var(--border)' },
  td: { padding: '12px 16px', fontSize: 14, color: 'var(--text)', verticalAlign: 'top' },
  code: { fontFamily: 'monospace', fontWeight: 700, fontSize: 15, letterSpacing: 2, color: 'var(--primary-light)' },
};

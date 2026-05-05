import React, { useEffect, useState, useCallback } from 'react';
import { adminGetTests, adminGetCategories } from '../../utils/api';

export default function AdminTestsPage() {
  const [tests, setTests] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ status: '', categoryId: '' });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const LIMIT = 20;

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: LIMIT };
    if (filters.status) params.status = filters.status;
    if (filters.categoryId) params.categoryId = filters.categoryId;
    adminGetTests(params)
      .then(r => { setTests(r.data.tests); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { adminGetCategories().then(r => setCategories(r.data.categories)); }, []);

  const totalPages = Math.ceil(total / LIMIT);

  const scoreColor = (score) => score >= 70 ? '#22C55E' : score >= 40 ? '#F59E0B' : '#EF4444';

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Test History</h1>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>{total} total tests</div>
        </div>
      </div>

      <div style={styles.filters}>
        <select className="input-field" style={{ flex: 1 }} value={filters.status}
          onChange={e => { setPage(1); setFilters(f => ({ ...f, status: e.target.value })); }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="expired">Expired</option>
        </select>
        <select className="input-field" style={{ flex: 1 }} value={filters.categoryId}
          onChange={e => { setPage(1); setFilters(f => ({ ...f, categoryId: e.target.value })); }}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr>
              {['User', 'Test', 'Category', 'Questions', 'Status', 'Score', 'Correct', 'Time Taken', 'Date'].map(h => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} style={{ ...styles.td, textAlign: 'center', padding: 32 }}><div className="loader" style={{ width: 28, height: 28 }} /></td></tr>
            ) : tests.map(t => (
              <tr key={t.id} style={styles.tr}>
                <td style={styles.td}>
                  <div style={{ fontWeight: 600 }}>{t.user_name || '—'}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.mobile}</div>
                </td>
                <td style={{ ...styles.td, maxWidth: 200 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                </td>
                <td style={styles.td}>{t.category_name || '—'}</td>
                <td style={styles.td}>{t.total_questions}</td>
                <td style={styles.td}>
                  <span className={`badge badge-${
                    t.status === 'completed' ? 'success' :
                    t.status === 'active' ? 'warning' :
                    t.status === 'expired' ? 'danger' : 'primary'
                  }`}>{t.status}</span>
                </td>
                <td style={styles.td}>
                  {t.score != null
                    ? <span style={{ fontWeight: 700, color: scoreColor(t.score) }}>{parseFloat(t.score).toFixed(1)}%</span>
                    : '—'}
                </td>
                <td style={styles.td}>
                  {t.correct != null ? `${t.correct}/${t.total_questions}` : '—'}
                </td>
                <td style={styles.td}>
                  {t.time_taken_seconds != null
                    ? `${Math.floor(t.time_taken_seconds / 60)}m ${t.time_taken_seconds % 60}s`
                    : '—'}
                </td>
                <td style={styles.td}>{new Date(t.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={styles.pagination}>
          <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
          <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>Page {page} / {totalPages}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 20 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 26, fontWeight: 800 },
  filters: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  tableWrap: { overflowX: 'auto', background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' },
  tr: { borderBottom: '1px solid var(--border)' },
  td: { padding: '12px 16px', fontSize: 14, color: 'var(--text)', verticalAlign: 'top' },
  pagination: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 },
};

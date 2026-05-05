import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { adminGetUsers, adminUpdateUser, adminGetCategories } from '../../utils/api';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ search: '', categoryId: '', isActive: '' });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const LIMIT = 20;

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: LIMIT };
    if (filters.search) params.search = filters.search;
    if (filters.categoryId) params.categoryId = filters.categoryId;
    if (filters.isActive !== '') params.isActive = filters.isActive;
    adminGetUsers(params)
      .then(r => { setUsers(r.data.users); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { adminGetCategories().then(r => setCategories(r.data.categories)); }, []);

  const toggleActive = async (u) => {
    try {
      await adminUpdateUser(u.id, { isActive: !u.is_active });
      toast.success(u.is_active ? 'User deactivated' : 'User activated');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Users</h1>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>{total} total</div>
        </div>
      </div>

      <div style={styles.filters}>
        <input className="input-field" style={{ flex: 2 }} placeholder="Search name or mobile..."
          value={filters.search} onChange={e => { setPage(1); setFilters(f => ({ ...f, search: e.target.value })); }} />
        <select className="input-field" style={{ flex: 1 }} value={filters.categoryId}
          onChange={e => { setPage(1); setFilters(f => ({ ...f, categoryId: e.target.value })); }}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input-field" style={{ flex: 1 }} value={filters.isActive}
          onChange={e => { setPage(1); setFilters(f => ({ ...f, isActive: e.target.value })); }}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr>
              {['Mobile', 'Name', 'Category', 'Institute', 'Tests', 'Joined', 'Last Login', 'Status', 'Actions'].map(h => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} style={{ ...styles.td, textAlign: 'center', padding: 32 }}><div className="loader" style={{ width: 28, height: 28 }} /></td></tr>
            ) : users.map(u => (
              <tr key={u.id} style={{ ...styles.tr, opacity: u.is_active ? 1 : 0.45 }}>
                <td style={styles.td}>
                  <div style={{ fontWeight: 600 }}>{u.mobile}</div>
                  {u.is_admin && <span className="badge badge-primary" style={{ fontSize: 10, marginTop: 2 }}>Admin</span>}
                </td>
                <td style={styles.td}>{u.name || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                <td style={styles.td}>{u.category_name || '—'}</td>
                <td style={styles.td}>{u.institute_name || '—'}</td>
                <td style={styles.td}>
                  <div>{u.completed_tests} done</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.total_tests} total</div>
                </td>
                <td style={styles.td}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
                <td style={styles.td}>{u.last_login_at ? new Date(u.last_login_at).toLocaleDateString() : '—'}</td>
                <td style={styles.td}>
                  <span className={`badge badge-${u.is_active ? 'success' : 'danger'}`}>
                    {u.is_active ? 'Active' : 'Inactive'}
                  </span>
                  {u.profile_completed ? null : <div style={{ fontSize: 11, color: 'var(--warning)', marginTop: 2 }}>Profile incomplete</div>}
                </td>
                <td style={styles.td}>
                  {!u.is_admin && (
                    <button
                      className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-success'}`}
                      onClick={() => toggleActive(u)}
                    >
                      {u.is_active ? 'Disable' : 'Enable'}
                    </button>
                  )}
                </td>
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

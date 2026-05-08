import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { adminGetUsers, adminCreateUser, adminUpdateUser, getCategories, adminGetInstitutes } from '../../utils/api';
import useAuthStore from '../../store/authStore';

const ROLE_OPTIONS = [
  { value: 'student', label: 'Student', color: '#8888AA' },
  { value: 'institute_admin', label: 'Institute Admin', color: '#F59E0B' },
  { value: 'super_admin', label: 'Super Admin', color: '#6C47FF' },
];

const roleStyle = (role) => {
  const found = ROLE_OPTIONS.find(r => r.value === role);
  return { color: found?.color || '#8888AA', fontWeight: 700, fontSize: 12 };
};

const EMPTY_FORM = { mobile: '', name: '', email: '', categoryId: '', instituteId: '', role: 'student' };

export default function AdminUsersPage() {
  const { role: myRole, user: me } = useAuthStore();
  const isSuperAdmin = myRole === 'super_admin';

  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ search: '', categoryId: '', isActive: '', role: '' });
  const [categories, setCategories] = useState([]);
  const [institutes, setInstitutes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState(EMPTY_FORM);
  const [addSaving, setAddSaving] = useState(false);

  const [editUser, setEditUser] = useState(null); // user being role-edited
  const [editRole, setEditRole] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const LIMIT = 20;

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: LIMIT };
    if (filters.search) params.search = filters.search;
    if (filters.categoryId) params.categoryId = filters.categoryId;
    if (filters.isActive !== '') params.isActive = filters.isActive;
    if (filters.role) params.role = filters.role;
    adminGetUsers(params)
      .then(r => { setUsers(r.data.users); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    getCategories().then(r => setCategories(r.data.categories));
    if (isSuperAdmin) adminGetInstitutes().then(r => setInstitutes(r.data.institutes));
  }, [isSuperAdmin]);

  const toggleActive = async (u) => {
    try {
      await adminUpdateUser(u.id, { isActive: !u.is_active });
      toast.success(u.is_active ? 'User deactivated' : 'User activated');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setAddSaving(true);
    try {
      await adminCreateUser(addForm);
      toast.success('User created successfully');
      setShowAdd(false);
      setAddForm(EMPTY_FORM);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    } finally { setAddSaving(false); }
  };

  const handleRoleChange = async () => {
    if (!editUser) return;
    setEditSaving(true);
    try {
      await adminUpdateUser(editUser.id, { role: editRole });
      toast.success('Role updated');
      setEditUser(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    } finally { setEditSaving(false); }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Users</h1>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>{total} total</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setAddForm(EMPTY_FORM); setShowAdd(true); }}>
          + Add User
        </button>
      </div>

      <div style={styles.filters}>
        <input className="input-field" style={{ flex: 2 }} placeholder="Search name or mobile..."
          value={filters.search} onChange={e => { setPage(1); setFilters(f => ({ ...f, search: e.target.value })); }} />
        <select className="input-field" style={{ flex: 1 }} value={filters.categoryId}
          onChange={e => { setPage(1); setFilters(f => ({ ...f, categoryId: e.target.value })); }}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {isSuperAdmin && (
          <select className="input-field" style={{ flex: 1 }} value={filters.role}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, role: e.target.value })); }}>
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        )}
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
              {['Mobile', 'Name', 'Role', 'Category', 'Institute', 'Tests', 'Joined', 'Status', 'Actions'].map(h => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} style={{ ...styles.td, textAlign: 'center', padding: 32 }}><div className="loader" style={{ width: 28, height: 28 }} /></td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={9} style={{ ...styles.td, textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No users found</td></tr>
            ) : users.map(u => (
              <tr key={u.id} style={{ ...styles.tr, opacity: u.is_active ? 1 : 0.45 }}>
                <td style={styles.td}><div style={{ fontWeight: 600 }}>{u.mobile}</div></td>
                <td style={styles.td}>{u.name || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                <td style={styles.td}>
                  <span style={roleStyle(u.role)}>{ROLE_OPTIONS.find(r => r.value === u.role)?.label || u.role}</span>
                  {!u.profile_completed && <div style={{ fontSize: 11, color: 'var(--warning)', marginTop: 2 }}>Profile incomplete</div>}
                </td>
                <td style={styles.td}>{u.category_name || '—'}</td>
                <td style={styles.td}>{u.institute_name || '—'}</td>
                <td style={styles.td}>
                  <div>{u.completed_tests} done</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.total_tests} total</div>
                </td>
                <td style={styles.td}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
                <td style={styles.td}>
                  <span className={`badge badge-${u.is_active ? 'success' : 'danger'}`}>
                    {u.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>
                  {u.id !== me?.id && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-success'}`}
                        onClick={() => toggleActive(u)}
                        disabled={u.role === 'super_admin' && !isSuperAdmin}
                      >
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                      {isSuperAdmin && (
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => { setEditUser(u); setEditRole(u.role); }}
                        >
                          Role
                        </button>
                      )}
                    </div>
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

      {/* Add User Modal */}
      {showAdd && (
        <div style={styles.overlay}>
          <div className="card fade-in" style={styles.modal}>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>Add User</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>
              User can log in via OTP with the mobile number below.
            </p>
            <form onSubmit={handleAddUser} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={styles.formRow}>
                <label style={styles.label}>Mobile *</label>
                <input className="input-field" placeholder="10-digit mobile" maxLength={10}
                  value={addForm.mobile} onChange={e => setAddForm(f => ({ ...f, mobile: e.target.value }))} required />
              </div>
              <div style={styles.formRow}>
                <label style={styles.label}>Name</label>
                <input className="input-field" placeholder="Full name"
                  value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div style={styles.formRow}>
                <label style={styles.label}>Category</label>
                <select className="input-field" value={addForm.categoryId}
                  onChange={e => setAddForm(f => ({ ...f, categoryId: e.target.value }))}>
                  <option value="">— Select Category —</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              {isSuperAdmin && (
                <>
                  <div style={styles.formRow}>
                    <label style={styles.label}>Institute</label>
                    <select className="input-field" value={addForm.instituteId}
                      onChange={e => setAddForm(f => ({ ...f, instituteId: e.target.value }))}>
                      <option value="">— No Institute —</option>
                      {institutes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                    </select>
                  </div>
                  <div style={styles.formRow}>
                    <label style={styles.label}>Role</label>
                    <select className="input-field" value={addForm.role}
                      onChange={e => setAddForm(f => ({ ...f, role: e.target.value }))}>
                      {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }}
                  onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={addSaving}>
                  {addSaving ? <span className="loader" style={{ width: 18, height: 18 }} /> : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Role Change Modal */}
      {editUser && (
        <div style={styles.overlay}>
          <div className="card fade-in" style={{ ...styles.modal, maxWidth: 360 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Change Role</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 16 }}>
              {editUser.name || editUser.mobile}
            </p>
            <select className="input-field" value={editRole}
              onChange={e => setEditRole(e.target.value)}>
              {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
            <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8, padding: '10px 14px', marginTop: 12, fontSize: 13, color: '#F59E0B' }}>
              {editRole === 'super_admin' && 'Super Admin has full access to everything.'}
              {editRole === 'institute_admin' && "Institute Admin can manage their institute's users and view tests."}
              {editRole === 'student' && 'Student can take tests. No admin access.'}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setEditUser(null)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} disabled={editSaving || editRole === editUser.role} onClick={handleRoleChange}>
                {editSaving ? <span className="loader" style={{ width: 18, height: 18 }} /> : 'Save Role'}
              </button>
            </div>
          </div>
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
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 },
  modal: { width: '100%', maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 0, maxHeight: '90vh', overflowY: 'auto' },
  formRow: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' },
};

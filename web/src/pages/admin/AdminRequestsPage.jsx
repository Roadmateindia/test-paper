import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { adminGetRequests, adminUpdateRequest } from '../../utils/api';

const STATUS_COLORS = {
  pending: '#F59E0B',
  acknowledged: '#3B82F6',
  done: '#22C55E',
  rejected: '#EF4444',
};

const TYPE_LABELS = { question: '📝 Questions', subject: '📚 Subject' };

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ status: '', type: '' });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [adminNote, setAdminNote] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const LIMIT = 20;

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: LIMIT };
    if (filters.status) params.status = filters.status;
    if (filters.type) params.type = filters.type;
    adminGetRequests(params)
      .then(r => { setRequests(r.data.requests); setTotal(r.data.total); })
      .catch(() => toast.error('Failed to load requests'))
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  const openEdit = (req) => {
    setEditing(req);
    setAdminNote(req.admin_note || '');
    setNewStatus(req.status);
  };

  const saveEdit = async () => {
    try {
      await adminUpdateRequest(editing.id, { status: newStatus, admin_note: adminNote });
      toast.success('Request updated');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    }
  };

  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1 style={s.title}>User Requests</h1>
          <p style={s.subtitle}>{total} total • {pendingCount} pending on this page</p>
        </div>
      </div>

      {/* Filters */}
      <div style={s.filters}>
        <select style={s.select} value={filters.status} onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setPage(1); }}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="done">Done</option>
          <option value="rejected">Rejected</option>
        </select>
        <select style={s.select} value={filters.type} onChange={e => { setFilters(f => ({ ...f, type: e.target.value })); setPage(1); }}>
          <option value="">All Types</option>
          <option value="question">Questions</option>
          <option value="subject">Subject</option>
        </select>
      </div>

      {loading ? (
        <div style={s.center}>Loading...</div>
      ) : requests.length === 0 ? (
        <div style={s.center}>No requests found.</div>
      ) : (
        <div style={s.grid}>
          {requests.map(req => (
            <div key={req.id} style={s.card}>
              <div style={s.cardHeader}>
                <span style={{ ...s.typeBadge, background: req.type === 'question' ? '#6C47FF22' : '#A855F722', color: req.type === 'question' ? '#A78BFA' : '#C084FC' }}>
                  {TYPE_LABELS[req.type] || req.type}
                </span>
                <span style={{ ...s.statusBadge, background: STATUS_COLORS[req.status] + '22', color: STATUS_COLORS[req.status] }}>
                  {req.status.toUpperCase()}
                </span>
              </div>

              <div style={s.meta}>
                <span style={s.userName}>👤 {req.user_name} ({req.user_mobile})</span>
                {req.category_name && <span style={s.metaItem}>Course: {req.category_name}</span>}
                {req.topic && <span style={s.metaItem}>Topic: <strong>{req.topic}</strong></span>}
                {req.subject_name && <span style={s.metaItem}>Subject: <strong>{req.subject_name}</strong></span>}
              </div>

              <p style={s.message}>{req.message}</p>

              {req.admin_note && (
                <div style={s.adminNoteBox}>
                  <span style={s.adminNoteLabel}>Admin Reply</span>
                  <p style={s.adminNoteText}>{req.admin_note}</p>
                </div>
              )}

              <div style={s.cardFooter}>
                <span style={s.date}>{new Date(req.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                <button style={s.editBtn} onClick={() => openEdit(req)}>Respond</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={s.pagination}>
          <button style={s.pageBtn} disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
          <span style={s.pageInfo}>Page {page} of {totalPages}</span>
          <button style={s.pageBtn} disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div style={s.overlay} onClick={() => setEditing(null)}>
          <div style={s.modal} onClick={e => e.stopPropagation()}>
            <h2 style={s.modalTitle}>Respond to Request</h2>
            <p style={s.modalUser}>From: {editing.user_name} ({editing.user_mobile})</p>
            {editing.category_name && <p style={s.modalMeta}>Course: {editing.category_name}</p>}
            {editing.topic && <p style={s.modalMeta}>Topic: {editing.topic}</p>}
            {editing.subject_name && <p style={s.modalMeta}>Requested subject: {editing.subject_name}</p>}
            <p style={s.modalMessage}>{editing.message}</p>

            <label style={s.label}>Status</label>
            <select style={s.input} value={newStatus} onChange={e => setNewStatus(e.target.value)}>
              <option value="pending">Pending</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="done">Done</option>
              <option value="rejected">Rejected</option>
            </select>

            <label style={s.label}>Admin Reply / Note</label>
            <textarea
              style={{ ...s.input, minHeight: 100, resize: 'vertical' }}
              value={adminNote}
              onChange={e => setAdminNote(e.target.value)}
              placeholder="Reply to the user (optional)"
            />

            <div style={s.modalActions}>
              <button style={s.cancelBtn} onClick={() => setEditing(null)}>Cancel</button>
              <button style={s.saveBtn} onClick={saveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { maxWidth: 1100, margin: '0 auto' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  title: { fontSize: 24, fontWeight: 800, color: 'var(--text)', margin: 0 },
  subtitle: { fontSize: 14, color: 'var(--text-muted)', marginTop: 4 },
  filters: { display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' },
  select: { padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text)', fontSize: 14, cursor: 'pointer' },
  center: { textAlign: 'center', padding: 60, color: 'var(--text-muted)' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 },
  card: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  typeBadge: { padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 700 },
  statusBadge: { padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 800 },
  meta: { display: 'flex', flexDirection: 'column', gap: 3 },
  userName: { fontSize: 13, fontWeight: 700, color: 'var(--text)' },
  metaItem: { fontSize: 12, color: 'var(--text-muted)' },
  message: { fontSize: 14, color: 'var(--text)', lineHeight: 1.5, margin: 0 },
  adminNoteBox: { background: 'var(--bg-elevated)', borderRadius: 8, padding: 10, borderLeft: '3px solid var(--primary)' },
  adminNoteLabel: { fontSize: 10, fontWeight: 800, color: 'var(--primary-light)', textTransform: 'uppercase', display: 'block', marginBottom: 4 },
  adminNoteText: { fontSize: 13, color: 'var(--text)', margin: 0 },
  cardFooter: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  date: { fontSize: 12, color: 'var(--text-muted)' },
  editBtn: { padding: '6px 14px', borderRadius: 8, background: 'var(--primary)', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 13 },
  pagination: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 24 },
  pageBtn: { padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text)', cursor: 'pointer', fontWeight: 600 },
  pageInfo: { fontSize: 14, color: 'var(--text-muted)' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: 'var(--bg-card)', borderRadius: 16, padding: 28, width: '100%', maxWidth: 500, display: 'flex', flexDirection: 'column', gap: 12, border: '1px solid var(--border)' },
  modalTitle: { fontSize: 20, fontWeight: 800, color: 'var(--text)', margin: 0 },
  modalUser: { fontSize: 14, fontWeight: 700, color: 'var(--text)', margin: 0 },
  modalMeta: { fontSize: 13, color: 'var(--text-muted)', margin: 0 },
  modalMessage: { fontSize: 14, color: 'var(--text)', background: 'var(--bg-elevated)', borderRadius: 8, padding: 12, margin: 0, lineHeight: 1.5 },
  label: { fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' },
  input: { padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text)', fontSize: 14, width: '100%', boxSizing: 'border-box' },
  modalActions: { display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 },
  cancelBtn: { padding: '8px 20px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', cursor: 'pointer', fontWeight: 600 },
  saveBtn: { padding: '8px 20px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: '#fff', cursor: 'pointer', fontWeight: 700 },
};

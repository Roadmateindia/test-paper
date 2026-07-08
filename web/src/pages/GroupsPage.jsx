import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import { getGroups, createGroup, joinGroup } from '../utils/api';

export default function GroupsPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [joinCode, setJoinCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const { data } = await getGroups();
      setGroups(data.groups);
    } catch {
      toast.error('Failed to load groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!form.name.trim()) return toast.error('Group name is required');
    setSubmitting(true);
    try {
      const { data } = await createGroup(form.name, form.description);
      toast.success('Group created!');
      setShowCreate(false);
      setForm({ name: '', description: '' });
      setGroups((prev) => [{ ...data.group, member_count: 1, role: 'admin', pending_papers: 0 }, ...prev]);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to create group');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async () => {
    if (!joinCode.trim()) return toast.error('Enter invite code');
    setSubmitting(true);
    try {
      await joinGroup(joinCode.trim().toUpperCase());
      toast.success('Joined group!');
      setShowJoin(false);
      setJoinCode('');
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Invalid invite code');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.container}>
        <div style={s.header} className="header-row-r">
          <div>
            <h1 style={s.title}>Study Groups</h1>
            <p style={s.sub}>Collaborate, create peer papers, and revise together</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowJoin(true)}>Join Group</button>
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>+ Create Group</button>
          </div>
        </div>

        {loading ? (
          <div style={s.empty}>Loading...</div>
        ) : groups.length === 0 ? (
          <div style={s.emptyCard}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>👥</div>
            <h3 style={{ margin: 0, marginBottom: 8 }}>No groups yet</h3>
            <p style={{ color: '#8888AA', margin: 0, marginBottom: 20 }}>
              Create a group and invite your study partners
            </p>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Create First Group</button>
          </div>
        ) : (
          <div style={s.grid}>
            {groups.map((g) => (
              <div key={g.id} style={s.card} onClick={() => navigate(`/groups/${g.id}`)}>
                <div style={s.cardHeader}>
                  <div style={s.groupIcon}>{g.name[0]?.toUpperCase()}</div>
                  <div>
                    <div style={s.groupName}>{g.name}</div>
                    <div style={s.groupRole}>{g.role === 'admin' ? '★ Admin' : 'Member'}</div>
                  </div>
                  {g.pending_papers > 0 && (
                    <span style={s.badge}>{g.pending_papers} pending</span>
                  )}
                </div>
                {g.description && <p style={s.desc}>{g.description}</p>}
                <div style={s.cardFooter}>
                  <span style={s.stat}>👥 {g.member_count} members</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div style={s.overlay} onClick={() => setShowCreate(false)}>
          <div style={s.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={s.modalTitle}>Create Study Group</h2>
            <div style={s.field}>
              <label style={s.label}>Group Name *</label>
              <input
                style={s.input}
                placeholder="e.g. SSC 2025 Batch"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div style={s.field}>
              <label style={s.label}>Description</label>
              <input
                style={s.input}
                placeholder="Optional description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Join Modal */}
      {showJoin && (
        <div style={s.overlay} onClick={() => setShowJoin(false)}>
          <div style={s.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={s.modalTitle}>Join a Group</h2>
            <div style={s.field}>
              <label style={s.label}>Invite Code</label>
              <input
                style={s.input}
                placeholder="e.g. AB12CD34"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={20}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowJoin(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleJoin} disabled={submitting}>
                {submitting ? 'Joining...' : 'Join'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg-base)' },
  container: { maxWidth: 900, margin: '0 auto', padding: '24px 16px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 },
  title: { margin: 0, fontSize: 28, fontFamily: 'Sora', fontWeight: 800 },
  sub: { margin: '4px 0 0', color: '#8888AA', fontSize: 14 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 },
  card: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 20, cursor: 'pointer', transition: 'border-color 0.2s', },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 },
  groupIcon: { width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #6C47FF, #9B7BFF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, flexShrink: 0 },
  groupName: { fontWeight: 700, fontSize: 16 },
  groupRole: { fontSize: 12, color: '#6C47FF', marginTop: 2 },
  badge: { marginLeft: 'auto', background: '#FF4D4F22', color: '#FF4D4F', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 20 },
  desc: { fontSize: 13, color: '#8888AA', margin: '0 0 12px', lineHeight: 1.4 },
  cardFooter: { display: 'flex', gap: 16 },
  stat: { fontSize: 13, color: '#8888AA' },
  empty: { textAlign: 'center', padding: 60, color: '#8888AA' },
  emptyCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20, padding: 60, textAlign: 'center' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 },
  modal: { background: 'var(--bg-card)', borderRadius: 20, padding: 24, width: '100%', maxWidth: 440, border: '1px solid var(--border)' },
  modalTitle: { margin: '0 0 24px', fontSize: 20, fontFamily: 'Sora', fontWeight: 800 },
  field: { marginBottom: 16 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#AAAACC' },
  input: { width: '100%', padding: '10px 14px', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 10, color: 'inherit', fontSize: 14, boxSizing: 'border-box' },
};

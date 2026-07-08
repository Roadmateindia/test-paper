import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import { getGroups, createStudyLog, getStudyLogs, getCategories, getSubjects } from '../utils/api';
import useAuthStore from '../store/authStore';

export default function StudyLogPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { user } = useAuthStore();
  const [groups, setGroups] = useState([]);
  const [logs, setLogs] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    topic: '',
    subject: '',
    subject_id: '',
    category_id: '',
    study_date: new Date().toISOString().slice(0, 10),
    notes: '',
    time_spent_minutes: '',
    group_id: state?.group_id || '',
  });
  const [lastLog, setLastLog] = useState(null);

  useEffect(() => {
    const catId = user?.category?.id || user?.categoryId;
    Promise.all([
      getGroups().then(({ data }) => setGroups(data.groups)).catch(() => {}),
      getStudyLogs().then(({ data }) => setLogs(data.logs)).catch(() => {}),
      catId ? getSubjects(catId).then(({ data }) => setSubjects(data.subjects || [])).catch(() => {}) : Promise.resolve(),
    ]).finally(() => setLoading(false));
    if (catId) setForm((f) => ({ ...f, category_id: catId }));
  }, []);

  const handleSubjectSelect = (sub) => {
    setForm((f) => ({ ...f, subject: sub.name, subject_id: sub.id }));
  };

  const handleSubmit = async () => {
    if (!form.topic.trim()) return toast.error('Topic is required');
    setSubmitting(true);
    try {
      const { data } = await createStudyLog({
        topic: form.topic.trim(),
        subject: form.subject || undefined,
        subject_id: form.subject_id || undefined,
        category_id: form.category_id || undefined,
        study_date: form.study_date,
        notes: form.notes || undefined,
        time_spent_minutes: form.time_spent_minutes ? parseInt(form.time_spent_minutes) : 0,
        group_id: form.group_id ? parseInt(form.group_id) : undefined,
      });
      toast.success('Study logged! Revision papers auto-schedule at 7, 30 & 90 days.');
      setLastLog({ ...data.log, group_name: groups.find((g) => g.id == form.group_id)?.name });
      setLogs((prev) => [{ ...data.log, has_paper: 0 }, ...prev]);
      setForm((f) => ({ ...f, topic: '', subject: '', subject_id: '', notes: '', time_spent_minutes: '' }));
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to log study');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.container}>
        <div style={s.header}>
          <div>
            <h1 style={s.title}>Log Today's Study</h1>
            <p style={s.sub}>Track what you studied — AI revision reminders auto-schedule at 7, 30 & 90 days</p>
          </div>
        </div>

        {/* Log Form */}
        <div style={s.card}>
          <div style={s.grid2} className="grid-2col-r">
            <div style={s.field}>
              <label style={s.label}>Topic * <span style={s.hint}>(e.g. Indian Constitution, Laws of Motion)</span></label>
              <input
                style={s.input}
                placeholder="What did you study today?"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
              />
            </div>
            <div style={s.field}>
              <label style={s.label}>
                Subject
                {form.subject_id && <span style={{ marginLeft: 8, fontSize: 11, color: '#22CC6C', fontWeight: 700 }}>✓ Linked to question bank</span>}
              </label>
              {subjects.length > 0 ? (
                <select
                  style={s.input}
                  value={form.subject_id}
                  onChange={(e) => {
                    const sub = subjects.find((s) => s.id === e.target.value);
                    setForm((f) => ({ ...f, subject_id: e.target.value, subject: sub?.name || '' }));
                  }}
                >
                  <option value="">Select subject (optional)</option>
                  {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
                </select>
              ) : (
                <input
                  style={s.input}
                  placeholder="e.g. History, Physics"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                />
              )}
            </div>
            <div style={s.field}>
              <label style={s.label}>Study Date</label>
              <input
                type="date"
                style={s.input}
                value={form.study_date}
                onChange={(e) => setForm({ ...form, study_date: e.target.value })}
              />
            </div>
            <div style={s.field}>
              <label style={s.label}>Time Spent (minutes)</label>
              <input
                type="number"
                style={s.input}
                placeholder="e.g. 60"
                value={form.time_spent_minutes}
                onChange={(e) => setForm({ ...form, time_spent_minutes: e.target.value })}
              />
            </div>
            <div style={s.field}>
              <label style={s.label}>Study Group</label>
              <select style={s.input} value={form.group_id} onChange={(e) => setForm({ ...form, group_id: e.target.value })}>
                <option value="">No group (personal)</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div style={s.field}>
              <label style={s.label}>Notes</label>
              <input
                style={s.input}
                placeholder="Optional notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Saving...' : '✓ Log Study'}
            </button>
          </div>

          {/* Post-log CTA */}
          {lastLog && (
            <div style={s.ctaBox}>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>
                📚 Logged: {lastLog.topic}
              </div>
              <p style={{ fontSize: 13, color: '#8888AA', margin: '0 0 12px' }}>
                Want to create a peer paper on this topic for your group? Your peers will solve it and learn together.
              </p>
              {lastLog.group_id && (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate('/papers/create', { state: { log: lastLog } })}
                >
                  + Create Peer Paper
                </button>
              )}
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setLastLog(null)}
                style={{ marginLeft: 8 }}
              >
                Skip
              </button>
            </div>
          )}
        </div>

        {/* History */}
        <h2 style={s.sectionTitle}>Study History</h2>
        {loading ? (
          <div style={s.empty}>Loading...</div>
        ) : logs.length === 0 ? (
          <div style={s.empty}>No study logs yet. Log your first topic above!</div>
        ) : (
          <div style={s.logList}>
            {logs.map((log) => (
              <div key={log.id} style={s.logCard}>
                <div style={s.logLeft}>
                  <div style={s.logDate}>
                    <span style={s.logDay}>{new Date(String(log.study_date).slice(0, 10) + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                  </div>
                  <div>
                    <div style={s.logTopic}>{log.topic}</div>
                    <div style={s.logMeta}>
                      {log.subject && <span>{log.subject}</span>}
                      {log.group_name && <span style={s.groupTag}>{log.group_name}</span>}
                      {log.time_spent_minutes > 0 && <span>{log.time_spent_minutes} min</span>}
                    </div>
                  </div>
                </div>
                <div style={s.logRight}>
                  {log.has_paper > 0 ? (
                    <span style={s.paperTag}>Paper created</span>
                  ) : log.group_id ? (
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ fontSize: 11 }}
                      onClick={() => navigate('/papers/create', { state: { log } })}
                    >
                      + Create Paper
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg-base)' },
  container: { maxWidth: 860, margin: '0 auto', padding: '24px 16px' },
  header: { marginBottom: 28 },
  title: { margin: 0, fontSize: 28, fontFamily: 'Sora', fontWeight: 800 },
  sub: { margin: '4px 0 0', color: '#8888AA', fontSize: 14 },
  card: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, marginBottom: 32 },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 },
  field: { display: 'flex', flexDirection: 'column' },
  label: { fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#AAAACC' },
  hint: { fontSize: 11, color: '#8888AA', fontWeight: 400 },
  input: { padding: '10px 14px', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 10, color: 'inherit', fontSize: 14 },
  ctaBox: { marginTop: 20, padding: 16, background: '#6C47FF15', border: '1px solid #6C47FF44', borderRadius: 12 },
  sectionTitle: { fontSize: 18, fontFamily: 'Sora', fontWeight: 700, margin: '0 0 16px' },
  logList: { display: 'flex', flexDirection: 'column', gap: 8 },
  logCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  logLeft: { display: 'flex', alignItems: 'center', gap: 14 },
  logDate: { textAlign: 'center', minWidth: 44 },
  logDay: { fontSize: 13, fontWeight: 700, color: '#6C47FF' },
  logTopic: { fontWeight: 600, fontSize: 15, marginBottom: 4 },
  logMeta: { display: 'flex', gap: 8, fontSize: 12, color: '#8888AA' },
  groupTag: { background: '#6C47FF22', color: '#9B7BFF', padding: '1px 7px', borderRadius: 10 },
  paperTag: { background: '#22FF6C22', color: '#22CC6C', fontSize: 11, padding: '3px 10px', borderRadius: 20, fontWeight: 600 },
  logRight: {},
  empty: { textAlign: 'center', padding: 60, color: '#8888AA' },
};

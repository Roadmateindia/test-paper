import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import { getRevisions, getCompletedRevisions, triggerRevisionCheck, getRevisionConfig } from '../utils/api';
import api from '../utils/api';

const TYPE_LABEL = { '7day': '7-Day', '30day': '30-Day', '90day': '90-Day' };
const TYPE_COLOR = { '7day': '#6C47FF', '30day': '#FF8C00', '90day': '#FF4D4F' };

export default function RevisionPage() {
  const navigate = useNavigate();
  const [due, setDue] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('due');
  const [config, setConfig] = useState(null);
  const [triggering, setTriggering] = useState(false);

  const reload = () => Promise.all([
    getRevisions().then(({ data }) => { setDue(data.due); setUpcoming(data.upcoming); }),
    getCompletedRevisions().then(({ data }) => setCompleted(data.completed)),
  ]).catch(() => toast.error('Failed to load revisions'));

  useEffect(() => {
    reload().finally(() => setLoading(false));
    getRevisionConfig().then(({ data }) => setConfig(data)).catch(() => {});
  }, []);

  const handleTrigger = async () => {
    setTriggering(true);
    try {
      const { data } = await triggerRevisionCheck();
      toast.success(`Processed ${data.processed} revision(s) — notifications sent!`);
      setTab('due');
      await reload();
    } catch {
      toast.error('Trigger failed');
    } finally { setTriggering(false); }
  };

  // Handles Date objects, ISO strings, and YYYY-MM-DD strings safely
  const toDateStr = (v) => {
    if (!v) return null;
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    return String(v).slice(0, 10);
  };

  const daysUntil = (dateInput) => {
    const ds = toDateStr(dateInput);
    if (!ds) return '—';
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const d = new Date(ds + 'T00:00:00');
    if (isNaN(d.getTime())) return '—';
    const diff = Math.round((d - today) / 86400000);
    if (diff <= 0) return 'today';
    if (diff === 1) return 'tomorrow';
    return `in ${diff} days`;
  };

  const studiedAgo = (dateInput) => {
    const ds = toDateStr(dateInput);
    if (!ds) return '—';
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const d = new Date(ds + 'T00:00:00');
    if (isNaN(d.getTime())) return '—';
    const diff = Math.round((today - d) / 86400000);
    if (diff <= 0) return 'today';
    if (diff === 1) return 'yesterday';
    return `${diff} days ago`;
  };

  const [starting, setStarting] = useState(null);

  const startRevision = async (rev) => {
    setStarting(rev.id);
    try {
      const { data } = await api.post(`/revision/${rev.id}/start`);
      navigate(`/papers/${data.paper_id}/solve/${data.assignment_id}?revision=${rev.id}`);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to start revision');
    } finally {
      setStarting(null);
    }
  };

  const RevisionCard = ({ rev, isDue }) => (
    <div style={{ ...s.card, ...(isDue && rev.peer_paper_id ? s.cardDue : {}) }} className="rev-card-r">
      <div style={s.cardLeft}>
        <span style={{ ...s.typeBadge, background: `${TYPE_COLOR[rev.revision_type]}22`, color: TYPE_COLOR[rev.revision_type] }}>
          {TYPE_LABEL[rev.revision_type]} Revision
        </span>
        <div style={s.topic}>{rev.topic}</div>
        {rev.subject && <div style={s.subject}>{rev.subject}</div>}
        <div style={s.meta}>
          Studied {studiedAgo(rev.study_date)}
          {isDue ? ' · Due now!' : ` · Due ${daysUntil(rev.scheduled_date)}`}
        </div>
      </div>
      <div style={s.cardRight}>
        {isDue && rev.peer_paper_id ? (
          <button
            className="btn btn-primary btn-sm"
            disabled={starting === rev.id}
            onClick={() => startRevision(rev)}
          >
            {starting === rev.id ? '...' : 'Revise Now'}
          </button>
        ) : isDue ? (
          <div style={s.noPaper}>
            <div style={{ fontSize: 12, color: '#8888AA', marginBottom: 6 }}>No paper yet</div>
            <button
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 11 }}
              onClick={() => navigate('/papers', { state: { log: { id: rev.study_log_id, topic: rev.topic } } })}
            >
              Create Paper
            </button>
          </div>
        ) : (
          <span style={s.scheduledDate}>{rev.scheduled_date}</span>
        )}
      </div>
    </div>
  );

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.container}>
        {config?.test_mode && (
          <div style={s.testBanner} className="test-banner-r">
            <span>⚡ Test Mode: 1 day = {config.delay_minutes} min
              &nbsp;·&nbsp; 7-day = {config.schedule['7day']}
              &nbsp;·&nbsp; 30-day = {config.schedule['30day']}
              &nbsp;·&nbsp; 90-day = {config.schedule['90day']}
            </span>
            <button
              className="btn btn-sm"
              style={{ background: '#fff3', color: '#fff', border: '1px solid #fff5', marginLeft: 16 }}
              onClick={handleTrigger}
              disabled={triggering}
            >
              {triggering ? 'Processing...' : '▶ Run Check Now'}
            </button>
          </div>
        )}

        <div style={s.header} className="header-row-r">
          <div>
            <h1 style={s.title}>Revision Schedule</h1>
            <p style={s.sub}>Spaced repetition: revisit topics at 7, 30 & 90 days for maximum retention</p>
          </div>
          <div style={s.summary}>
            <div style={s.summaryItem}><span style={s.summaryNum}>{due.length}</span><span style={s.summaryLbl}>Due</span></div>
            <div style={s.summaryItem}><span style={s.summaryNum}>{upcoming.length}</span><span style={s.summaryLbl}>Upcoming</span></div>
            <div style={s.summaryItem}><span style={s.summaryNum}>{completed.length}</span><span style={s.summaryLbl}>Done</span></div>
          </div>
        </div>

        <div style={s.tabs}>
          {[['due', `Due Now (${due.length})`], ['upcoming', 'Upcoming'], ['completed', 'Completed']].map(([key, label]) => (
            <button key={key} style={{ ...s.tab, ...(tab === key ? s.tabActive : {}) }} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={s.empty}>Loading...</div>
        ) : tab === 'due' ? (
          due.length === 0 ? (
            <div style={s.emptyCard}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🎉</div>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>All caught up!</div>
              <div style={{ color: '#8888AA', fontSize: 14 }}>No revisions due today. Keep logging your studies!</div>
            </div>
          ) : (
            <div>
              <div style={s.dueAlert}>
                📚 You have {due.length} revision{due.length > 1 ? 's' : ''} due! Complete them to strengthen your memory.
              </div>
              <div style={s.list}>{due.map((r) => <RevisionCard key={r.id} rev={r} isDue />)}</div>
            </div>
          )
        ) : tab === 'upcoming' ? (
          upcoming.length === 0 ? (
            <div style={s.emptyCard}>
              <div style={{ color: '#8888AA', fontSize: 14 }}>No upcoming revisions. Log more study topics to build your schedule!</div>
            </div>
          ) : (
            <div style={s.list}>{upcoming.map((r) => <RevisionCard key={r.id} rev={r} isDue={false} />)}</div>
          )
        ) : (
          completed.length === 0 ? (
            <div style={s.emptyCard}>
              <div style={{ color: '#8888AA', fontSize: 14 }}>No completed revisions yet.</div>
            </div>
          ) : (
            <div style={s.list}>
              {completed.map((r) => (
                <div key={r.id} style={{ ...s.card, opacity: 0.7 }} className="rev-card-r">
                  <div style={s.cardLeft}>
                    <span style={{ ...s.typeBadge, background: '#22CC6C22', color: '#22CC6C' }}>
                      {TYPE_LABEL[r.revision_type]} ✓
                    </span>
                    <div style={s.topic}>{r.topic}</div>
                    <div style={s.meta}>Studied {studiedAgo(r.study_date)} · Completed {r.scheduled_date}</div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Info box */}
        <div style={s.infoBox}>
          <div style={s.infoTitle}>How Spaced Repetition Works</div>
          <div style={s.infoGrid}>
            <div style={s.infoItem}><span style={s.infoIcon}>📖</span><div><strong>Day 0</strong><br /><span style={s.infoSub}>Study the topic</span></div></div>
            <div style={s.infoArrow} className="info-arrow-r">→</div>
            <div style={s.infoItem}><span style={s.infoIcon}>🔄</span><div><strong>Day 7</strong><br /><span style={s.infoSub}>First revision</span></div></div>
            <div style={s.infoArrow} className="info-arrow-r">→</div>
            <div style={s.infoItem}><span style={s.infoIcon}>💪</span><div><strong>Day 30</strong><br /><span style={s.infoSub}>Second revision</span></div></div>
            <div style={s.infoArrow} className="info-arrow-r">→</div>
            <div style={s.infoItem}><span style={s.infoIcon}>🏆</span><div><strong>Day 90</strong><br /><span style={s.infoSub}>Long-term memory</span></div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg-base)' },
  container: { maxWidth: 860, margin: '0 auto', padding: '16px 16px' },
  testBanner: { background: 'linear-gradient(90deg, #6C47FF, #9B7BFF)', borderRadius: 12, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', fontSize: 13, fontWeight: 600, color: '#fff' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 },
  title: { margin: 0, fontSize: 28, fontFamily: 'Sora', fontWeight: 800 },
  sub: { margin: '4px 0 0', color: '#8888AA', fontSize: 14 },
  summary: { display: 'flex', gap: 16 },
  summaryItem: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 20px', textAlign: 'center' },
  summaryNum: { display: 'block', fontSize: 24, fontWeight: 800, color: '#6C47FF' },
  summaryLbl: { fontSize: 12, color: '#8888AA' },
  tabs: { display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', marginBottom: 24 },
  tab: { padding: '10px 16px', background: 'none', border: 'none', color: '#8888AA', cursor: 'pointer', fontSize: 14, fontWeight: 600, borderBottom: '2px solid transparent', marginBottom: -1 },
  tabActive: { color: '#6C47FF', borderBottomColor: '#6C47FF' },
  dueAlert: { background: '#6C47FF22', border: '1px solid #6C47FF44', borderRadius: 12, padding: '12px 16px', fontSize: 14, fontWeight: 600, marginBottom: 16, color: '#9B7BFF' },
  list: { display: 'flex', flexDirection: 'column', gap: 10 },
  card: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  cardDue: { borderColor: '#6C47FF55' },
  cardLeft: { flex: 1, marginRight: 16 },
  typeBadge: { fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, display: 'inline-block', marginBottom: 8 },
  topic: { fontWeight: 700, fontSize: 17, marginBottom: 4 },
  subject: { fontSize: 13, color: '#8888AA', marginBottom: 4 },
  meta: { fontSize: 12, color: '#8888AA' },
  cardRight: {},
  scheduledDate: { fontSize: 13, color: '#8888AA', background: 'var(--bg-base)', padding: '4px 12px', borderRadius: 20 },
  noPaper: { textAlign: 'center' },
  empty: { textAlign: 'center', padding: 60, color: '#8888AA' },
  emptyCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 48, textAlign: 'center' },
  infoBox: { marginTop: 40, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24 },
  infoTitle: { fontWeight: 700, fontSize: 16, marginBottom: 20, color: '#CCCCEE' },
  infoGrid: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  infoItem: { display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg-base)', borderRadius: 12, padding: '12px 16px' },
  infoIcon: { fontSize: 24 },
  infoSub: { fontSize: 12, color: '#8888AA' },
  infoArrow: { fontSize: 20, color: '#6C47FF', fontWeight: 700 },
};

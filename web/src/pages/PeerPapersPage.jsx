import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import { getAssignedPapers, getCreatedPapers, getGroups, createPeerPaper, getPaperDisputes, resolveDispute } from '../utils/api';
import { useLang } from '../contexts/LangContext';

const TABS = ['Assigned to Me', 'Created by Me', 'Create Paper'];

export default function PeerPapersPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { t } = useLang();
  const [tab, setTab] = useState('Assigned to Me');
  const [assigned, setAssigned] = useState([]);
  const [created, setCreated] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  // Disputes modal
  const [disputesPaper, setDisputesPaper] = useState(null);
  const [disputes, setDisputes] = useState([]);
  const [disputesLoading, setDisputesLoading] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);

  // Create form state
  const [form, setForm] = useState({
    group_id: state?.group_id || '',
    title: state?.log?.topic ? `${state.log.topic} - Peer Paper` : '',
    topic: state?.log?.topic || '',
    study_log_id: state?.log?.id || '',
    time_limit_minutes: '',
  });
  const [questions, setQuestions] = useState([emptyQ()]);
  const [submitting, setSubmitting] = useState(false);

  function emptyQ() {
    return { question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'a', explanation: '' };
  }

  useEffect(() => {
    Promise.all([
      getAssignedPapers().then(({ data }) => setAssigned(data.papers)).catch(() => {}),
      getCreatedPapers().then(({ data }) => setCreated(data.papers)).catch(() => {}),
      getGroups().then(({ data }) => setGroups(data.groups)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const addQuestion = () => setQuestions((q) => [...q, emptyQ()]);
  const removeQuestion = (i) => setQuestions((q) => q.filter((_, idx) => idx !== i));
  const updateQ = (i, field, val) => setQuestions((q) => q.map((qq, idx) => idx === i ? { ...qq, [field]: val } : qq));

  const handleSubmit = async () => {
    if (!form.group_id) return toast.error('Select a group');
    if (!form.title.trim()) return toast.error('Title required');
    if (!form.topic.trim()) return toast.error('Topic required');
    if (questions.length < 1) return toast.error('Add at least 1 question');

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question_text.trim() || !q.option_a.trim() || !q.option_b.trim()) {
        return toast.error(`Question ${i + 1}: question text and options A/B required`);
      }
    }

    setSubmitting(true);
    try {
      await createPeerPaper({
        group_id: parseInt(form.group_id),
        study_log_id: form.study_log_id ? parseInt(form.study_log_id) : undefined,
        title: form.title,
        topic: form.topic,
        time_limit_minutes: form.time_limit_minutes ? parseInt(form.time_limit_minutes) : null,
        questions,
      });
      toast.success('Paper created and assigned to group members!');
      setTab('Created by Me');
      getCreatedPapers().then(({ data }) => setCreated(data.papers)).catch(() => {});
      setQuestions([emptyQ()]);
      setForm({ group_id: '', title: '', topic: '', study_log_id: '', time_limit_minutes: '' });
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to create paper');
    } finally {
      setSubmitting(false);
    }
  };

  const openDisputes = async (paper) => {
    setDisputesPaper(paper);
    setDisputesLoading(true);
    try {
      const { data } = await getPaperDisputes(paper.id);
      setDisputes(data.disputes);
    } catch {
      toast.error('Failed to load disputes');
    } finally {
      setDisputesLoading(false);
    }
  };

  const handleResolve = async (disputeId, status) => {
    setResolvingId(disputeId);
    try {
      await resolveDispute(disputeId, status);
      setDisputes((prev) => prev.map((d) => d.id === disputeId ? { ...d, status } : d));
      toast.success(status === 'accepted' ? 'Dispute accepted — answer updated' : 'Dispute rejected');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to resolve dispute');
    } finally {
      setResolvingId(null);
    }
  };

  const statusColor = { pending: '#FFD700', in_progress: '#6C47FF', completed: '#22CC6C' };
  const disputeStatusColor = { pending: '#FFD700', accepted: '#22CC6C', rejected: '#FF4D4F' };

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.container}>
        <div style={s.header}>
          <div>
            <h1 style={s.title}>{t('papers_title')}</h1>
            <p style={s.sub}>{t('papers_subtitle')}</p>
          </div>
        </div>

        <div style={s.tabs}>
          {TABS.map((tabName) => (
            <button key={tabName} style={{ ...s.tab, ...(tab === tabName ? s.tabActive : {}) }} onClick={() => setTab(tabName)}>
              {tabName === 'Assigned to Me' ? t('papers_assigned') : tabName === 'Created by Me' ? t('papers_created') : t('papers_create')}
              {tabName === 'Assigned to Me' && assigned.filter((p) => p.status === 'pending').length > 0 && (
                <span style={s.tabBadge}>{assigned.filter((p) => p.status === 'pending').length}</span>
              )}
            </button>
          ))}
        </div>

        {tab === 'Assigned to Me' && (
          <div>
            {loading ? <div style={s.empty}>{t('loading')}</div> :
             assigned.length === 0 ? <div style={s.empty}>{t('papers_no_assigned')}</div> :
            assigned.map((p) => (
              <div key={p.assignment_id} style={s.paperCard} className="paper-card-r">
                <div style={s.paperLeft}>
                  <div style={s.paperTitle}>{p.title}</div>
                  <div style={s.paperMeta}>
                    <span>by {p.creator_name}</span>
                    <span style={s.dot}>·</span>
                    <span>{p.group_name}</span>
                    <span style={s.dot}>·</span>
                    <span>{p.question_count} questions</span>
                    {p.time_limit_minutes && <><span style={s.dot}>·</span><span>⏱ {p.time_limit_minutes} min</span></>}
                    <span style={s.dot}>·</span>
                    <span>Due: {p.due_date}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ ...s.statusBadge, background: `${statusColor[p.status]}22`, color: statusColor[p.status] }}>
                    {p.status.replace('_', ' ')}
                  </span>
                  {p.status !== 'completed' ? (
                    <button className="btn btn-primary btn-sm" onClick={() => navigate(`/papers/${p.paper_id}/solve/${p.assignment_id}`)}>
                      {t('papers_solve')}
                    </button>
                  ) : (
                    <span style={s.scoreTag}>{parseFloat(p.score).toFixed(0)}%</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'Created by Me' && (
          <div>
            {loading ? <div style={s.empty}>{t('loading')}</div> :
             created.length === 0 ? <div style={s.empty}>{t('papers_no_created')}</div> :
            created.map((p) => (
              <div key={p.id} style={s.paperCard} className="paper-card-r">
                <div style={s.paperLeft}>
                  <div style={s.paperTitle}>{p.title}</div>
                  <div style={s.paperMeta}>
                    <span>{p.group_name}</span>
                    <span style={s.dot}>·</span>
                    <span>{p.question_count} questions</span>
                    {p.time_limit_minutes && <><span style={s.dot}>·</span><span>⏱ {p.time_limit_minutes} min</span></>}
                    <span style={s.dot}>·</span>
                    <span>{new Date(p.created_at).toLocaleDateString('en-IN')}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ fontSize: 13, color: '#8888AA', textAlign: 'right' }}>
                    <div>{p.completed_count}/{p.assigned_count} solved</div>
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: 12, whiteSpace: 'nowrap' }}
                    onClick={() => openDisputes(p)}
                  >
                    💬 {t('papers_disputes')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'Create Paper' && (
          <div style={s.createCard}>
            <div style={s.grid2} className="grid-2col-r">
              <div style={s.field}>
                <label style={s.label}>{t('papers_group')} *</label>
                <select style={s.input} value={form.group_id} onChange={(e) => setForm({ ...form, group_id: e.target.value })}>
                  <option value="">Select group</option>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>{t('papers_topic')} *</label>
                <input style={s.input} placeholder="e.g. Indian Constitution" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
              </div>
              <div style={{ ...s.field, gridColumn: '1 / -1' }}>
                <label style={s.label}>{t('papers_title_field')} *</label>
                <input style={s.input} placeholder="e.g. Constitution - Fundamental Rights" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>{t('papers_time_limit')}</label>
                <select style={s.input} value={form.time_limit_minutes} onChange={(e) => setForm({ ...form, time_limit_minutes: e.target.value })}>
                  <option value="">{t('papers_no_limit')}</option>
                  <option value="10">10 min</option>
                  <option value="15">15 min</option>
                  <option value="30">30 min</option>
                  <option value="45">45 min</option>
                  <option value="60">60 min</option>
                </select>
              </div>
            </div>

            <div style={s.qHeader}>
              <h3 style={{ margin: 0 }}>Questions ({questions.length})</h3>
              <button className="btn btn-ghost btn-sm" onClick={addQuestion}>+ Add Question</button>
            </div>

            {questions.map((q, i) => (
              <div key={i} style={s.qCard}>
                <div style={s.qTop}>
                  <span style={s.qNum}>Q{i + 1}</span>
                  {questions.length > 1 && (
                    <button className="btn btn-ghost btn-sm" style={{ color: '#FF4D4F', fontSize: 11 }} onClick={() => removeQuestion(i)}>Remove</button>
                  )}
                </div>
                <div style={s.field}>
                  <label style={s.label}>Question Text *</label>
                  <textarea
                    style={{ ...s.input, minHeight: 60, resize: 'vertical' }}
                    placeholder="Enter the question..."
                    value={q.question_text}
                    onChange={(e) => updateQ(i, 'question_text', e.target.value)}
                  />
                </div>
                <div style={s.qGrid} className="grid-2col-r">
                  {['a', 'b', 'c', 'd'].map((opt) => (
                    <div key={opt} style={s.field}>
                      <label style={s.label}>Option {opt.toUpperCase()} {opt === 'a' || opt === 'b' ? '*' : ''}</label>
                      <input
                        style={{ ...s.input, borderColor: q.correct_option === opt ? '#22CC6C' : undefined }}
                        placeholder={`Option ${opt.toUpperCase()}`}
                        value={q[`option_${opt}`] || ''}
                        onChange={(e) => updateQ(i, `option_${opt}`, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
                <div style={s.qBottom}>
                  <div style={s.field}>
                    <label style={s.label}>Correct Answer *</label>
                    <select style={{ ...s.input, width: 100 }} value={q.correct_option} onChange={(e) => updateQ(i, 'correct_option', e.target.value)}>
                      {['a', 'b', 'c', 'd'].map((o) => <option key={o} value={o}>{o.toUpperCase()}</option>)}
                    </select>
                  </div>
                  <div style={{ ...s.field, flex: 1, marginLeft: 16 }}>
                    <label style={s.label}>Explanation (optional)</label>
                    <input style={s.input} placeholder="Brief explanation for the correct answer" value={q.explanation} onChange={(e) => updateQ(i, 'explanation', e.target.value)} />
                  </div>
                </div>
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, alignItems: 'center' }}>
              <button className="btn btn-ghost btn-sm" onClick={addQuestion}>+ Add Another Question</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Publishing...' : t('papers_publish')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Disputes Modal */}
      {disputesPaper && (
        <div style={s.modalOverlay} onClick={() => setDisputesPaper(null)}>
          <div style={s.modal} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>💬 {t('papers_disputes')}: {disputesPaper.title}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setDisputesPaper(null)}>✕</button>
            </div>
            {disputesLoading ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#8888AA' }}>{t('loading')}</div>
            ) : disputes.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#8888AA' }}>No disputes for this paper</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 400, overflowY: 'auto' }}>
                {disputes.map((d) => (
                  <div key={d.id} style={{ background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{d.question_text}</div>
                    <div style={{ fontSize: 12, color: '#AAAACC', marginBottom: 6 }}>
                      By <strong>{d.user_name}</strong> · Disputed answer: <strong style={{ color: '#6C47FF' }}>{d.user_answer?.toUpperCase()}</strong>
                    </div>
                    {d.explanation && <div style={{ fontSize: 12, color: '#8888AA', marginBottom: 8, fontStyle: 'italic' }}>"{d.explanation}"</div>}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 10px', borderRadius: 20, background: `${disputeStatusColor[d.status]}22`, color: disputeStatusColor[d.status] }}>
                        {d.status}
                      </span>
                      {d.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className="btn btn-sm"
                            style={{ background: '#22CC6C22', color: '#22CC6C', border: '1px solid #22CC6C44', fontSize: 12 }}
                            disabled={resolvingId === d.id}
                            onClick={() => handleResolve(d.id, 'accepted')}
                          >
                            {t('dispute_accept')}
                          </button>
                          <button
                            className="btn btn-sm"
                            style={{ background: '#FF4D4F22', color: '#FF4D4F', border: '1px solid #FF4D4F44', fontSize: 12 }}
                            disabled={resolvingId === d.id}
                            onClick={() => handleResolve(d.id, 'rejected')}
                          >
                            {t('dispute_reject')}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg-base)' },
  container: { maxWidth: 860, margin: '0 auto', padding: '32px 20px' },
  header: { marginBottom: 24 },
  title: { margin: 0, fontSize: 28, fontFamily: 'Sora', fontWeight: 800 },
  sub: { margin: '4px 0 0', color: '#8888AA', fontSize: 14 },
  tabs: { display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', marginBottom: 24, paddingBottom: 0 },
  tab: { padding: '10px 16px', background: 'none', border: 'none', color: '#8888AA', cursor: 'pointer', fontSize: 14, fontWeight: 600, borderBottom: '2px solid transparent', marginBottom: -1, position: 'relative' },
  tabActive: { color: '#6C47FF', borderBottomColor: '#6C47FF' },
  tabBadge: { background: '#FF4D4F', color: '#fff', fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 10, marginLeft: 6 },
  paperCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  paperLeft: { flex: 1, marginRight: 16 },
  paperTitle: { fontWeight: 700, fontSize: 16, marginBottom: 6 },
  paperMeta: { display: 'flex', flexWrap: 'wrap', gap: 4, fontSize: 13, color: '#8888AA' },
  dot: { opacity: 0.4 },
  statusBadge: { fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, textTransform: 'capitalize' },
  scoreTag: { background: '#22CC6C22', color: '#22CC6C', fontWeight: 700, padding: '3px 10px', borderRadius: 20, fontSize: 13 },
  createCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24 },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 },
  field: { display: 'flex', flexDirection: 'column' },
  label: { fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#AAAACC' },
  input: { padding: '10px 14px', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 10, color: 'inherit', fontSize: 14 },
  qHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  qCard: { background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 12, padding: 16, marginBottom: 12 },
  qTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  qNum: { fontWeight: 800, color: '#6C47FF', fontSize: 14 },
  qGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, margin: '12px 0' },
  qBottom: { display: 'flex', alignItems: 'flex-start' },
  empty: { textAlign: 'center', padding: 60, color: '#8888AA' },
  // Modal
  modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  modal: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, width: 'min(540px, 95vw)' },
};

import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { adminGetMarketPapers, adminGetMarketPaperQuestions, adminApproveMarketPaper, adminRejectMarketPaper } from '../../utils/api';

const STATUS_BADGE = {
  pending: 'badge-warning',
  published: 'badge-success',
  rejected: 'badge-danger',
  draft: 'badge-muted',
};

const FILTERS = ['pending', 'published', 'rejected', 'draft', ''];
const FILTER_LABELS = { pending: 'Pending', published: 'Published', rejected: 'Rejected', draft: 'Draft', '': 'All' };

export default function AdminMarketPapersPage() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [reviewing, setReviewing] = useState(null);   // paper being rejected/unpublished
  const [previewing, setPreviewing] = useState(null); // { paper, questions }
  const [previewLoading, setPreviewLoading] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [acting, setActing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    adminGetMarketPapers({ status: filter })
      .then(r => setPapers(r.data.papers))
      .catch(() => toast.error('Failed to load papers'))
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const handlePreview = async (paper) => {
    setPreviewLoading(true);
    try {
      const { data } = await adminGetMarketPaperQuestions(paper.id);
      setPreviewing(data);
    } catch (e) { toast.error('Failed to load questions'); }
    finally { setPreviewLoading(false); }
  };

  const handleApprove = async (paper) => {
    setActing(true);
    try {
      await adminApproveMarketPaper(paper.id);
      toast.success(`"${paper.title}" approved and published!`);
      setPreviewing(null);
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setActing(false); }
  };

  const handleReject = async () => {
    setActing(true);
    try {
      await adminRejectMarketPaper(reviewing.id, rejectNote);
      toast.success('Paper rejected');
      setReviewing(null); setRejectNote('');
      setPreviewing(null);
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setActing(false); }
  };

  const pendingCount = papers.filter(p => p.status === 'pending').length;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.title}>Market Papers</h1>
        {filter === 'pending' && pendingCount > 0 && (
          <span className="badge badge-warning" style={{ fontSize: 14 }}>{pendingCount} awaiting review</span>
        )}
      </div>

      <div style={s.filters}>
        {FILTERS.map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={filter === f ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}>
            {FILTER_LABELS[f]}
          </button>
        ))}
      </div>

      <div style={s.tableWrap}>
        <table style={s.table}>
          <thead>
            <tr>{['Title / Subject', 'Creator', 'Qs', 'Price', 'Sales', 'Status', 'Submitted', 'Actions'].map(h =>
              <th key={h} style={s.th}>{h}</th>
            )}</tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={s.tdCenter}><div className="loader" style={{ margin: 'auto' }} /></td></tr>
            ) : papers.length === 0 ? (
              <tr><td colSpan={8} style={s.tdCenter}>No papers found</td></tr>
            ) : papers.map(p => (
              <tr key={p.id} style={s.tr}>
                <td style={s.td}>
                  <div style={s.paperTitle}>{p.title}</div>
                  {p.subject && <div style={s.sub}>{p.subject}</div>}
                </td>
                <td style={s.td}>
                  <div style={s.paperTitle}>{p.creator_name}</div>
                  <div style={s.sub}>{p.creator_mobile}</div>
                </td>
                <td style={s.td}>{p.questions_count}</td>
                <td style={s.td}>{parseFloat(p.price) === 0 ? 'Free' : `₹${parseFloat(p.price).toFixed(0)}`}</td>
                <td style={s.td}>{p.total_sales}</td>
                <td style={s.td}>
                  <span className={`badge ${STATUS_BADGE[p.status] || 'badge-muted'}`}>{p.status}</span>
                  {p.admin_note && (
                    <div style={s.adminNote} title={p.admin_note}>📝 {p.admin_note}</div>
                  )}
                </td>
                <td style={s.td}>{new Date(p.created_at).toLocaleDateString()}</td>
                <td style={s.td}>
                  <div style={s.actions}>
                    <button className="btn btn-outline btn-sm" disabled={previewLoading} onClick={() => handlePreview(p)}>
                      {previewLoading ? '…' : 'Preview'}
                    </button>
                    {p.status === 'pending' && (
                      <>
                        <button className="btn btn-success btn-sm" disabled={acting} onClick={() => handleApprove(p)}>Approve</button>
                        <button className="btn btn-danger btn-sm" disabled={acting} onClick={() => { setReviewing(p); setRejectNote(''); }}>Reject</button>
                      </>
                    )}
                    {p.status === 'published' && (
                      <button className="btn btn-danger btn-sm" disabled={acting} onClick={() => { setReviewing(p); setRejectNote(''); }}>Unpublish</button>
                    )}
                    {p.status === 'rejected' && (
                      <button className="btn btn-success btn-sm" disabled={acting} onClick={() => handleApprove(p)}>Re-approve</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Preview modal */}
      {previewing && (
        <div style={s.overlay} onClick={() => setPreviewing(null)}>
          <div className="card fade-in" style={s.previewBox} onClick={e => e.stopPropagation()}>
            <div style={s.previewHeader}>
              <div>
                <h2 style={s.modalTitle}>{previewing.paper.title}</h2>
                {previewing.paper.subject && <div style={s.sub}>{previewing.paper.subject}</div>}
              </div>
              <span className={`badge ${STATUS_BADGE[previewing.paper.status] || 'badge-muted'}`}>{previewing.paper.status}</span>
            </div>
            {previewing.paper.description && (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{previewing.paper.description}</p>
            )}
            <div style={s.qList}>
              {previewing.questions.length === 0
                ? <div style={s.tdCenter}>No questions added yet</div>
                : previewing.questions.map((q, i) => (
                  <div key={q.id} style={s.qCard}>
                    <div style={s.qText}>{i + 1}. {q.question_text}</div>
                    {['a','b','c','d'].filter(o => q[`option_${o}`]).map(o => (
                      <div key={o} style={{ ...s.qOpt, ...(q.correct_option?.toLowerCase() === o ? s.qCorrect : {}) }}>
                        <span style={s.qOptLabel}>{o.toUpperCase()}.</span> {q[`option_${o}`]}
                        {q.correct_option?.toLowerCase() === o && <span style={s.tick}> ✓</span>}
                      </div>
                    ))}
                    {q.explanation && <div style={s.qExp}>💡 {q.explanation}</div>}
                  </div>
                ))
              }
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setPreviewing(null)}>Close</button>
              {previewing.paper.status === 'pending' && (
                <>
                  <button className="btn btn-success" style={{ flex: 2 }} disabled={acting}
                    onClick={() => handleApprove(previewing.paper)}>
                    {acting ? '…' : 'Approve & Publish'}
                  </button>
                  <button className="btn btn-danger" style={{ flex: 1 }} disabled={acting}
                    onClick={() => { setReviewing(previewing.paper); setRejectNote(''); }}>
                    Reject
                  </button>
                </>
              )}
              {previewing.paper.status === 'published' && (
                <button className="btn btn-danger" style={{ flex: 2 }} disabled={acting}
                  onClick={() => { setReviewing(previewing.paper); setRejectNote(''); }}>
                  Unpublish
                </button>
              )}
              {previewing.paper.status === 'rejected' && (
                <button className="btn btn-success" style={{ flex: 2 }} disabled={acting}
                  onClick={() => handleApprove(previewing.paper)}>
                  Re-approve
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject / Unpublish modal */}
      {reviewing && (
        <div style={s.overlay} onClick={() => { setReviewing(null); setRejectNote(''); }}>
          <div className="card fade-in" style={s.modalBox} onClick={e => e.stopPropagation()}>
            <h2 style={s.modalTitle}>
              {reviewing.status === 'published' ? 'Unpublish Paper' : 'Reject Paper'}
            </h2>
            <div style={s.infoBox}>
              <div style={s.infoRow}><span style={s.infoLabel}>Title</span><span>{reviewing.title}</span></div>
              <div style={s.infoRow}><span style={s.infoLabel}>Creator</span><span>{reviewing.creator_name}</span></div>
              <div style={s.infoRow}><span style={s.infoLabel}>Questions</span><span>{reviewing.questions_count}</span></div>
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>Reason (shown to creator)</label>
              <textarea value={rejectNote} onChange={e => setRejectNote(e.target.value)}
                rows={3} className="input-field" style={{ resize: 'vertical' }}
                placeholder="e.g. Questions need better options, incorrect answers found…" />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setReviewing(null); setRejectNote(''); }}>Cancel</button>
              <button className="btn btn-danger" style={{ flex: 2 }} disabled={acting} onClick={handleReject}>
                {acting ? '…' : reviewing.status === 'published' ? 'Unpublish' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { display: 'flex', flexDirection: 'column', gap: 24 },
  header: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  title: { fontSize: 26, fontWeight: 800, fontFamily: 'Sora' },
  filters: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  tableWrap: { overflowX: 'auto', borderRadius: 'var(--radius)', border: '1px solid var(--border)' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th: { padding: '12px 16px', textAlign: 'left', background: 'var(--bg-elevated)', color: 'var(--text-muted)', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border)' },
  tr: { borderBottom: '1px solid var(--border)' },
  td: { padding: '12px 16px', verticalAlign: 'middle' },
  tdCenter: { padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)' },
  paperTitle: { fontWeight: 600 },
  sub: { fontSize: 12, color: 'var(--text-muted)', marginTop: 2 },
  adminNote: { fontSize: 11, color: 'var(--text-muted)', marginTop: 4, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  actions: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16 },
  previewBox: { width: '100%', maxWidth: 640, maxHeight: '85vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 },
  previewHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  modalBox: { width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 16 },
  modalTitle: { fontSize: 20, fontWeight: 700, fontFamily: 'Sora' },
  infoBox: { background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 },
  infoRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 },
  infoLabel: { color: 'var(--text-muted)', fontWeight: 600 },
  formGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' },
  qList: { display: 'flex', flexDirection: 'column', gap: 16 },
  qCard: { background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 },
  qText: { fontWeight: 600, fontSize: 14, lineHeight: 1.5 },
  qOpt: { fontSize: 13, color: 'var(--text-muted)', padding: '4px 8px', borderRadius: 6 },
  qCorrect: { background: 'rgba(34,197,94,0.12)', color: 'var(--success)', fontWeight: 600 },
  qOptLabel: { fontWeight: 700 },
  tick: { fontWeight: 800 },
  qExp: { fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic', marginTop: 4 },
};

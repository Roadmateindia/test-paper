import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  adminGetBulkUploads, adminGetBulkUploadById,
  adminApproveBulkUpload, adminRejectBulkUpload,
  adminDownloadBulkTemplate, adminBulkUpload,
  adminGetCategories, adminGetSubjects,
} from '../../utils/api';

const STATUS_BADGE = { pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger' };

export default function AdminBulkUploadPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [mode, setMode] = useState(null); // null | 'view' | 'approve' | 'reject'
  const [categories, setCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [approveCat, setApproveCat] = useState('');
  const [approveSub, setApproveSub] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [acting, setActing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    adminGetBulkUploads().then(r => setLogs(r.data.logs)).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { adminGetCategories().then(r => setCategories(r.data.categories)); }, []);
  useEffect(() => {
    if (approveCat) adminGetSubjects({ categoryId: approveCat }).then(r => setSubjects(r.data.subjects));
    else setSubjects([]);
  }, [approveCat]);

  const openDetail = async (log, openMode = 'view') => {
    setSelected(log);
    setMode(openMode);
    setDetailLoading(true);
    try {
      const r = await adminGetBulkUploadById(log.id);
      setDetail(r.data.log);
    } finally { setDetailLoading(false); }
  };

  const handleUpload = async () => {
    if (!file) { toast.error('Select a CSV file'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await adminBulkUpload(fd);
      toast.success(`Parsed ${r.data.total_questions} questions${r.data.errors?.length ? ` (${r.data.errors.length} rows skipped)` : ''}`);
      setFile(null);
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'Upload failed'); }
    finally { setUploading(false); }
  };

  const handleApprove = async () => {
    if (!approveCat || !approveSub) { toast.error('Select category and subject'); return; }
    setActing(true);
    try {
      await adminApproveBulkUpload(selected.id, approveCat, approveSub);
      toast.success('Questions imported!');
      closeModal(); load();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setActing(false); }
  };

  const handleReject = async () => {
    setActing(true);
    try {
      await adminRejectBulkUpload(selected.id, rejectReason);
      toast.success('Upload rejected');
      closeModal(); load();
    } catch (e) { toast.error('Failed'); }
    finally { setActing(false); }
  };

  const closeModal = () => { setSelected(null); setDetail(null); setMode(null); setRejectReason(''); setApproveCat(''); setApproveSub(''); };

  return (
    <div style={s.page}>
      <h1 style={s.title}>Bulk Question Upload</h1>

      {/* Upload box */}
      <div className="card" style={s.uploadCard}>
        <div style={s.uploadRow}>
          <div style={{ flex: 1 }}>
            <h2 style={s.cardTitle}>Upload Questions via CSV</h2>
            <p style={s.cardSub}>Download the template first to see the required column format. Max 2 MB.</p>
          </div>
          <button onClick={() => adminDownloadBulkTemplate().catch(() => toast.error('Download failed'))} className="btn btn-outline btn-sm">
            Download Template
          </button>
        </div>
        <div style={s.fileRow}>
          <input type="file" accept=".csv" onChange={e => setFile(e.target.files[0])}
            style={s.fileInput} id="csv-file" />
          <label htmlFor="csv-file" className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
            {file ? file.name : 'Choose CSV File'}
          </label>
          <button onClick={handleUpload} disabled={uploading || !file} className="btn btn-primary btn-sm">
            {uploading ? 'Uploading…' : 'Upload & Parse'}
          </button>
        </div>
      </div>

      {/* Logs table */}
      <div style={s.section}>
        <h2 style={s.sectionTitle}>Upload History</h2>
        <div style={s.tableWrap}>
          <table style={s.table}>
            <thead>
              <tr>{['File', 'Uploaded By', 'Questions', 'Status', 'Date', 'Actions'].map(h => <th key={h} style={s.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={s.tdCenter}><div className="loader" style={{ margin: 'auto' }} /></td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={6} style={s.tdCenter}>No uploads yet</td></tr>
              ) : logs.map(log => (
                <tr key={log.id} style={s.tr}>
                  <td style={s.td}>{log.filename || `Upload #${log.id}`}</td>
                  <td style={s.td}>{log.uploaded_by_name}</td>
                  <td style={{ ...s.td, textAlign: 'center' }}>{log.total_questions}</td>
                  <td style={{ ...s.td, textAlign: 'center' }}>
                    <span className={`badge ${STATUS_BADGE[log.status] || ''}`}>{log.status}</span>
                  </td>
                  <td style={s.td}>{new Date(log.created_at).toLocaleDateString()}</td>
                  <td style={{ ...s.td, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button onClick={() => openDetail(log, 'view')} className="btn btn-ghost btn-sm">View</button>
                    {log.status === 'pending' && (
                      <>
                        <button onClick={() => openDetail(log, 'approve')} className="btn btn-success btn-sm">Approve</button>
                        <button onClick={() => { setSelected(log); setMode('reject'); }} className="btn btn-danger btn-sm">Reject</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* View / Approve modal */}
      {selected && (mode === 'view' || mode === 'approve') && (
        <div style={s.overlay} onClick={closeModal}>
          <div className="card fade-in" style={s.modal} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <h2 style={s.modalTitle}>{selected.filename} — Preview ({detail?.questions_data?.questions?.length || 0} questions)</h2>
              <button className="btn btn-ghost btn-sm" onClick={closeModal}>✕</button>
            </div>
            <div style={s.previewScroll}>
              {detailLoading ? <div className="loader" style={{ margin: 'auto' }} /> : (
                <>
                  {detail?.questions_data?.errors?.length > 0 && (
                    <div style={s.warnBox}>
                      <strong>Parse warnings ({detail.questions_data.errors.length} rows skipped):</strong>
                      {detail.questions_data.errors.map((e, i) => <div key={i} style={{ marginTop: 4 }}>{e}</div>)}
                    </div>
                  )}
                  {detail?.questions_data?.questions?.map((q, i) => (
                    <div key={i} className="card" style={s.previewQ}>
                      <p style={s.previewQText}>{i + 1}. {q.question_text}</p>
                      <div style={s.previewOpts}>
                        {['a','b','c','d'].map(opt => (
                          <span key={opt} style={{ ...s.previewOpt, color: q.correct_option === opt.toUpperCase() ? 'var(--success)' : 'var(--text-muted)' }}>
                            {opt.toUpperCase()}. {q[`option_${opt}`]}
                          </span>
                        ))}
                      </div>
                      {q.explanation && <p style={s.previewExp}>💡 {q.explanation}</p>}
                    </div>
                  ))}
                </>
              )}
            </div>
            {selected.status === 'pending' && (
              <div style={s.modalFooter}>
                {mode === 'approve' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
                    <p style={s.cardSub}>Select category and subject to import into:</p>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <select value={approveCat} onChange={e => setApproveCat(e.target.value)} className="input-field">
                        <option value="">Select category</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                      <select value={approveSub} onChange={e => setApproveSub(e.target.value)} className="input-field" disabled={!approveCat}>
                        <option value="">Select subject</option>
                        {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button className="btn btn-outline" style={{ flex: 1 }} onClick={closeModal}>Cancel</button>
                      <button className="btn btn-success" style={{ flex: 2 }} disabled={acting} onClick={handleApprove}>
                        {acting ? 'Importing…' : 'Import Questions'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn btn-success" onClick={() => setMode('approve')}>Approve & Import</button>
                    <button className="btn btn-danger" onClick={() => setMode('reject')}>Reject</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reject modal */}
      {mode === 'reject' && selected && (
        <div style={s.overlay} onClick={closeModal}>
          <div className="card fade-in" style={{ ...s.modal, maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <h2 style={s.modalTitle}>Reject Upload</h2>
            <p style={s.cardSub}>Reason for rejection (optional):</p>
            <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)}
              rows={4} className="input-field" style={{ resize: 'vertical' }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={closeModal}>Cancel</button>
              <button className="btn btn-danger" style={{ flex: 1 }} disabled={acting} onClick={handleReject}>
                {acting ? 'Rejecting…' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { display: 'flex', flexDirection: 'column', gap: 28 },
  title: { fontSize: 26, fontWeight: 800, fontFamily: 'Sora' },
  uploadCard: { display: 'flex', flexDirection: 'column', gap: 16 },
  uploadRow: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 },
  cardTitle: { fontSize: 16, fontWeight: 700 },
  cardSub: { fontSize: 13, color: 'var(--text-muted)', marginTop: 4 },
  fileRow: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  fileInput: { display: 'none' },
  section: { display: 'flex', flexDirection: 'column', gap: 12 },
  sectionTitle: { fontSize: 18, fontWeight: 700 },
  tableWrap: { overflowX: 'auto', borderRadius: 'var(--radius)', border: '1px solid var(--border)' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th: { padding: '12px 16px', textAlign: 'left', background: 'var(--bg-elevated)', color: 'var(--text-muted)', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border)' },
  tr: { borderBottom: '1px solid var(--border)' },
  td: { padding: '12px 16px', verticalAlign: 'middle' },
  tdCenter: { padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16 },
  modal: { width: '100%', maxWidth: 720, maxHeight: '85vh', display: 'flex', flexDirection: 'column', gap: 16, padding: 0, overflow: 'hidden' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border)' },
  modalTitle: { fontSize: 17, fontWeight: 700 },
  modalFooter: { padding: '16px 24px', borderTop: '1px solid var(--border)' },
  previewScroll: { flex: 1, overflowY: 'auto', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 12 },
  warnBox: { background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8, padding: '12px 16px', fontSize: 13, color: 'var(--warning)' },
  previewQ: { display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 16px' },
  previewQText: { fontWeight: 600, fontSize: 14 },
  previewOpts: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 13 },
  previewOpt: {},
  previewExp: { fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' },
};

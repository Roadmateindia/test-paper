import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { adminGetWithdrawals, adminProcessWithdrawal } from '../../utils/api';

const STATUS_BADGE = { pending: 'badge-warning', paid: 'badge-success', rejected: 'badge-danger' };

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [processing, setProcessing] = useState(null);
  const [note, setNote] = useState('');
  const [acting, setActing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    adminGetWithdrawals(filter).then(r => setWithdrawals(r.data.withdrawals)).finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const handleProcess = async (approved) => {
    setActing(true);
    try {
      await adminProcessWithdrawal(processing.id, approved, note);
      toast.success(approved ? 'Marked as paid' : 'Rejected & amount refunded');
      setProcessing(null); setNote(''); load();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setActing(false); }
  };

  const FILTERS = ['pending', 'paid', 'rejected', ''];
  const FILTER_LABELS = { pending: 'Pending', paid: 'Paid', rejected: 'Rejected', '': 'All' };

  return (
    <div style={s.page}>
      <h1 style={s.title}>Withdrawal Requests</h1>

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
            <tr>{['User', 'Amount', 'UPI ID', 'Status', 'Requested', 'Actions'].map(h => <th key={h} style={s.th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={s.tdCenter}><div className="loader" style={{ margin: 'auto' }} /></td></tr>
            ) : withdrawals.length === 0 ? (
              <tr><td colSpan={6} style={s.tdCenter}>No withdrawal requests</td></tr>
            ) : withdrawals.map(w => (
              <tr key={w.id} style={s.tr}>
                <td style={s.td}>
                  <div style={s.userName}>{w.name}</div>
                  <div style={s.userMobile}>{w.mobile}</div>
                </td>
                <td style={s.td}>
                  <span style={s.amount}>₹{parseFloat(w.amount).toFixed(2)}</span>
                </td>
                <td style={s.td}><code style={s.upi}>{w.upi_id}</code></td>
                <td style={s.td}>
                  <span className={`badge ${STATUS_BADGE[w.status] || ''}`}>{w.status}</span>
                </td>
                <td style={s.td}>{new Date(w.created_at).toLocaleDateString()}</td>
                <td style={s.td}>
                  {w.status === 'pending' && (
                    <button onClick={() => setProcessing(w)} className="btn btn-ghost btn-sm">Process</button>
                  )}
                  {w.admin_note && <span style={s.noteIcon} title={w.admin_note}>📝</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {processing && (
        <div style={s.overlay} onClick={() => { setProcessing(null); setNote(''); }}>
          <div className="card fade-in" style={s.modalBox} onClick={e => e.stopPropagation()}>
            <h2 style={s.modalTitle}>Process Withdrawal</h2>

            <div style={s.infoBox}>
              <div style={s.infoRow}><span style={s.infoLabel}>User</span><span>{processing.name} ({processing.mobile})</span></div>
              <div style={s.infoRow}>
                <span style={s.infoLabel}>Amount</span>
                <span style={s.amount}>₹{parseFloat(processing.amount).toFixed(2)}</span>
              </div>
              <div style={s.infoRow}><span style={s.infoLabel}>UPI</span><code style={s.upi}>{processing.upi_id}</code></div>
            </div>

            <div style={s.formGroup}>
              <label style={s.label}>Admin note (optional)</label>
              <textarea value={note} onChange={e => setNote(e.target.value)}
                rows={3} className="input-field" style={{ resize: 'vertical' }}
                placeholder="Payment reference, UTR number, or reason for rejection…" />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setProcessing(null); setNote(''); }}>Cancel</button>
              <button className="btn btn-danger" style={{ flex: 1 }} disabled={acting} onClick={() => handleProcess(false)}>
                {acting ? '…' : 'Reject & Refund'}
              </button>
              <button className="btn btn-success" style={{ flex: 1 }} disabled={acting} onClick={() => handleProcess(true)}>
                {acting ? '…' : 'Mark Paid ✓'}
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
  title: { fontSize: 26, fontWeight: 800, fontFamily: 'Sora' },
  filters: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  tableWrap: { overflowX: 'auto', borderRadius: 'var(--radius)', border: '1px solid var(--border)' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th: { padding: '12px 16px', textAlign: 'left', background: 'var(--bg-elevated)', color: 'var(--text-muted)', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border)' },
  tr: { borderBottom: '1px solid var(--border)' },
  td: { padding: '12px 16px', verticalAlign: 'middle' },
  tdCenter: { padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)' },
  userName: { fontWeight: 600 },
  userMobile: { fontSize: 12, color: 'var(--text-muted)', marginTop: 2 },
  amount: { fontFamily: 'Sora', fontWeight: 700, color: 'var(--success)', fontSize: 15 },
  upi: { fontFamily: 'monospace', fontSize: 12, color: 'var(--text-muted)' },
  noteIcon: { fontSize: 14, marginLeft: 8, cursor: 'default' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16 },
  modalBox: { width: '100%', maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 16 },
  modalTitle: { fontSize: 20, fontWeight: 700, fontFamily: 'Sora' },
  infoBox: { background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 },
  infoRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 },
  infoLabel: { color: 'var(--text-muted)', fontWeight: 600 },
  formGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' },
};

import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import { getWallet, requestWithdrawal } from '../utils/api';

export default function WalletPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ amount: '', upi_id: '' });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    getWallet().then(r => setData(r.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const handleWithdraw = async () => {
    if (!form.amount || !form.upi_id) { toast.error('Fill all fields'); return; }
    setSubmitting(true);
    try {
      await requestWithdrawal(parseFloat(form.amount), form.upi_id);
      toast.success('Withdrawal request submitted!');
      setModal(false);
      setForm({ amount: '', upi_id: '' });
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div style={s.center}><div className="loader" /></div>;

  const { wallet, transactions, withdrawals } = data;
  const bal = parseFloat(wallet.balance);
  const pendingWDs = withdrawals.filter(w => w.status === 'pending');
  const doneWDs = withdrawals.filter(w => w.status !== 'pending');

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.container}>
        <h1 style={s.title}>My Wallet</h1>

        {/* Balance card */}
        <div style={s.balanceCard}>
          <p style={s.balLabel}>Available Balance</p>
          <div style={s.balAmount}>₹{bal.toFixed(2)}</div>
          <div style={s.balMeta}>
            <span>Earned: <strong style={{ color: 'var(--success)' }}>₹{parseFloat(wallet.total_earned).toFixed(2)}</strong></span>
            <span>Withdrawn: <strong>₹{parseFloat(wallet.total_withdrawn).toFixed(2)}</strong></span>
          </div>
          <button onClick={() => setModal(true)} disabled={bal < 10} className="btn btn-primary" style={{ marginTop: 8, alignSelf: 'flex-start' }}>
            Withdraw to UPI
          </button>
          {bal < 10 && <p style={s.minHint}>Minimum withdrawal is ₹10</p>}
        </div>

        {/* Pending withdrawals */}
        {pendingWDs.length > 0 && (
          <div style={s.pendingBox}>
            <p style={{ fontWeight: 600, marginBottom: 8, color: 'var(--warning)' }}>Pending Withdrawals</p>
            {pendingWDs.map(w => (
              <div key={w.id} style={s.pendingRow}>
                <span>₹{w.amount} → {w.upi_id}</span>
                <span className="badge badge-warning">Processing</span>
              </div>
            ))}
          </div>
        )}

        {/* Transactions */}
        <div>
          <h2 style={s.sectionTitle}>Transaction History</h2>
          {transactions.length === 0 ? (
            <div className="card" style={s.empty}>
              No transactions yet. Create and sell papers to earn!
            </div>
          ) : (
            <div style={s.txList}>
              {transactions.map(t => (
                <div key={t.id} className="card" style={s.txCard}>
                  <div>
                    <div style={s.txDesc}>{t.description}</div>
                    <div style={s.txDate}>{new Date(t.created_at).toLocaleDateString()}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ ...s.txAmount, color: t.type === 'credit' ? 'var(--success)' : 'var(--danger)' }}>
                      {t.type === 'credit' ? '+' : '−'}₹{parseFloat(t.amount).toFixed(2)}
                    </div>
                    <div style={s.txBal}>Bal: ₹{parseFloat(t.balance_after).toFixed(2)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Withdrawal history */}
        {doneWDs.length > 0 && (
          <div>
            <h2 style={s.sectionTitle}>Withdrawal History</h2>
            <div style={s.txList}>
              {doneWDs.map(w => (
                <div key={w.id} className="card" style={s.txCard}>
                  <div>
                    <div style={s.txDesc}>₹{w.amount} → {w.upi_id}</div>
                    <div style={s.txDate}>{new Date(w.created_at).toLocaleDateString()}</div>
                  </div>
                  <span className={`badge ${w.status === 'paid' ? 'badge-success' : 'badge-danger'}`}>{w.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {modal && (
        <div style={s.overlay} onClick={() => setModal(false)}>
          <div className="card fade-in" style={s.modalBox} onClick={e => e.stopPropagation()}>
            <h2 style={s.modalTitle}>Withdraw to UPI</h2>
            <p style={s.modalSub}>Available: ₹{bal.toFixed(2)} · Minimum ₹10</p>
            <div style={s.formGroup}>
              <label style={s.label}>Amount (₹)</label>
              <input type="number" value={form.amount} max={bal} min={10}
                onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="input-field" />
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>UPI ID</label>
              <input value={form.upi_id} placeholder="name@upi"
                onChange={e => setForm(f => ({ ...f, upi_id: e.target.value }))} className="input-field" />
            </div>
            <p style={s.modalHint}>Withdrawals are processed within 2–3 business days.</p>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} disabled={submitting} onClick={handleWithdraw}>
                {submitting ? '…' : 'Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg)' },
  container: { maxWidth: 640, margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 28 },
  center: { minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Sora', fontSize: 26, fontWeight: 800 },
  balanceCard: {
    background: 'linear-gradient(135deg, rgba(108,71,255,0.2) 0%, rgba(155,89,182,0.2) 100%)',
    border: '1px solid rgba(108,71,255,0.3)', borderRadius: 'var(--radius)', padding: '28px 24px',
    display: 'flex', flexDirection: 'column', gap: 10,
  },
  balLabel: { color: 'var(--text-muted)', fontSize: 14 },
  balAmount: { fontFamily: 'Sora', fontSize: 48, fontWeight: 800, lineHeight: 1 },
  balMeta: { display: 'flex', gap: 24, fontSize: 14, color: 'var(--text-muted)' },
  minHint: { fontSize: 12, color: 'var(--text-muted)' },
  pendingBox: { background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 'var(--radius)', padding: '16px 20px' },
  pendingRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 },
  sectionTitle: { fontFamily: 'Sora', fontSize: 18, fontWeight: 700, marginBottom: 12 },
  txList: { display: 'flex', flexDirection: 'column', gap: 8 },
  txCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px' },
  txDesc: { fontWeight: 500, fontSize: 14 },
  txDate: { fontSize: 12, color: 'var(--text-muted)', marginTop: 2 },
  txAmount: { fontWeight: 700, fontSize: 16 },
  txBal: { fontSize: 12, color: 'var(--text-muted)' },
  empty: { textAlign: 'center', color: 'var(--text-muted)', padding: '32px 24px' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 },
  modalBox: { width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 16 },
  modalTitle: { fontFamily: 'Sora', fontSize: 20, fontWeight: 700 },
  modalSub: { color: 'var(--text-muted)', fontSize: 13 },
  modalHint: { fontSize: 12, color: 'var(--text-muted)' },
  formGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' },
};

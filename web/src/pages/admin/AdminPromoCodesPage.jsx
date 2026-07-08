import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  adminGetPromoCodes, adminCreatePromoCode, adminDeactivatePromoCode, adminGetSubscriptions,
} from '../../utils/api';

export default function AdminPromoCodesPage() {
  const [codes, setCodes] = useState([]);
  const [subs, setSubs] = useState([]);
  const [tab, setTab] = useState('codes');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ code: '', max_uses: 1, expires_at: '' });
  const [saving, setSaving] = useState(false);

  const loadCodes = useCallback(() => {
    adminGetPromoCodes().then(r => setCodes(r.data.codes));
  }, []);

  useEffect(() => { loadCodes(); }, [loadCodes]);
  useEffect(() => {
    if (tab === 'subs') adminGetSubscriptions().then(r => setSubs(r.data.subscriptions));
  }, [tab]);

  const handleCreate = async () => {
    if (!form.code) { toast.error('Code required'); return; }
    setSaving(true);
    try {
      await adminCreatePromoCode(form);
      toast.success('Promo code created');
      setModal(false);
      setForm({ code: '', max_uses: 1, expires_at: '' });
      loadCodes();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleDeactivate = async (id) => {
    if (!confirm('Deactivate this code?')) return;
    try { await adminDeactivatePromoCode(id); toast.success('Deactivated'); loadCodes(); }
    catch { toast.error('Failed'); }
  };

  const TABS = [['codes', 'Promo Codes'], ['subs', 'Subscriptions']];

  return (
    <div style={s.page}>
      <div style={s.headerRow}>
        <h1 style={s.title}>Subscriptions &amp; Promo Codes</h1>
        <button onClick={() => setModal(true)} className="btn btn-primary btn-sm">+ New Code</button>
      </div>

      <div style={s.tabs}>
        {TABS.map(([v, l]) => (
          <button key={v} onClick={() => setTab(v)}
            className={tab === v ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'codes' && (
        <div style={s.tableWrap}>
          <table style={s.table}>
            <thead>
              <tr>{['Code', 'Uses', 'Max Uses', 'Expires', 'Status', 'Actions'].map(h => <th key={h} style={s.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {codes.length === 0 ? (
                <tr><td colSpan={6} style={s.tdCenter}>No promo codes yet</td></tr>
              ) : codes.map(c => (
                <tr key={c.id} style={s.tr}>
                  <td style={s.td}><code style={s.code}>{c.code}</code></td>
                  <td style={{ ...s.td, textAlign: 'center' }}>{c.uses}</td>
                  <td style={{ ...s.td, textAlign: 'center' }}>{c.max_uses === -1 ? '∞' : c.max_uses}</td>
                  <td style={s.td}>{c.expires_at ? new Date(c.expires_at).toLocaleDateString() : 'Never'}</td>
                  <td style={s.td}>
                    <span className={`badge ${c.is_active ? 'badge-success' : 'badge-warning'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={s.td}>
                    {c.is_active && (
                      <button onClick={() => handleDeactivate(c.id)} className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }}>
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'subs' && (
        <div style={s.tableWrap}>
          <table style={s.table}>
            <thead>
              <tr>{['User', 'Mobile', 'Plan', 'Code Used', 'Status', 'Activated'].map(h => <th key={h} style={s.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {subs.length === 0 ? (
                <tr><td colSpan={6} style={s.tdCenter}>No subscriptions yet</td></tr>
              ) : subs.map(sub => (
                <tr key={sub.id} style={s.tr}>
                  <td style={s.td}>{sub.name}</td>
                  <td style={s.td}>{sub.mobile}</td>
                  <td style={{ ...s.td, textTransform: 'capitalize' }}>{sub.plan_type}</td>
                  <td style={s.td}>{sub.promo_code ? <code style={s.code}>{sub.promo_code}</code> : '—'}</td>
                  <td style={s.td}>
                    <span className={`badge ${sub.status === 'active' ? 'badge-success' : 'badge-danger'}`}>{sub.status}</span>
                  </td>
                  <td style={s.td}>{new Date(sub.activated_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <div style={s.overlay} onClick={() => setModal(false)}>
          <div className="card fade-in" style={s.modalBox} onClick={e => e.stopPropagation()}>
            <h2 style={s.modalTitle}>Create Promo Code</h2>
            <div style={s.formGroup}>
              <label style={s.label}>Code *</label>
              <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="e.g. LAUNCH2025" className="input-field" style={{ fontFamily: 'monospace', letterSpacing: 1 }} />
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>Max Uses (-1 = unlimited)</label>
              <input type="number" value={form.max_uses}
                onChange={e => setForm(f => ({ ...f, max_uses: parseInt(e.target.value) || 1 }))} className="input-field" />
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>Expires (optional)</label>
              <input type="date" value={form.expires_at}
                onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} className="input-field" />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} disabled={saving} onClick={handleCreate}>
                {saving ? 'Creating…' : 'Create Code'}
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
  headerRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontSize: 26, fontWeight: 800, fontFamily: 'Sora' },
  tabs: { display: 'flex', gap: 8 },
  tableWrap: { overflowX: 'auto', borderRadius: 'var(--radius)', border: '1px solid var(--border)' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th: { padding: '12px 16px', textAlign: 'left', background: 'var(--bg-elevated)', color: 'var(--text-muted)', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border)' },
  tr: { borderBottom: '1px solid var(--border)' },
  td: { padding: '12px 16px', verticalAlign: 'middle' },
  tdCenter: { padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)' },
  code: { fontFamily: 'monospace', background: 'var(--bg-elevated)', padding: '2px 8px', borderRadius: 4, fontSize: 13, letterSpacing: 1, color: 'var(--primary-light)' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16 },
  modalBox: { width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 16 },
  modalTitle: { fontSize: 20, fontWeight: 700, fontFamily: 'Sora' },
  formGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' },
};

import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminGetInstitutes, adminCreateInstitute, adminUpdateInstitute } from '../../utils/api';

const EMPTY = { name: '', code: '', address: '', contactMobile: '', contactEmail: '' };

export default function AdminInstitutesPage() {
  const [institutes, setInstitutes] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = () => adminGetInstitutes().then(r => setInstitutes(r.data.institutes));
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(EMPTY); setModal('create'); };
  const openEdit = (i) => {
    setForm({ name: i.name, code: i.code, address: i.address || '', contactMobile: i.contact_mobile || '', contactEmail: i.contact_email || '' });
    setModal(i);
  };

  const handleSave = async () => {
    if (!form.name || !form.code) { toast.error('Name and code required'); return; }
    setSaving(true);
    try {
      if (modal === 'create') { await adminCreateInstitute(form); toast.success('Institute created'); }
      else { await adminUpdateInstitute(modal.id, form); toast.success('Institute updated'); }
      setModal(null); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const toggle = async (i) => {
    await adminUpdateInstitute(i.id, { isActive: !i.is_active });
    toast.success(i.is_active ? 'Deactivated' : 'Activated');
    load();
  };

  const f = (key) => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) });

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Institutes</h1>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>{institutes.length} total</div>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Institute</button>
      </div>

      <div style={styles.grid}>
        {institutes.map(i => (
          <div key={i.id} className="card" style={{ ...styles.card, opacity: i.is_active ? 1 : 0.5 }}>
            <div style={styles.cardHeader}>
              <div>
                <div style={styles.name}>{i.name}</div>
                <div style={styles.code}>Code: {i.code}</div>
              </div>
              <span className={`badge badge-${i.is_active ? 'success' : 'danger'}`}>{i.is_active ? 'Active' : 'Off'}</span>
            </div>
            {i.address && <div style={styles.meta}>📍 {i.address}</div>}
            {i.contact_mobile && <div style={styles.meta}>📞 {i.contact_mobile}</div>}
            {i.contact_email && <div style={styles.meta}>✉️ {i.contact_email}</div>}
            <div style={styles.meta}>👥 {i.user_count} users</div>
            <div style={styles.cardFooter}>
              <button className="btn btn-outline btn-sm" onClick={() => openEdit(i)}>Edit</button>
              <button className={`btn btn-sm ${i.is_active ? 'btn-danger' : 'btn-success'}`} onClick={() => toggle(i)}>
                {i.is_active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {modal !== null && (
        <div style={styles.overlay}>
          <div className="card fade-in" style={styles.modal}>
            <h2>{modal === 'create' ? 'Add Institute' : 'Edit Institute'}</h2>
            <div style={styles.formGroup}><label style={styles.label}>Name *</label><input className="input-field" {...f('name')} /></div>
            <div style={styles.formGroup}><label style={styles.label}>Code * (unique)</label><input className="input-field" {...f('code')} placeholder="e.g. IIT-D" /></div>
            <div style={styles.formGroup}><label style={styles.label}>Address</label><textarea className="input-field" rows={2} {...f('address')} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={styles.formGroup}><label style={styles.label}>Contact Mobile</label><input className="input-field" {...f('contactMobile')} /></div>
              <div style={styles.formGroup}><label style={styles.label}>Contact Email</label><input className="input-field" type="email" {...f('contactEmail')} /></div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 2 }} disabled={saving} onClick={handleSave}>
                {saving ? <span className="loader" style={{ width: 18, height: 18 }} /> : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 20 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 26, fontWeight: 800 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 },
  card: { display: 'flex', flexDirection: 'column', gap: 8 },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontWeight: 700, fontSize: 16 },
  code: { fontSize: 12, color: 'var(--text-muted)', marginTop: 2 },
  meta: { fontSize: 13, color: 'var(--text-muted)' },
  cardFooter: { display: 'flex', gap: 8, marginTop: 8 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16 },
  modal: { width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 14 },
  formGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' },
};

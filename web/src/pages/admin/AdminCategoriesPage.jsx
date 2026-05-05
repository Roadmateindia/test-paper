import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  adminGetCategories, adminCreateCategory, adminUpdateCategory,
  adminGetSubjects, adminCreateSubject, adminUpdateSubject,
} from '../../utils/api';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedCat, setSelectedCat] = useState(null);
  const [catModal, setCatModal] = useState(null);
  const [subModal, setSubModal] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', slug: '', description: '', sortOrder: 0 });
  const [subForm, setSubForm] = useState({ name: '', slug: '', categoryId: '' });
  const [saving, setSaving] = useState(false);

  const loadCategories = () => adminGetCategories().then(r => setCategories(r.data.categories));
  const loadSubjects = (catId) => adminGetSubjects({ categoryId: catId }).then(r => setSubjects(r.data.subjects));

  useEffect(() => { loadCategories(); }, []);
  useEffect(() => { if (selectedCat) loadSubjects(selectedCat.id); }, [selectedCat]);

  const openCatCreate = () => { setCatForm({ name: '', slug: '', description: '', sortOrder: 0 }); setCatModal('create'); };
  const openCatEdit = (c) => { setCatForm({ name: c.name, slug: c.slug, description: c.description || '', sortOrder: c.sort_order }); setCatModal(c); };

  const saveCat = async () => {
    if (!catForm.name || !catForm.slug) { toast.error('Name and slug required'); return; }
    setSaving(true);
    try {
      if (catModal === 'create') { await adminCreateCategory(catForm); toast.success('Category created'); }
      else { await adminUpdateCategory(catModal.id, catForm); toast.success('Category updated'); }
      setCatModal(null); loadCategories();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const toggleCat = async (c) => {
    await adminUpdateCategory(c.id, { isActive: !c.is_active });
    toast.success(c.is_active ? 'Deactivated' : 'Activated');
    loadCategories();
  };

  const openSubCreate = () => { setSubForm({ name: '', slug: '', categoryId: selectedCat?.id || '' }); setSubModal('create'); };
  const openSubEdit = (s) => { setSubForm({ name: s.name, slug: s.slug, categoryId: s.category_id }); setSubModal(s); };

  const saveSub = async () => {
    if (!subForm.name || !subForm.slug) { toast.error('Name and slug required'); return; }
    setSaving(true);
    try {
      if (subModal === 'create') { await adminCreateSubject(subForm); toast.success('Subject created'); }
      else { await adminUpdateSubject(subModal.id, subForm); toast.success('Subject updated'); }
      setSubModal(null); if (selectedCat) loadSubjects(selectedCat.id);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const toggleSub = async (s) => {
    await adminUpdateSubject(s.id, { isActive: !s.is_active });
    toast.success(s.is_active ? 'Deactivated' : 'Activated');
    if (selectedCat) loadSubjects(selectedCat.id);
  };

  return (
    <div style={styles.page}>
      <h1 style={styles.title}>Categories & Subjects</h1>

      <div style={styles.layout}>
        {/* Categories */}
        <div style={styles.panel}>
          <div style={styles.panelHeader}>
            <h2 style={styles.panelTitle}>Categories ({categories.length})</h2>
            <button className="btn btn-primary btn-sm" onClick={openCatCreate}>+ Add</button>
          </div>
          <div style={styles.list}>
            {categories.map(c => (
              <div key={c.id}
                style={{ ...styles.listItem, ...(selectedCat?.id === c.id ? styles.listItemActive : {}), opacity: c.is_active ? 1 : 0.5 }}
                onClick={() => setSelectedCat(c)}
              >
                <div style={{ flex: 1 }}>
                  <div style={styles.itemName}>{c.name}</div>
                  <div style={styles.itemMeta}>{c.subject_count} subjects · {c.question_count} questions</div>
                </div>
                <div style={styles.itemActions} onClick={e => e.stopPropagation()}>
                  <button className="btn btn-ghost btn-sm" onClick={() => openCatEdit(c)}>✏️</button>
                  <button className={`btn btn-sm ${c.is_active ? 'btn-success' : 'btn-outline'}`} onClick={() => toggleCat(c)}>
                    {c.is_active ? '✓' : '○'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Subjects */}
        <div style={styles.panel}>
          <div style={styles.panelHeader}>
            <h2 style={styles.panelTitle}>
              {selectedCat ? `${selectedCat.name} — Subjects` : 'Select a category'}
            </h2>
            {selectedCat && <button className="btn btn-primary btn-sm" onClick={openSubCreate}>+ Add</button>}
          </div>
          {!selectedCat ? (
            <div style={styles.empty}>← Click a category to view its subjects</div>
          ) : (
            <div style={styles.list}>
              {subjects.length === 0 && <div style={styles.empty}>No subjects yet</div>}
              {subjects.map(s => (
                <div key={s.id} style={{ ...styles.listItem, opacity: s.is_active ? 1 : 0.5 }}>
                  <div style={{ flex: 1 }}>
                    <div style={styles.itemName}>{s.name}</div>
                    <div style={styles.itemMeta}>{s.question_count} questions · slug: {s.slug}</div>
                  </div>
                  <div style={styles.itemActions}>
                    <button className="btn btn-ghost btn-sm" onClick={() => openSubEdit(s)}>✏️</button>
                    <button className={`btn btn-sm ${s.is_active ? 'btn-success' : 'btn-outline'}`} onClick={() => toggleSub(s)}>
                      {s.is_active ? '✓' : '○'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category Modal */}
      {catModal !== null && (
        <Modal title={catModal === 'create' ? 'Add Category' : 'Edit Category'} onClose={() => setCatModal(null)} onSave={saveCat} saving={saving}>
          <Field label="Name *"><input className="input-field" value={catForm.name} onChange={e => setCatForm(p => ({ ...p, name: e.target.value }))} /></Field>
          <Field label="Slug *"><input className="input-field" value={catForm.slug} onChange={e => setCatForm(p => ({ ...p, slug: e.target.value }))} placeholder="e.g. ssc-cgl" /></Field>
          <Field label="Description"><textarea className="input-field" rows={2} value={catForm.description} onChange={e => setCatForm(p => ({ ...p, description: e.target.value }))} /></Field>
          <Field label="Sort Order"><input className="input-field" type="number" value={catForm.sortOrder} onChange={e => setCatForm(p => ({ ...p, sortOrder: parseInt(e.target.value) || 0 }))} /></Field>
        </Modal>
      )}

      {/* Subject Modal */}
      {subModal !== null && (
        <Modal title={subModal === 'create' ? 'Add Subject' : 'Edit Subject'} onClose={() => setSubModal(null)} onSave={saveSub} saving={saving}>
          <Field label="Name *"><input className="input-field" value={subForm.name} onChange={e => setSubForm(p => ({ ...p, name: e.target.value }))} /></Field>
          <Field label="Slug *"><input className="input-field" value={subForm.slug} onChange={e => setSubForm(p => ({ ...p, slug: e.target.value }))} placeholder="e.g. general-knowledge" /></Field>
        </Modal>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>{label}</label>{children}</div>;
}

function Modal({ title, onClose, onSave, saving, children }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16 }}>
      <div className="card fade-in" style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2>{title}</h2>
        {children}
        <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
          <button className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" style={{ flex: 2 }} disabled={saving} onClick={onSave}>
            {saving ? <span className="loader" style={{ width: 18, height: 18 }} /> : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 24 },
  title: { fontSize: 26, fontWeight: 800 },
  layout: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 },
  panel: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column' },
  panelHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)' },
  panelTitle: { fontSize: 15, fontWeight: 700 },
  list: { display: 'flex', flexDirection: 'column', overflowY: 'auto', maxHeight: 480 },
  listItem: { display: 'flex', alignItems: 'center', padding: '14px 20px', borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.15s', gap: 8 },
  listItemActive: { background: 'rgba(108,71,255,0.1)' },
  itemName: { fontWeight: 600, fontSize: 14 },
  itemMeta: { fontSize: 12, color: 'var(--text-muted)', marginTop: 2 },
  itemActions: { display: 'flex', gap: 6 },
  empty: { padding: 24, color: 'var(--text-muted)', fontSize: 14, textAlign: 'center' },
};

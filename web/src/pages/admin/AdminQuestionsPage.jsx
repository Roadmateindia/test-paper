import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  adminGetQuestions, adminCreateQuestion, adminUpdateQuestion, adminDeleteQuestion,
  adminGetCategories, adminGetSubjects,
} from '../../utils/api';

const EMPTY = { categoryId: '', subjectId: '', questionText: '', optionA: '', optionB: '', optionC: '', optionD: '', correctOption: 'A', difficulty: 'medium', explanation: '', source: '' };

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ categoryId: '', subjectId: '', difficulty: '', search: '' });
  const [categories, setCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | question object
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const LIMIT = 20;

  const loadQuestions = useCallback(() => {
    setLoading(true);
    adminGetQuestions({ page, limit: LIMIT, ...filters })
      .then(r => { setQuestions(r.data.questions); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => { loadQuestions(); }, [loadQuestions]);

  useEffect(() => {
    adminGetCategories().then(r => setCategories(r.data.categories));
  }, []);

  useEffect(() => {
    if (filters.categoryId) {
      adminGetSubjects({ categoryId: filters.categoryId }).then(r => setSubjects(r.data.subjects));
    } else {
      setSubjects([]);
    }
  }, [filters.categoryId]);

  const openCreate = () => { setForm(EMPTY); setModal('create'); };
  const openEdit = (q) => {
    setForm({
      categoryId: q.category_id || '', subjectId: q.subject_id || '',
      questionText: q.question_text, optionA: q.option_a, optionB: q.option_b,
      optionC: q.option_c, optionD: q.option_d, correctOption: q.correct_option,
      difficulty: q.difficulty, explanation: q.explanation || '', source: q.source || '',
    });
    setModal(q);
  };

  const handleSave = async () => {
    if (!form.categoryId || !form.questionText || !form.optionA || !form.optionB || !form.optionC || !form.optionD) {
      toast.error('Fill all required fields'); return;
    }
    setSaving(true);
    try {
      if (modal === 'create') {
        await adminCreateQuestion(form);
        toast.success('Question created');
      } else {
        await adminUpdateQuestion(modal.id, form);
        toast.success('Question updated');
      }
      setModal(null);
      loadQuestions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setSaving(false); }
  };

  const handleToggle = async (q) => {
    await adminUpdateQuestion(q.id, { isActive: !q.is_active });
    toast.success(q.is_active ? 'Deactivated' : 'Activated');
    loadQuestions();
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Questions</h1>
          <div style={styles.sub}>{total} total</div>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Question</button>
      </div>

      {/* Filters */}
      <div style={styles.filters}>
        <input className="input-field" style={{ flex: 2 }} placeholder="Search question text..." value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value, subjectId: '' })) } />
        <select className="input-field" style={{ flex: 1 }} value={filters.categoryId}
          onChange={e => setFilters(f => ({ ...f, categoryId: e.target.value, subjectId: '' }))}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input-field" style={{ flex: 1 }} value={filters.subjectId}
          onChange={e => setFilters(f => ({ ...f, subjectId: e.target.value }))}>
          <option value="">All Subjects</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="input-field" style={{ flex: 1 }} value={filters.difficulty}
          onChange={e => setFilters(f => ({ ...f, difficulty: e.target.value }))}>
          <option value="">All Difficulty</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      {/* Table */}
      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr>
              {['Question', 'Category', 'Subject', 'Difficulty', 'Answer', 'Active', 'Actions'].map(h => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ ...styles.td, textAlign: 'center', padding: 32 }}><div className="loader" style={{ width: 28, height: 28 }} /></td></tr>
            ) : questions.map(q => (
              <tr key={q.id} style={{ ...styles.tr, opacity: q.is_active ? 1 : 0.5 }}>
                <td style={{ ...styles.td, maxWidth: 320 }}>
                  <div style={styles.qText}>{q.question_text}</div>
                </td>
                <td style={styles.td}>{q.category_name}</td>
                <td style={styles.td}>{q.subject_name || '—'}</td>
                <td style={styles.td}>
                  <span className={`badge badge-${q.difficulty === 'easy' ? 'success' : q.difficulty === 'hard' ? 'danger' : 'warning'}`}>
                    {q.difficulty}
                  </span>
                </td>
                <td style={styles.td}><span className="badge badge-primary">{q.correct_option}</span></td>
                <td style={styles.td}>
                  <button className={`btn btn-sm ${q.is_active ? 'btn-success' : 'btn-outline'}`} onClick={() => handleToggle(q)}>
                    {q.is_active ? 'Active' : 'Off'}
                  </button>
                </td>
                <td style={styles.td}>
                  <button className="btn btn-outline btn-sm" onClick={() => openEdit(q)}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={styles.pagination}>
          <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
          <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>Page {page} / {totalPages}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
        </div>
      )}

      {/* Modal */}
      {modal !== null && (
        <QuestionModal
          form={form} setForm={setForm} onSave={handleSave} onClose={() => setModal(null)}
          saving={saving} isEdit={modal !== 'create'}
          categories={categories}
        />
      )}
    </div>
  );
}

function QuestionModal({ form, setForm, onSave, onClose, saving, isEdit, categories }) {
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    if (form.categoryId) {
      adminGetSubjects({ categoryId: form.categoryId }).then(r => setSubjects(r.data.subjects));
    } else setSubjects([]);
  }, [form.categoryId]);

  const f = (key) => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) });

  return (
    <div style={styles.overlay}>
      <div className="card fade-in" style={styles.modal}>
        <h2 style={{ marginBottom: 16 }}>{isEdit ? 'Edit Question' : 'Add Question'}</h2>
        <div style={styles.formGrid}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Category *</label>
            <select className="input-field" {...f('categoryId')}>
              <option value="">Select category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div style={styles.formGroup}>
            <label style={styles.label}>Subject</label>
            <select className="input-field" {...f('subjectId')}>
              <option value="">No subject</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Question Text *</label>
          <textarea className="input-field" rows={3} style={{ resize: 'vertical' }} {...f('questionText')} />
        </div>

        <div style={styles.formGrid}>
          {['A','B','C','D'].map(opt => (
            <div key={opt} style={styles.formGroup}>
              <label style={styles.label}>Option {opt} *</label>
              <input className="input-field" {...f(`option${opt}`)} />
            </div>
          ))}
        </div>

        <div style={styles.formGrid}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Correct Answer *</label>
            <select className="input-field" {...f('correctOption')}>
              {['A','B','C','D'].map(o => <option key={o} value={o}>Option {o}</option>)}
            </select>
          </div>
          <div style={styles.formGroup}>
            <label style={styles.label}>Difficulty</label>
            <select className="input-field" {...f('difficulty')}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Explanation</label>
          <textarea className="input-field" rows={2} style={{ resize: 'vertical' }} {...f('explanation')} />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Source</label>
          <input className="input-field" placeholder="e.g. SSC CGL 2023" {...f('source')} />
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <button className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" style={{ flex: 2 }} disabled={saving} onClick={onSave}>
            {saving ? <span className="loader" style={{ width: 18, height: 18 }} /> : isEdit ? 'Save Changes' : 'Create Question'}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 20 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 26, fontWeight: 800 },
  sub: { color: 'var(--text-muted)', fontSize: 14, marginTop: 2 },
  filters: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  tableWrap: { overflowX: 'auto', background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' },
  tr: { borderBottom: '1px solid var(--border)' },
  td: { padding: '12px 16px', fontSize: 14, color: 'var(--text)', verticalAlign: 'top' },
  qText: { maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  pagination: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16 },
  modal: { width: '100%', maxWidth: 620, maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  formGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' },
};

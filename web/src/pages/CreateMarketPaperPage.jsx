import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import { createMarketPaper, addMarketQuestion, deleteMarketQuestion, publishMarketPaper, getMarketPaperById } from '../utils/api';

const EMPTY_Q = { question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'A', explanation: '' };

export default function CreateMarketPaperPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');

  const [paperId, setPaperId] = useState(editId || null);
  const [info, setInfo] = useState({ title: '', description: '', subject: '', price: 0 });
  const [questions, setQuestions] = useState([]);
  const [qForm, setQForm] = useState(EMPTY_Q);
  const [step, setStep] = useState(editId ? 2 : 1);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (editId) {
      getMarketPaperById(editId).then(r => {
        const p = r.data.paper;
        setInfo({ title: p.title, description: p.description || '', subject: p.subject || '', price: p.price });
      });
    }
  }, [editId]);

  const handleCreatePaper = async () => {
    if (!info.title.trim()) { toast.error('Title required'); return; }
    setSaving(true);
    try {
      const r = await createMarketPaper(info);
      setPaperId(r.data.id);
      setStep(2);
      toast.success('Paper created! Now add questions.');
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleAddQuestion = async () => {
    if (!qForm.question_text || !qForm.option_a || !qForm.option_b) {
      toast.error('Fill question, option A, option B, and correct answer'); return;
    }
    setSaving(true);
    try {
      await addMarketQuestion(paperId, qForm);
      setQuestions(q => [...q, { ...qForm, id: Date.now() }]);
      setQForm(EMPTY_Q);
      toast.success('Question added');
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (qid) => {
    try {
      await deleteMarketQuestion(paperId, qid);
      setQuestions(q => q.filter(x => x.id !== qid));
    } catch { toast.error('Failed to remove'); }
  };

  const handlePublish = async () => {
    if (questions.length === 0) { toast.error('Add at least one question'); return; }
    setPublishing(true);
    try {
      await publishMarketPaper(paperId);
      toast.success('Paper submitted for review! You will be notified once approved.');
      navigate('/market');
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setPublishing(false); }
  };

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.container}>
        <div style={s.back}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/market')}>← Back to Marketplace</button>
        </div>
        <h1 style={s.title}>{editId ? 'Manage Paper' : 'Create Paper'}</h1>

        {/* Step 1 */}
        {step === 1 && (
          <div className="card" style={s.form}>
            <h2 style={s.sectionTitle}>Paper Details</h2>
            <div style={s.formGroup}>
              <label style={s.label}>Title *</label>
              <input value={info.title} onChange={e => setInfo(i => ({ ...i, title: e.target.value }))}
                placeholder="e.g. RAS 2024 Mock Paper" className="input-field" />
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>Subject</label>
              <input value={info.subject} onChange={e => setInfo(i => ({ ...i, subject: e.target.value }))}
                placeholder="e.g. History, Maths, GK" className="input-field" />
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>Description</label>
              <textarea value={info.description} onChange={e => setInfo(i => ({ ...i, description: e.target.value }))}
                placeholder="What's covered in this paper?" rows={3} className="input-field" style={{ resize: 'vertical' }} />
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>Price (₹) — set 0 for free</label>
              <input type="number" min={0} value={info.price}
                onChange={e => setInfo(i => ({ ...i, price: e.target.value }))} className="input-field" />
              {parseFloat(info.price) > 0 && (
                <p style={s.hint}>You earn 70% = ₹{(parseFloat(info.price) * 0.7).toFixed(0)} per sale</p>
              )}
            </div>
            <button onClick={handleCreatePaper} disabled={saving} className="btn btn-primary btn-full">
              {saving ? 'Creating…' : 'Create & Add Questions →'}
            </button>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div style={s.step2}>
            <div className="card" style={s.form}>
              <h2 style={s.sectionTitle}>Add Question</h2>
              <div style={s.formGroup}>
                <label style={s.label}>Question *</label>
                <textarea value={qForm.question_text} onChange={e => setQForm(q => ({ ...q, question_text: e.target.value }))}
                  placeholder="Enter the question" rows={3} className="input-field" style={{ resize: 'vertical' }} />
              </div>
              <div style={s.optionGrid}>
                {['a','b','c','d'].map(opt => (
                  <div key={opt} style={s.formGroup}>
                    <label style={s.label}>Option {opt.toUpperCase()} {opt === 'a' || opt === 'b' ? '*' : ''}</label>
                    <input value={qForm[`option_${opt}`]}
                      onChange={e => setQForm(q => ({ ...q, [`option_${opt}`]: e.target.value }))}
                      className="input-field" />
                  </div>
                ))}
              </div>
              <div style={s.optionGrid}>
                <div style={s.formGroup}>
                  <label style={s.label}>Correct Answer *</label>
                  <select value={qForm.correct_option}
                    onChange={e => setQForm(q => ({ ...q, correct_option: e.target.value }))}
                    className="input-field">
                    {['A','B','C','D'].map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div style={s.formGroup}>
                  <label style={s.label}>Explanation</label>
                  <input value={qForm.explanation}
                    onChange={e => setQForm(q => ({ ...q, explanation: e.target.value }))}
                    placeholder="Optional" className="input-field" />
                </div>
              </div>
              <button onClick={handleAddQuestion} disabled={saving} className="btn btn-success btn-full">
                {saving ? 'Adding…' : '+ Add Question'}
              </button>
            </div>

            {/* Questions list */}
            {questions.length > 0 && (
              <div style={s.qList}>
                <h3 style={s.qListTitle}>Added Questions ({questions.length})</h3>
                {questions.map((q, i) => (
                  <div key={q.id} className="card" style={s.qRow}>
                    <div style={{ flex: 1 }}>
                      <span style={s.qNum}>{i + 1}.</span> {q.question_text}
                      <span style={s.correctBadge}> ✓ {q.correct_option}</span>
                    </div>
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(q.id)}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => navigate('/market')}>Save Draft</button>
              <button className="btn btn-primary" style={{ flex: 2 }}
                disabled={publishing || questions.length === 0} onClick={handlePublish}>
                {publishing ? 'Submitting…' : 'Submit for Review'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg)' },
  container: { maxWidth: 680, margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 20 },
  back: {},
  title: { fontFamily: 'Sora', fontSize: 26, fontWeight: 800 },
  form: { display: 'flex', flexDirection: 'column', gap: 16 },
  step2: { display: 'flex', flexDirection: 'column', gap: 20 },
  sectionTitle: { fontFamily: 'Sora', fontSize: 18, fontWeight: 700 },
  formGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' },
  hint: { fontSize: 12, color: 'var(--success)', marginTop: 4 },
  optionGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  qList: { display: 'flex', flexDirection: 'column', gap: 8 },
  qListTitle: { fontSize: 15, fontWeight: 600, color: 'var(--text-muted)' },
  qRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', fontSize: 14 },
  qNum: { color: 'var(--text-muted)', fontWeight: 600 },
  correctBadge: { color: 'var(--success)', fontWeight: 600 },
};

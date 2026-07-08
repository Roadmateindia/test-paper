import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getMarketPaperForSolve, submitMarketPaperAttempt, getMarketPaperForReview } from '../utils/api';

export default function MarketPaperSolvePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [paper, setPaper] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [reviewData, setReviewData] = useState(null);
  const [mode, setMode] = useState('solve');

  useEffect(() => {
    getMarketPaperForSolve(id)
      .then(r => { setPaper(r.data.paper); setQuestions(r.data.questions); })
      .catch(e => { toast.error(e.response?.data?.message || 'Cannot access paper'); navigate('/market'); })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async () => {
    const answered = Object.keys(answers).length;
    if (answered < questions.length) {
      if (!confirm(`You've answered ${answered}/${questions.length} questions. Submit anyway?`)) return;
    }
    setSubmitting(true);
    try {
      const r = await submitMarketPaperAttempt(id, answers);
      setResult(r.data);
      setMode('result');
    } catch { toast.error('Submission failed'); }
    finally { setSubmitting(false); }
  };

  const loadReview = async () => {
    const r = await getMarketPaperForReview(id);
    setReviewData(r.data.questions);
    setMode('review');
  };

  if (loading) return <div style={s.center}><div className="loader" /></div>;

  // Result screen
  if (mode === 'result' && result) {
    const pct = result.score;
    const scoreColor = pct >= 70 ? 'var(--success)' : pct >= 40 ? 'var(--warning)' : 'var(--danger)';
    return (
      <div style={s.center}>
        <div className="card" style={s.resultCard}>
          <div style={s.resultEmoji}>{pct >= 70 ? '🏆' : pct >= 40 ? '👍' : '📚'}</div>
          <div style={{ ...s.resultScore, color: scoreColor }}>{pct}%</div>
          <p style={s.resultSub}>{result.correct} correct out of {result.total} questions</p>
          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={loadReview}>Review Answers</button>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => navigate('/market')}>Back</button>
          </div>
        </div>
      </div>
    );
  }

  // Review screen
  if (mode === 'review' && reviewData) {
    return (
      <div style={s.page}>
        <div style={s.container}>
          <div style={s.reviewHeader}>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/market')}>← Back</button>
            <h1 style={s.reviewTitle}>Review — {paper?.title}</h1>
          </div>
          {reviewData.map((q, i) => {
            const ua = answers[q.id]?.toUpperCase();
            const correct = ua === q.correct_option;
            const borderColor = correct ? 'var(--success)' : ua ? 'var(--danger)' : 'var(--border)';
            const bg = correct ? 'rgba(34,197,94,0.08)' : ua ? 'rgba(239,68,68,0.08)' : 'var(--bg-card)';
            return (
              <div key={q.id} style={{ ...s.reviewCard, borderColor, background: bg }}>
                <p style={s.reviewQText}>{i + 1}. {q.question_text}</p>
                <div style={s.optionGrid}>
                  {['a','b','c','d'].filter(o => q[`option_${o}`]).map(opt => {
                    const O = opt.toUpperCase();
                    const isCorrect = O === q.correct_option;
                    const isUser = O === ua;
                    return (
                      <div key={opt} style={{
                        ...s.reviewOpt,
                        background: isCorrect ? 'rgba(34,197,94,0.15)' : isUser ? 'rgba(239,68,68,0.15)' : 'var(--bg-elevated)',
                        color: isCorrect ? 'var(--success)' : isUser ? 'var(--danger)' : 'var(--text-muted)',
                        fontWeight: isCorrect || isUser ? 600 : 400,
                      }}>
                        {O}. {q[`option_${opt}`]} {isCorrect ? '✓' : isUser && !isCorrect ? '✗' : ''}
                      </div>
                    );
                  })}
                </div>
                {q.explanation && <p style={s.explanation}>💡 {q.explanation}</p>}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Solve screen
  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.solveHeader}>
          <h1 style={s.solveTitle}>{paper?.title}</h1>
          <span style={s.answeredCount}>{Object.keys(answers).length}/{questions.length} answered</span>
        </div>

        {questions.map((q, i) => (
          <div key={q.id} className="card" style={s.qCard}>
            <div style={s.qNum}>Question {i + 1}</div>
            <p style={s.qText}>{q.question_text}</p>
            <div style={s.options}>
              {['a','b','c','d'].filter(o => q[`option_${o}`]).map(opt => {
                const O = opt.toUpperCase();
                const selected = answers[q.id]?.toUpperCase() === O;
                return (
                  <button key={opt} onClick={() => setAnswers(a => ({ ...a, [q.id]: O }))}
                    style={{ ...s.option, ...(selected ? s.optionSelected : {}) }}>
                    <span style={{ ...s.optionLabel, ...(selected ? s.optionLabelSelected : {}) }}>{O}</span>
                    <span style={s.optionText}>{q[`option_${opt}`]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <button onClick={handleSubmit} disabled={submitting} className="btn btn-success btn-full btn-lg">
          {submitting ? 'Submitting…' : 'Submit Paper'}
        </button>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg)', paddingBottom: 32 },
  container: { maxWidth: 720, margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 16 },
  center: { minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
  resultCard: { textAlign: 'center', maxWidth: 380, width: '100%', display: 'flex', flexDirection: 'column', gap: 12, padding: 40 },
  resultEmoji: { fontSize: 52 },
  resultScore: { fontFamily: 'Sora', fontSize: 52, fontWeight: 800 },
  resultSub: { color: 'var(--text-muted)', fontSize: 15 },
  reviewHeader: { display: 'flex', alignItems: 'center', gap: 16, paddingTop: 8 },
  reviewTitle: { fontFamily: 'Sora', fontSize: 20, fontWeight: 700 },
  reviewCard: { border: '1px solid', borderRadius: 'var(--radius)', padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 },
  reviewQText: { fontWeight: 600, fontSize: 15, lineHeight: 1.6 },
  optionGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 },
  reviewOpt: { padding: '8px 12px', borderRadius: 'var(--radius-sm)', fontSize: 13 },
  explanation: { fontSize: 13, color: 'var(--text-muted)', borderTop: '1px solid var(--border)', paddingTop: 12 },
  solveHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 },
  solveTitle: { fontFamily: 'Sora', fontSize: 22, fontWeight: 800 },
  answeredCount: { fontSize: 13, color: 'var(--text-muted)' },
  qCard: { display: 'flex', flexDirection: 'column', gap: 16 },
  qNum: { fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' },
  qText: { fontSize: 17, fontWeight: 500, lineHeight: 1.65 },
  options: { display: 'flex', flexDirection: 'column', gap: 10 },
  option: { display: 'flex', alignItems: 'flex-start', gap: 14, padding: '14px 18px', background: 'var(--bg)', border: '1.5px solid var(--border)', borderRadius: 12, cursor: 'pointer', textAlign: 'left', color: 'var(--text)', width: '100%', transition: 'all 0.15s' },
  optionSelected: { borderColor: 'var(--primary)', background: 'rgba(108,71,255,0.1)' },
  optionLabel: { width: 32, height: 32, borderRadius: 9, background: 'rgba(108,71,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 },
  optionLabelSelected: { background: 'var(--primary)', color: '#fff' },
  optionText: { fontSize: 15, lineHeight: 1.5 },
};

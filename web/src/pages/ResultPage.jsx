import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTestResult } from '../utils/api';

export default function ResultPage() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    getTestResult(testId)
      .then(r => { setResult(r.data.result); setLoading(false); })
      .catch(() => setLoading(false));
  }, [testId]);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="loader" /></div>;
  if (!result) return null;

  const scoreColor = result.score >= 70 ? '#22C55E' : result.score >= 40 ? '#F59E0B' : '#EF4444';
  const scoreEmoji = result.score >= 70 ? '🏆' : result.score >= 40 ? '👍' : '💪';
  const mins = Math.floor((result.time_taken_seconds || 0) / 60);
  const secs = (result.time_taken_seconds || 0) % 60;

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Score Card */}
        <div className="card fade-in" style={styles.scoreCard}>
          <div style={styles.scoreEmoji}>{scoreEmoji}</div>
          <div style={{ ...styles.scoreValue, color: scoreColor }}>
            {parseFloat(result.score).toFixed(1)}%
          </div>
          <div style={styles.scoreLabel}>
            {result.score >= 70 ? 'Excellent!' : result.score >= 40 ? 'Good effort!' : 'Keep practicing!'}
          </div>
          <div style={styles.scoreGrid}>
            <div style={styles.scoreItem}>
              <span style={{ color: '#22C55E', fontSize: 20, fontWeight: 700 }}>{result.correct}</span>
              <span style={styles.scoreItemLabel}>Correct</span>
            </div>
            <div style={styles.scoreItem}>
              <span style={{ color: '#EF4444', fontSize: 20, fontWeight: 700 }}>{result.incorrect}</span>
              <span style={styles.scoreItemLabel}>Wrong</span>
            </div>
            <div style={styles.scoreItem}>
              <span style={{ color: '#8888AA', fontSize: 20, fontWeight: 700 }}>{result.skipped}</span>
              <span style={styles.scoreItemLabel}>Skipped</span>
            </div>
            <div style={styles.scoreItem}>
              <span style={{ fontSize: 20, fontWeight: 700 }}>{mins}:{String(secs).padStart(2,'0')}</span>
              <span style={styles.scoreItemLabel}>Time Taken</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={styles.actions}>
          <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => navigate('/dashboard')}>
            New Test 🚀
          </button>
          <button
            className="btn btn-outline btn-lg"
            style={{ flex: 1 }}
            onClick={() => setShowReview(r => !r)}
          >
            {showReview ? 'Hide' : 'Review'} Answers 📋
          </button>
        </div>

        {/* Question Review */}
        {showReview && result.questions && (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Question Review</h2>
            {result.questions.map((q, i) => {
              const isCorrect = q.is_correct;
              const isSkipped = q.user_answer == null;
              const borderColor = isSkipped ? '#2A2A3E' : isCorrect ? '#22C55E' : '#EF4444';
              const OPTIONS = ['A','B','C','D'];
              const optLabels = { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d };
              return (
                <div key={i} className="card" style={{ ...styles.reviewCard, borderColor }}>
                  <div style={styles.reviewHeader}>
                    <span className="badge badge-primary">Q{i + 1}</span>
                    <span className={`badge badge-${isSkipped ? 'warning' : isCorrect ? 'success' : 'danger'}`}>
                      {isSkipped ? 'Skipped' : isCorrect ? 'Correct' : 'Wrong'}
                    </span>
                  </div>
                  <p style={styles.reviewQuestion}>{q.question_text}</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {OPTIONS.map(opt => {
                      const isUserAnswer = q.user_answer === opt;
                      const isCorrectOpt = q.correct_option === opt;
                      let bg = 'transparent';
                      if (isCorrectOpt) bg = 'rgba(34,197,94,0.1)';
                      else if (isUserAnswer && !isCorrect) bg = 'rgba(239,68,68,0.1)';
                      return (
                        <div key={opt} style={{ ...styles.reviewOption, background: bg }}>
                          <span style={{ fontWeight: 700, color: isCorrectOpt ? '#22C55E' : '#8888AA' }}>{opt}.</span>
                          <span>{optLabels[opt]}</span>
                          {isCorrectOpt && <span style={{ marginLeft: 'auto', color: '#22C55E', fontSize: 12 }}>✓ Correct</span>}
                          {isUserAnswer && !isCorrect && <span style={{ marginLeft: 'auto', color: '#EF4444', fontSize: 12 }}>✗ Your answer</span>}
                        </div>
                      );
                    })}
                  </div>
                  {q.explanation && (
                    <div style={styles.explanation}>
                      💡 <em>{q.explanation}</em>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', background: 'var(--bg)', padding: '24px 16px' },
  container: { maxWidth: 700, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 },
  scoreCard: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '32px 16px', textAlign: 'center' },
  scoreEmoji: { fontSize: 52 },
  scoreValue: { fontFamily: 'Sora', fontSize: 64, fontWeight: 800, lineHeight: 1 },
  scoreLabel: { fontSize: 16, color: '#8888AA' },
  scoreGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, width: '100%', marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 20 },
  scoreItem: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 },
  scoreItemLabel: { fontSize: 12, color: '#8888AA' },
  actions: { display: 'flex', gap: 12 },
  reviewCard: { border: '2px solid', display: 'flex', flexDirection: 'column', gap: 12 },
  reviewHeader: { display: 'flex', gap: 8 },
  reviewQuestion: { fontSize: 16, fontWeight: 500, lineHeight: 1.6 },
  reviewOption: { display: 'flex', gap: 10, alignItems: 'center', padding: '8px 12px', borderRadius: 8, fontSize: 14 },
  explanation: { fontSize: 13, color: '#8888AA', background: 'var(--bg-elevated)', padding: '10px 14px', borderRadius: 8, lineHeight: 1.6 },
};

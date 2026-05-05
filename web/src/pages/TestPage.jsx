import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useTestStore from '../store/testStore';
import { startTest } from '../utils/api';

export default function TestPage() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { currentTest, setCurrentTest, answers, setAnswer, startTimer, stopTimer, submitTest, timeLeft, isSubmitting } = useTestStore();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await startTest(testId);
        setCurrentTest(data.test);
        setLoading(false);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to start test');
        navigate('/dashboard');
      }
    };
    if (!currentTest || currentTest.id !== testId) {
      init();
    } else {
      setLoading(false);
    }
  }, [testId]);

  useEffect(() => {
    if (currentTest) {
      startTimer(handleAutoSubmit);
    }
    return () => stopTimer();
  }, [currentTest?.id]);

  const handleAutoSubmit = useCallback(async () => {
    toast('Time\'s up! Auto-submitting...', { icon: '⏰' });
    await doSubmit();
  }, []);

  const doSubmit = async () => {
    try {
      await submitTest();
      navigate(`/result/${testId}`);
    } catch (err) {
      toast.error('Submission failed');
    }
  };

  const handleSubmit = async () => {
    setConfirmSubmit(false);
    await doSubmit();
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      <div className="loader" />
    </div>
  );

  if (!currentTest) return null;

  const question = currentTest.questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const totalQ = currentTest.questions.length;
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const isTimeCritical = timeLeft < 120;

  const OPTIONS = ['A', 'B', 'C', 'D'];
  const optionLabels = { A: question.option_a, B: question.option_b, C: question.option_c, D: question.option_d };

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.testInfo}>
          <span style={styles.testTitle}>{currentTest.title}</span>
          <span style={{ color: '#8888AA', fontSize: 13 }}>Q {currentIdx + 1} of {totalQ}</span>
        </div>
        <div style={{ ...styles.timer, ...(isTimeCritical ? styles.timerDanger : {}) }}>
          ⏱ {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => setConfirmSubmit(true)}
          disabled={isSubmitting}
        >
          Submit
        </button>
      </div>

      {/* Progress bar */}
      <div style={styles.progressBar}>
        <div style={{ ...styles.progressFill, width: `${(answeredCount / totalQ) * 100}%` }} />
      </div>

      <div style={styles.body}>
        {/* Question Navigator */}
        <div style={styles.navigator}>
          <div style={styles.navTitle}>Questions</div>
          <div style={styles.navGrid}>
            {currentTest.questions.map((q, i) => {
              const answered = answers[q.question_id] != null;
              return (
                <div
                  key={i}
                  style={{
                    ...styles.navDot,
                    ...(i === currentIdx ? styles.navDotActive : {}),
                    ...(answered ? styles.navDotAnswered : {}),
                  }}
                  onClick={() => setCurrentIdx(i)}
                >
                  {i + 1}
                </div>
              );
            })}
          </div>
          <div style={styles.navLegend}>
            <div style={styles.legendItem}><div style={{ ...styles.legendDot, background: '#6C47FF' }} /> Current</div>
            <div style={styles.legendItem}><div style={{ ...styles.legendDot, background: '#22C55E' }} /> Answered</div>
            <div style={styles.legendItem}><div style={{ ...styles.legendDot, background: '#2A2A3E' }} /> Unanswered</div>
          </div>
          <div style={styles.answerSummary}>
            {answeredCount}/{totalQ} answered
          </div>
        </div>

        {/* Question */}
        <div style={styles.questionArea} className="fade-in" key={currentIdx}>
          <div style={styles.questionBadge}>
            <span className="badge badge-primary">Q{currentIdx + 1}</span>
            <span className={`badge badge-${question.difficulty === 'easy' ? 'success' : question.difficulty === 'hard' ? 'danger' : 'warning'}`}>
              {question.difficulty}
            </span>
          </div>
          <p style={styles.questionText}>{question.question_text}</p>

          <div style={styles.options}>
            {OPTIONS.map(opt => {
              const selected = answers[question.question_id] === opt;
              return (
                <div
                  key={opt}
                  style={{ ...styles.option, ...(selected ? styles.optionSelected : {}) }}
                  onClick={() => setAnswer(question.question_id, opt)}
                >
                  <div style={{ ...styles.optionLabel, ...(selected ? styles.optionLabelSelected : {}) }}>
                    {opt}
                  </div>
                  <span style={styles.optionText}>{optionLabels[opt]}</span>
                </div>
              );
            })}
          </div>

          <div style={styles.nav}>
            <button
              className="btn btn-outline"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx(i => i - 1)}
            >
              ← Previous
            </button>
            {currentIdx < totalQ - 1 ? (
              <button className="btn btn-primary" onClick={() => setCurrentIdx(i => i + 1)}>
                Next →
              </button>
            ) : (
              <button className="btn btn-success" onClick={() => setConfirmSubmit(true)}>
                Finish & Submit ✓
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Confirm Submit Modal */}
      {confirmSubmit && (
        <div style={styles.overlay}>
          <div className="card fade-in" style={styles.confirmModal}>
            <h2>Submit Test?</h2>
            <p style={{ color: '#8888AA' }}>
              You have answered <strong style={{ color: '#F0F0FF' }}>{answeredCount}</strong> out of{' '}
              <strong style={{ color: '#F0F0FF' }}>{totalQ}</strong> questions.
              {answeredCount < totalQ && (
                <span style={{ color: '#F59E0B' }}> {totalQ - answeredCount} questions are unanswered.</span>
              )}
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setConfirmSubmit(false)}>
                Continue
              </button>
              <button
                className="btn btn-success"
                style={{ flex: 1 }}
                disabled={isSubmitting}
                onClick={handleSubmit}
              >
                {isSubmitting ? <span className="loader" style={{ width: 20, height: 20 }} /> : 'Yes, Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', gap: 16 },
  testInfo: { display: 'flex', flexDirection: 'column' },
  testTitle: { fontWeight: 700, fontSize: 15 },
  timer: { background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 100, padding: '8px 16px', fontWeight: 700, fontSize: 16, fontVariantNumeric: 'tabular-nums', transition: 'all 0.3s' },
  timerDanger: { background: 'rgba(239,68,68,0.15)', borderColor: '#EF4444', color: '#EF4444' },
  progressBar: { height: 3, background: 'var(--border)' },
  progressFill: { height: '100%', background: 'var(--primary)', transition: 'width 0.3s' },
  body: { display: 'flex', flex: 1, gap: 0 },
  navigator: { width: 200, borderRight: '1px solid var(--border)', padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 12 },
  navTitle: { fontWeight: 700, fontSize: 13, color: '#8888AA' },
  navGrid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 },
  navDot: { width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, cursor: 'pointer', background: '#2A2A3E', color: '#8888AA', transition: 'all 0.15s' },
  navDotActive: { background: '#6C47FF', color: 'white' },
  navDotAnswered: { background: '#22C55E22', color: '#22C55E', border: '1px solid #22C55E' },
  navLegend: { display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 },
  legendItem: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#8888AA' },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  answerSummary: { marginTop: 'auto', fontWeight: 700, color: '#22C55E', fontSize: 14 },
  questionArea: { flex: 1, padding: '32px', display: 'flex', flexDirection: 'column', gap: 24, overflowY: 'auto' },
  questionBadge: { display: 'flex', gap: 8 },
  questionText: { fontSize: 18, lineHeight: 1.7, fontWeight: 500 },
  options: { display: 'flex', flexDirection: 'column', gap: 12 },
  option: { display: 'flex', alignItems: 'center', gap: 14, padding: '16px 20px', background: 'var(--bg-card)', border: '2px solid var(--border)', borderRadius: 12, cursor: 'pointer', transition: 'all 0.15s' },
  optionSelected: { borderColor: '#6C47FF', background: 'rgba(108,71,255,0.1)' },
  optionLabel: { width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, background: '#2A2A3E', color: '#8888AA', flexShrink: 0 },
  optionLabelSelected: { background: '#6C47FF', color: 'white' },
  optionText: { fontSize: 15 },
  nav: { display: 'flex', justifyContent: 'space-between', marginTop: 'auto' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  confirmModal: { width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 16 },
};

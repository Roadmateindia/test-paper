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
    if (currentTest) startTimer(handleAutoSubmit);
    return () => stopTimer();
  }, [currentTest?.id]);

  const handleAutoSubmit = useCallback(async () => {
    toast("Time's up! Auto-submitting...", { icon: '⏰' });
    await doSubmit();
  }, []);

  const doSubmit = async () => {
    try {
      await submitTest();
      navigate(`/result/${testId}`);
    } catch {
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
    <div className="test-page">
      {/* ── Header ── */}
      <div className="test-header">
        <div className="test-header-info">
          <span className="test-header-title">{currentTest.title}</span>
          <span className="test-header-sub">{answeredCount}/{totalQ} answered</span>
        </div>

        <div style={{
          background: isTimeCritical ? 'rgba(239,68,68,0.15)' : 'var(--bg-elevated)',
          border: `1px solid ${isTimeCritical ? '#EF4444' : 'var(--border)'}`,
          color: isTimeCritical ? '#EF4444' : 'var(--text)',
          borderRadius: 100, padding: '7px 14px',
          fontWeight: 700, fontSize: 15,
          fontVariantNumeric: 'tabular-nums', flexShrink: 0,
        }}>
          ⏱ {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </div>

        <button className="btn btn-primary btn-sm" onClick={() => setConfirmSubmit(true)} disabled={isSubmitting}>
          Submit
        </button>
      </div>

      {/* ── Progress bar ── */}
      <div style={{ height: 3, background: 'var(--border)', flexShrink: 0 }}>
        <div style={{ height: '100%', background: 'var(--primary)', width: `${(answeredCount / totalQ) * 100}%`, transition: 'width 0.3s' }} />
      </div>

      {/* ── Body ── */}
      <div className="test-body">

        {/* Sidebar navigator (desktop only) */}
        <div className="test-navigator">
          <div style={{ fontWeight: 700, fontSize: 13, color: '#8888AA' }}>Questions</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
            {currentTest.questions.map((q, i) => {
              const answered = answers[q.question_id] != null;
              return (
                <div
                  key={i}
                  onClick={() => setCurrentIdx(i)}
                  style={{
                    width: 32, height: 32, borderRadius: 8,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    background: i === currentIdx ? '#6C47FF' : answered ? '#22C55E22' : '#2A2A3E',
                    color: i === currentIdx ? 'white' : answered ? '#22C55E' : '#8888AA',
                    border: answered && i !== currentIdx ? '1px solid #22C55E' : 'none',
                    transition: 'all 0.15s',
                  }}
                >
                  {i + 1}
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            {[
              { color: '#6C47FF', label: 'Current' },
              { color: '#22C55E', label: 'Answered' },
              { color: '#2A2A3E', label: 'Unanswered' },
            ].map(l => (
              <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#8888AA' }}>
                <div style={{ width: 10, height: 10, borderRadius: 3, background: l.color }} />
                {l.label}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 'auto', fontWeight: 700, color: '#22C55E', fontSize: 14 }}>
            {answeredCount}/{totalQ} answered
          </div>
        </div>

        {/* Main content column: strip + scrollable question + always-visible nav */}
        <div className="test-main">

          {/* Mobile question strip */}
          <div className="test-q-strip">
            {currentTest.questions.map((q, i) => {
              const answered = answers[q.question_id] != null;
              return (
                <div
                  key={i}
                  onClick={() => setCurrentIdx(i)}
                  style={{
                    width: 30, height: 30, borderRadius: 6, flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 700, cursor: 'pointer',
                    background: i === currentIdx ? '#6C47FF' : answered ? '#22C55E22' : '#2A2A3E',
                    color: i === currentIdx ? 'white' : answered ? '#22C55E' : '#8888AA',
                    border: answered && i !== currentIdx ? '1px solid #22C55E' : 'none',
                  }}
                >
                  {i + 1}
                </div>
              );
            })}
          </div>

          {/* Scrollable question area */}
          <div className="test-question-area fade-in" key={currentIdx}>
            {/* Badges */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="badge badge-primary">Q{currentIdx + 1} of {totalQ}</span>
              {question.subject && (
                <span className="badge badge-success">{question.subject}</span>
              )}
              <span className={`badge badge-${question.difficulty === 'easy' ? 'success' : question.difficulty === 'hard' ? 'danger' : 'warning'}`}>
                {question.difficulty}
              </span>
              {question.source && (
                <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 4 }}>{question.source}</span>
              )}
            </div>

            {/* Question text */}
            <p className="test-question-text">
              {question.question_text}
            </p>

            {/* Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {OPTIONS.map(opt => {
                const label = optionLabels[opt];
                if (!label) return null;
                const selected = answers[question.question_id] === opt;
                return (
                  <div
                    key={opt}
                    className="test-option"
                    onClick={() => setAnswer(question.question_id, opt)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      padding: '16px 20px',
                      background: selected ? 'rgba(108,71,255,0.1)' : 'var(--bg-card)',
                      border: `2px solid ${selected ? '#6C47FF' : 'var(--border)'}`,
                      borderRadius: 12, cursor: 'pointer', transition: 'all 0.15s',
                    }}
                  >
                    <div
                      className="test-option-label"
                      style={{
                        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700,
                        background: selected ? '#6C47FF' : '#2A2A3E',
                        color: selected ? 'white' : '#8888AA',
                      }}
                    >
                      {opt}
                    </div>
                    <span style={{ fontSize: 15, flex: 1, wordBreak: 'break-word', overflowWrap: 'break-word', minWidth: 0 }}>{label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Nav bar — always visible, outside the scroll area ── */}
          <div className="test-nav-bar">
            <button className="btn btn-outline" disabled={currentIdx === 0} onClick={() => setCurrentIdx(i => i - 1)}>
              ← Prev
            </button>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
              {currentIdx + 1} / {totalQ}
            </span>
            {currentIdx < totalQ - 1 ? (
              <button className="btn btn-primary" onClick={() => setCurrentIdx(i => i + 1)}>Next →</button>
            ) : (
              <button className="btn btn-success" onClick={() => setConfirmSubmit(true)}>Submit ✓</button>
            )}
          </div>

        </div>
      </div>

      {/* Confirm Submit Modal */}
      {confirmSubmit && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 }}>
          <div className="card fade-in" style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2>Submit Test?</h2>
            <p style={{ color: '#8888AA' }}>
              You have answered <strong style={{ color: '#F0F0FF' }}>{answeredCount}</strong> of{' '}
              <strong style={{ color: '#F0F0FF' }}>{totalQ}</strong> questions.
              {answeredCount < totalQ && (
                <span style={{ color: '#F59E0B' }}> {totalQ - answeredCount} unanswered.</span>
              )}
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setConfirmSubmit(false)}>Continue</button>
              <button className="btn btn-success" style={{ flex: 1 }} disabled={isSubmitting} onClick={handleSubmit}>
                {isSubmitting ? <span className="loader" style={{ width: 20, height: 20 }} /> : 'Yes, Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

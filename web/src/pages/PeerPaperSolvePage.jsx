import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import { startPaperAttempt, submitPaperAttempt, markRevisionComplete, raiseDispute } from '../utils/api';
import { useLang } from '../contexts/LangContext';

export default function PeerPaperSolvePage() {
  const { paperId, assignmentId } = useParams();
  const [searchParams] = useSearchParams();
  const revisionId = searchParams.get('revision');
  const navigate = useNavigate();
  const { t } = useLang();

  const [phase, setPhase] = useState('loading'); // loading | solving | result
  const [attemptId, setAttemptId] = useState(null);
  const [paper, setPaper] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef(null);
  const submittedRef = useRef(false);

  // Dispute state
  const [disputeOpen, setDisputeOpen] = useState(null); // question_id
  const [disputeForm, setDisputeForm] = useState({ explanation: '' });
  const [disputeSubmitting, setDisputeSubmitting] = useState(false);
  const [disputedIds, setDisputedIds] = useState(new Set());

  useEffect(() => {
    startPaperAttempt(assignmentId)
      .then(({ data }) => {
        setAttemptId(data.attempt_id);
        return fetch(`${import.meta.env.VITE_API_URL || '/api'}/papers/${paperId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
        }).then((r) => r.json());
      })
      .then((data) => {
        setPaper(data.paper);
        setPhase('solving');
      })
      .catch((e) => {
        const msg = e.response?.data?.message || 'Failed to start';
        toast.error(msg);
        navigate(-1);
      });
  }, []);

  useEffect(() => {
    if (phase === 'solving') {
      timerRef.current = setInterval(() => setElapsed((t) => t + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [phase]);

  // Countdown auto-submit
  const timeLimit = paper?.time_limit_minutes ? paper.time_limit_minutes * 60 : null;
  const remaining = timeLimit ? timeLimit - elapsed : null;

  useEffect(() => {
    if (phase === 'solving' && remaining !== null && remaining <= 0 && !submittedRef.current) {
      submittedRef.current = true;
      toast('Time is up! Auto-submitting...', { icon: '⏰' });
      handleSubmit();
    }
  }, [remaining, phase]);

  const fmt = (sec) => `${String(Math.floor(Math.abs(sec) / 60)).padStart(2, '0')}:${String(Math.abs(sec) % 60).padStart(2, '0')}`;

  const handleSubmit = async () => {
    clearInterval(timerRef.current);
    const ansArray = Object.entries(answers).map(([qid, answer]) => ({ question_id: parseInt(qid), answer }));
    try {
      const { data } = await submitPaperAttempt(attemptId, ansArray);
      if (revisionId) {
        await markRevisionComplete(revisionId).catch(() => {});
      }
      setResult(data.result);
      setPhase('result');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Submission failed');
    }
  };

  const handleDisputeSubmit = async (questionId, userAnswer) => {
    if (!userAnswer) return toast.error('No answer to dispute for this question');
    setDisputeSubmitting(true);
    try {
      await raiseDispute(questionId, { user_answer: userAnswer, explanation: disputeForm.explanation });
      setDisputedIds((prev) => new Set([...prev, questionId]));
      setDisputeOpen(null);
      setDisputeForm({ explanation: '' });
      toast.success('Dispute submitted');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to submit dispute');
    } finally {
      setDisputeSubmitting(false);
    }
  };

  const q = paper?.questions?.[current];

  if (phase === 'loading') {
    return (
      <div className="ps-page">
        <Navbar />
        <div style={{ textAlign: 'center', padding: 80, color: '#8888AA' }}>Starting paper...</div>
      </div>
    );
  }

  if (phase === 'result') {
    const pct = result.score;
    return (
      <div className="ps-page">
        <Navbar />
        <div className="ps-container">
          <div className="ps-result-card">
            <div style={{ width: 110, height: 110, borderRadius: '50%', border: '4px solid #6C47FF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
              <span style={{ fontSize: 30, fontWeight: 800, color: '#6C47FF' }}>{pct.toFixed(0)}%</span>
              <span style={{ fontSize: 11, color: '#8888AA' }}>Score</span>
            </div>
            <h2 style={{ margin: '20px 0 8px', textAlign: 'center' }}>
              {pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good job!' : 'Keep practicing!'}
            </h2>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 32, margin: '16px 0', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><span style={{ color: '#22CC6C', fontWeight: 800, fontSize: 22 }}>{result.correct}</span><span style={{ fontSize: 12, color: '#8888AA', marginTop: 4 }}>Correct</span></div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><span style={{ color: '#FF4D4F', fontWeight: 800, fontSize: 22 }}>{result.incorrect}</span><span style={{ fontSize: 12, color: '#8888AA', marginTop: 4 }}>Wrong</span></div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><span style={{ fontWeight: 800, fontSize: 22 }}>{result.total}</span><span style={{ fontSize: 12, color: '#8888AA', marginTop: 4 }}>Total</span></div>
            </div>

            <div style={{ marginTop: 20 }}>
              <h3 style={{ marginBottom: 12 }}>Answer Review</h3>
              {result.answers?.map((a) => (
                <div key={a.question_id} className="ps-review-q" style={{ borderColor: a.is_correct ? '#22CC6C44' : '#FF4D4F44', background: a.is_correct ? '#22CC6C11' : '#FF4D4F11' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, width: 24, flexShrink: 0, textAlign: 'center' }}>{a.is_correct ? '✓' : '✗'}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="ps-review-q-text">{a.question_text}</div>
                    <div style={{ fontSize: 13 }}>
                      <span style={{ color: '#8888AA' }}>Your answer: </span>
                      <span style={{ fontWeight: 700, color: a.is_correct ? '#22CC6C' : '#FF4D4F' }}>
                        {a.user_answer ? a.user_answer.toUpperCase() : 'Skipped'}
                      </span>
                      {!a.is_correct && (
                        <>
                          <span style={{ color: '#8888AA', marginLeft: 12 }}>Correct: </span>
                          <span style={{ fontWeight: 700, color: '#22CC6C' }}>{a.correct_option.toUpperCase()}</span>
                        </>
                      )}
                    </div>

                    {a.explanation && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, background: '#6C47FF18', border: '1px solid #6C47FF33', borderRadius: 10, padding: '10px 12px', marginTop: 10 }}>
                        <span style={{ fontSize: 14, flexShrink: 0 }}>💡</span>
                        <span style={{ fontSize: 13, color: '#CCCCEE', lineHeight: 1.5, wordBreak: 'break-word' }}>{a.explanation}</span>
                      </div>
                    )}

                    {!a.is_correct && (
                      disputedIds.has(a.question_id) ? (
                        <div style={{ fontSize: 11, color: '#8888AA', marginTop: 8, fontStyle: 'italic' }}>⚑ Dispute submitted</div>
                      ) : disputeOpen === a.question_id ? (
                        <div style={{ background: 'var(--bg-base, var(--bg))', border: '1px solid var(--border)', borderRadius: 10, padding: 12, marginTop: 10 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: '#AAAACC', marginBottom: 6 }}>{t('dispute_explanation')}</div>
                          <textarea
                            style={{ width: '100%', minHeight: 60, padding: '8px 12px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'inherit', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' }}
                            placeholder="Explain why you believe your answer is correct..."
                            value={disputeForm.explanation}
                            onChange={(e) => setDisputeForm({ explanation: e.target.value })}
                          />
                          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                            <button className="btn btn-ghost btn-sm" style={{ fontSize: 11 }} onClick={() => setDisputeOpen(null)}>{t('cancel')}</button>
                            <button
                              className="btn btn-sm"
                              style={{ fontSize: 11, background: '#6C47FF22', color: '#9B7BFF', border: '1px solid #6C47FF44' }}
                              disabled={disputeSubmitting}
                              onClick={() => handleDisputeSubmit(a.question_id, a.user_answer)}
                            >
                              {disputeSubmitting ? '...' : t('dispute_submit')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ fontSize: 11, marginTop: 8, color: '#8888AA' }}
                          onClick={() => { setDisputeOpen(a.question_id); setDisputeForm({ explanation: '' }); }}
                        >
                          ⚑ {t('dispute_raise')}
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 24, flexWrap: 'wrap' }}>
              <button className="btn btn-ghost" onClick={() => navigate('/papers')}>Back to Papers</button>
              <button className="btn btn-primary" onClick={() => navigate('/revision')}>View Revision Schedule</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!q) return null;

  const answered = Object.keys(answers).length;
  const total = paper.questions.length;
  const isCountdown = remaining !== null;
  const timerRed = isCountdown && remaining < 60;

  return (
    <div className="ps-page ps-page-solving">
      <Navbar />
      <div className="ps-container">
        {/* Header */}
        <div className="ps-header">
          <div className="ps-header-left">
            <div className="ps-title">{paper.title}</div>
            <div className="ps-meta">Topic: {paper.topic} · {total} questions</div>
          </div>
          <div className={`ps-timer${timerRed ? ' ps-timer-red' : ''}`}>
            {isCountdown ? (remaining <= 0 ? '00:00' : fmt(remaining)) : fmt(elapsed)}
          </div>
        </div>

        {/* Progress dots */}
        <div className="ps-progress">
          {paper.questions.map((_, i) => (
            <button
              key={i}
              className="ps-dot"
              style={{
                background: answers[paper.questions[i].id] ? '#6C47FF' : i === current ? '#9B7BFF44' : 'var(--bg-card)',
                borderColor: i === current ? '#6C47FF' : 'var(--border)',
                color: answers[paper.questions[i].id] ? '#fff' : 'inherit',
              }}
              onClick={() => setCurrent(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {/* Question card */}
        <div className="ps-q-card">
          <div className="ps-q-num">Question {current + 1} of {total}</div>
          <div className="ps-q-text">{q.question_text}</div>

          <div className="ps-options">
            {['a', 'b', 'c', 'd'].map((opt) => {
              const val = q[`option_${opt}`];
              if (!val) return null;
              const selected = answers[q.id] === opt;
              return (
                <button
                  key={opt}
                  className={`ps-opt${selected ? ' ps-opt-selected' : ''}`}
                  onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                >
                  <span className="ps-opt-label">{opt.toUpperCase()}</span>
                  <span className="ps-opt-text">{val}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation */}
        <div className="ps-nav">
          <button className="btn btn-ghost" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}>← Prev</button>
          <span className="ps-nav-count">{answered}/{total} answered</span>
          {current < total - 1 ? (
            <button className="btn btn-primary" onClick={() => setCurrent((c) => Math.min(total - 1, c + 1))}>Next →</button>
          ) : (
            <button className="btn btn-primary" onClick={handleSubmit}>Submit Paper</button>
          )}
        </div>
      </div>
    </div>
  );
}

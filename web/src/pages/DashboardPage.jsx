import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { getSubjects, createTest, getUserStats } from '../utils/api';
import Navbar from '../components/common/Navbar';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [stats, setStats] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [config, setConfig] = useState({ subjectId: '', numQuestions: 10, timeLimitMinutes: 30 });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const catId = user?.category?.id || user?.categoryId;
    if (catId) {
      getSubjects(catId).then(r => setSubjects(r.data.subjects)).catch(() => {});
    }
    getUserStats().then(r => setStats(r.data.stats)).catch(() => {});
  }, [user?.id]);

  const handleCreateTest = async () => {
    setCreating(true);
    try {
      const { data } = await createTest({
        subjectId: config.subjectId || undefined,
        numQuestions: parseInt(config.numQuestions),
        timeLimitMinutes: parseInt(config.timeLimitMinutes),
      });
      toast.success('Test created!');
      navigate(`/test/${data.test.testId}`);
    } catch (err) {
      const errData = err.response?.data;
      if (err.response?.status === 409 && errData?.activeTestId) {
        toast('Resuming your active test...', { icon: '📝' });
        navigate(`/test/${errData.activeTestId}`);
      } else {
        toast.error(errData?.message || 'Failed to create test');
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div style={styles.page}>
      <Navbar />
      <div style={styles.container}>
        {/* Welcome */}
        <div style={styles.welcome}>
          <h1 style={styles.welcomeTitle}>
            Hello, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p style={styles.welcomeSub}>
            {user?.category?.name} · {user?.institute?.name || 'Independent'}
          </p>
        </div>

        {/* Stats */}
        {stats && (
          <div style={styles.statsGrid} className="grid-4col-r">
            {[
              { label: 'Tests Taken', value: stats.completed_tests || 0, emoji: '📝' },
              { label: 'Avg Score', value: `${parseFloat(stats.avg_score || 0).toFixed(1)}%`, emoji: '📊' },
              { label: 'Best Score', value: `${parseFloat(stats.best_score || 0).toFixed(1)}%`, emoji: '🏆' },
              { label: 'Questions Seen', value: stats.unique_questions_seen || 0, emoji: '🧠' },
            ].map(s => (
              <div key={s.label} className="card" style={styles.statCard}>
                <span style={styles.statEmoji}>{s.emoji}</span>
                <span style={styles.statValue}>{s.value}</span>
                <span style={styles.statLabel}>{s.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Start Test CTA */}
        <div style={styles.ctaCard} className="flex-col-mobile">
          <div>
            <h2 style={styles.ctaTitle}>Ready to practice?</h2>
            <p style={styles.ctaSub}>Start a new test with fresh questions</p>
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => setShowModal(true)}>
            Start Test →
          </button>
        </div>

        {/* Marketplace + Wallet */}
        <div style={styles.quickGrid} className="grid-3col-r">
          <div className="card" style={styles.quickCard} onClick={() => navigate('/market')}>
            <span style={styles.quickIcon}>🛒</span>
            <div>
              <div style={styles.quickTitle}>Marketplace</div>
              <div style={styles.quickSub}>Browse & buy question papers</div>
            </div>
          </div>
          <div className="card" style={styles.quickCard} onClick={() => navigate('/market/create')}>
            <span style={styles.quickIcon}>📝</span>
            <div>
              <div style={styles.quickTitle}>Create Paper</div>
              <div style={styles.quickSub}>Submit a paper & earn 70%</div>
            </div>
          </div>
          <div className="card" style={styles.quickCard} onClick={() => navigate('/wallet')}>
            <span style={styles.quickIcon}>💰</span>
            <div>
              <div style={styles.quickTitle}>My Wallet</div>
              <div style={styles.quickSub}>Earnings from paper sales</div>
            </div>
          </div>
        </div>

        {/* Recent Tests */}
        {stats?.recentTests?.length > 0 && (
          <div>
            <div style={styles.sectionHeader}>
              <h2 style={styles.sectionTitle}>Recent Tests</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/history')}>View All</button>
            </div>
            <div style={styles.testList}>
              {(stats.recentTests || []).map(test => (
                <div key={test.id} className="card test-card-r" style={styles.testCard}>
                  <div>
                    <div style={styles.testTitle}>{test.title}</div>
                    <div style={styles.testMeta}>
                      {test.total_questions} questions · {new Date(test.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {test.score != null && (
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 20, fontWeight: 700, color: test.score >= 60 ? '#22C55E' : '#EF4444' }}>
                          {parseFloat(test.score).toFixed(0)}%
                        </div>
                        <div style={{ fontSize: 11, color: '#8888AA' }}>{test.correct}/{test.total_questions}</div>
                      </div>
                    )}
                    {test.status === 'completed' && (
                      <button className="btn btn-outline btn-sm" onClick={() => navigate(`/result/${test.id}`)}>
                        Review
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Create Test Modal */}
      {showModal && (
        <div style={styles.overlay} onClick={() => setShowModal(false)}>
          <div className="card fade-in" style={styles.modal} onClick={e => e.stopPropagation()}>
            <h2 style={styles.modalTitle}>Configure Test</h2>

            <div style={styles.formGroup}>
              <label style={styles.label}>Subject (optional)</label>
              <select
                className="input-field"
                value={config.subjectId}
                onChange={e => setConfig(c => ({ ...c, subjectId: e.target.value }))}
              >
                <option value="">All subjects</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.question_count} Qs)</option>
                ))}
              </select>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Number of Questions</label>
              <div style={styles.chips}>
                {[5, 10, 20, 30, 50].map(n => (
                  <div
                    key={n}
                    style={{ ...styles.chip, ...(config.numQuestions === n ? styles.chipActive : {}) }}
                    onClick={() => setConfig(c => ({ ...c, numQuestions: n }))}
                  >
                    {n}
                  </div>
                ))}
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Time Limit</label>
              <div style={styles.chips}>
                {[10, 15, 30, 45, 60].map(t => (
                  <div
                    key={t}
                    style={{ ...styles.chip, ...(config.timeLimitMinutes === t ? styles.chipActive : {}) }}
                    onClick={() => setConfig(c => ({ ...c, timeLimitMinutes: t }))}
                  >
                    {t} min
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 2 }}
                disabled={creating}
                onClick={handleCreateTest}
              >
                {creating ? <span className="loader" style={{ width: 20, height: 20 }} /> : 'Start Test 🚀'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', background: 'var(--bg)' },
  container: { maxWidth: 800, margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 28, boxSizing: 'border-box', width: '100%' },
  welcome: {},
  welcomeTitle: { fontFamily: 'Sora', fontSize: 30, fontWeight: 800 },
  welcomeSub: { color: '#8888AA', marginTop: 4 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 },
  statCard: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '20px 16px', textAlign: 'center' },
  statEmoji: { fontSize: 24 },
  statValue: { fontSize: 24, fontWeight: 800 },
  statLabel: { fontSize: 12, color: '#8888AA' },
  ctaCard: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg, #6C47FF 0%, #9B59B6 100%)', border: 'none', borderRadius: 16, padding: '28px 32px' },
  ctaTitle: { fontFamily: 'Sora', fontSize: 22, fontWeight: 800 },
  ctaSub: { color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: 700 },
  testList: { display: 'flex', flexDirection: 'column', gap: 10 },
  testCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px' },
  testTitle: { fontWeight: 600 },
  testMeta: { fontSize: 13, color: '#8888AA', marginTop: 2 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 },
  modal: { width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 20 },
  modalTitle: { fontSize: 20, fontWeight: 700 },
  formGroup: { display: 'flex', flexDirection: 'column', gap: 8 },
  label: { fontSize: 14, fontWeight: 600, color: '#8888AA' },
  chips: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  chip: { padding: '8px 16px', background: '#1C1C2E', border: '2px solid #2A2A3E', borderRadius: 100, cursor: 'pointer', fontSize: 14, fontWeight: 600, transition: 'all 0.2s' },
  chipActive: { borderColor: '#6C47FF', background: 'rgba(108,71,255,0.2)', color: '#8B6FFF' },
  quickGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 },
  quickCard: { display: 'flex', alignItems: 'center', gap: 14, padding: '16px 20px', cursor: 'pointer', transition: 'transform 0.15s', userSelect: 'none' },
  quickIcon: { fontSize: 28, flexShrink: 0 },
  quickTitle: { fontWeight: 700, fontSize: 15 },
  quickSub: { fontSize: 12, color: '#8888AA', marginTop: 2 },
};

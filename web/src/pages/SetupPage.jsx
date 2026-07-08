import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { getCategories, getInstitutes } from '../utils/api';

export default function SetupPage() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [categories, setCategories] = useState([]);
  const [institutes, setInstitutes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedInstitute, setSelectedInstitute] = useState(null);
  const [instituteSearch, setInstituteSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const { updateProfile, user } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    getCategories().then(r => setCategories(r.data.categories));
    getInstitutes().then(r => setInstitutes(r.data.institutes));
  }, []);

  useEffect(() => {
    const delay = setTimeout(() => {
      if (instituteSearch.length >= 2) {
        getInstitutes(instituteSearch).then(r => setInstitutes(r.data.institutes));
      }
    }, 300);
    return () => clearTimeout(delay);
  }, [instituteSearch]);

  const handleSubmit = async () => {
    if (!name.trim()) { toast.error('Please enter your name'); return; }
    if (!selectedCategory) { toast.error('Please select a course'); return; }
    setLoading(true);
    try {
      await updateProfile({
        name: name.trim(),
        categoryId: selectedCategory.id,
        instituteId: selectedInstitute?.id || null,
        referralCode: referralCode.trim() || undefined,
      });
      toast.success("Profile saved! Let's go! 🚀");
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.header}>
          <span style={styles.emoji}>👋</span>
          <h1 style={styles.title}>Let's set up your profile</h1>
          <p style={styles.subtitle}>Quick setup to personalize your experience</p>
          <div style={styles.progress}>
            {[1, 2, 3].map(s => (
              <div key={s} style={{ ...styles.dot, background: s <= step ? '#6C47FF' : '#2A2A3E' }} />
            ))}
          </div>
        </div>

        <div className="card fade-in" style={styles.card}>
          {step === 1 && (
            <div style={styles.step}>
              <h2 style={styles.stepTitle}>What's your name?</h2>
              <input
                className="input-field"
                style={{ fontSize: 18 }}
                placeholder="Enter your full name"
                value={name}
                onChange={e => setName(e.target.value)}
                autoFocus
              />
              <button
                className="btn btn-primary btn-full btn-lg"
                disabled={!name.trim()}
                onClick={() => setStep(2)}
              >
                Continue →
              </button>
            </div>
          )}

          {step === 2 && (
            <div style={styles.step}>
              <h2 style={styles.stepTitle}>Select your course</h2>
              <div style={styles.grid}>
                {categories.map(cat => (
                  <div
                    key={cat.id}
                    style={{
                      ...styles.categoryCard,
                      ...(selectedCategory?.id === cat.id ? styles.categorySelected : {}),
                    }}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    <span style={styles.catName}>{cat.name}</span>
                    {cat.description && <span style={styles.catDesc}>{cat.description.slice(0, 40)}...</span>}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button className="btn btn-outline" onClick={() => setStep(1)}>← Back</button>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={!selectedCategory}
                  onClick={() => setStep(3)}
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={styles.step}>
              <h2 style={styles.stepTitle}>Your institute/library</h2>
              <p style={{ color: '#8888AA', fontSize: 14 }}>Optional — helps track your batch performance</p>
              {/* Referral code field */}
              <div style={{ marginTop: 4 }}>
                <div style={{ fontSize: 13, color: '#8888AA', marginBottom: 6 }}>Got a referral code? Enter it below (optional)</div>
                <input
                  className="input-field"
                  placeholder="e.g. TK8X2A"
                  value={referralCode}
                  onChange={e => setReferralCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  maxLength={10}
                  style={{ fontFamily: 'monospace', letterSpacing: 2 }}
                />
              </div>
              <input
                className="input-field"
                placeholder="Search by institute name or code..."
                value={instituteSearch}
                onChange={e => setInstituteSearch(e.target.value)}
              />
              <div style={styles.instituteList}>
                <div
                  style={{
                    ...styles.instituteItem,
                    ...(selectedInstitute === null ? styles.instituteSelected : {}),
                  }}
                  onClick={() => setSelectedInstitute(null)}
                >
                  <span>Skip — No institute</span>
                </div>
                {institutes.map(inst => (
                  <div
                    key={inst.id}
                    style={{
                      ...styles.instituteItem,
                      ...(selectedInstitute?.id === inst.id ? styles.instituteSelected : {}),
                    }}
                    onClick={() => setSelectedInstitute(inst)}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{inst.name}</div>
                      <div style={{ fontSize: 12, color: '#8888AA' }}>{inst.code} · {inst.address}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button className="btn btn-outline" onClick={() => setStep(2)}>← Back</button>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={loading}
                  onClick={handleSubmit}
                >
                  {loading ? <span className="loader" style={{ width: 20, height: 20 }} /> : 'Finish Setup 🎯'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', background: 'radial-gradient(ellipse at 50% 0%, rgba(108,71,255,0.15) 0%, transparent 60%)' },
  container: { width: '100%', maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 24 },
  header: { textAlign: 'center' },
  emoji: { fontSize: 40 },
  title: { fontFamily: 'Sora', fontSize: 28, fontWeight: 800, marginTop: 8 },
  subtitle: { color: '#8888AA', marginTop: 8 },
  progress: { display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16 },
  dot: { width: 8, height: 8, borderRadius: 4, transition: 'background 0.3s' },
  card: { width: '100%' },
  step: { display: 'flex', flexDirection: 'column', gap: 16 },
  stepTitle: { fontSize: 20, fontWeight: 700 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 },
  categoryCard: { padding: '14px 16px', background: '#1C1C2E', border: '2px solid #2A2A3E', borderRadius: 12, cursor: 'pointer', transition: 'all 0.2s' },
  categorySelected: { borderColor: '#6C47FF', background: 'rgba(108,71,255,0.1)' },
  catName: { display: 'block', fontWeight: 700, fontSize: 14 },
  catDesc: { display: 'block', fontSize: 11, color: '#8888AA', marginTop: 4 },
  instituteList: { maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 },
  instituteItem: { padding: '12px 16px', background: '#1C1C2E', border: '2px solid #2A2A3E', borderRadius: 10, cursor: 'pointer', transition: 'all 0.2s' },
  instituteSelected: { borderColor: '#6C47FF', background: 'rgba(108,71,255,0.1)' },
};

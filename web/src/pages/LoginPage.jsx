import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { sendOTP } from '../utils/api';

export default function LoginPage() {
  const [step, setStep] = useState('mobile'); // 'mobile' | 'otp'
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const startCountdown = () => {
    setCountdown(60);
    const interval = setInterval(() => {
      setCountdown(c => { if (c <= 1) { clearInterval(interval); return 0; } return c - 1; });
    }, 1000);
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      toast.error('Enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    try {
      const { data } = await sendOTP(mobile);
      toast.success('OTP sent successfully!');
      if (data.otp) toast(`Dev OTP: ${data.otp}`, { icon: '🔑', duration: 10000 });
      setStep('otp');
      startCountdown();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) { toast.error('Enter 6-digit OTP'); return; }
    setLoading(true);
    try {
      const data = await login(mobile, otp);
      toast.success(data.isNewUser ? 'Welcome to TestPrep! 🎉' : 'Welcome back! 👋');
      const role = data.user?.role || 'student';
      if (role !== 'student') {
        navigate('/admin');
      } else {
        navigate(data.profileCompleted ? '/dashboard' : '/setup');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Logo */}
        <div style={styles.logo}>
          <div style={styles.logoIcon}>📚</div>
          <h1 style={styles.logoText}>TestPrep</h1>
          <p style={styles.logoSub}>Smart Exam Preparation Platform</p>
        </div>

        {/* Card */}
        <div className="card fade-in" style={styles.card}>
          {step === 'mobile' ? (
            <>
              <h2 style={styles.title}>Sign in / Register</h2>
              <p style={styles.subtitle}>Enter your mobile number to get started</p>
              <form onSubmit={handleSendOTP} style={styles.form}>
                <div style={styles.inputGroup}>
                  <span style={styles.prefix}>+91</span>
                  <input
                    className="input-field"
                    style={styles.mobileInput}
                    type="tel"
                    placeholder="9876543210"
                    value={mobile}
                    onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    maxLength={10}
                    autoFocus
                  />
                </div>
                <button
                  className="btn btn-primary btn-full btn-lg"
                  type="submit"
                  disabled={loading || mobile.length !== 10}
                >
                  {loading ? <span className="loader" style={{ width: 20, height: 20 }} /> : 'Send OTP'}
                </button>
              </form>
            </>
          ) : (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => setStep('mobile')} style={{ marginBottom: 16, alignSelf: 'flex-start' }}>
                ← Back
              </button>
              <h2 style={styles.title}>Enter OTP</h2>
              <p style={styles.subtitle}>Sent to <strong>+91 {mobile}</strong></p>
              <form onSubmit={handleVerifyOTP} style={styles.form}>
                <input
                  className="input-field"
                  style={{ fontSize: 24, textAlign: 'center', letterSpacing: 12, fontWeight: 700 }}
                  type="tel"
                  placeholder="• • • • • •"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  autoFocus
                />
                <button
                  className="btn btn-primary btn-full btn-lg"
                  type="submit"
                  disabled={loading || otp.length !== 6}
                >
                  {loading ? <span className="loader" style={{ width: 20, height: 20 }} /> : 'Verify & Login'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ alignSelf: 'center' }}
                  disabled={countdown > 0 || loading}
                  onClick={handleSendOTP}
                >
                  {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                </button>
              </form>
            </>
          )}
        </div>

        <p style={styles.terms}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'radial-gradient(ellipse at 50% 0%, rgba(108,71,255,0.15) 0%, transparent 60%)',
    padding: '24px 16px',
  },
  container: { width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 },
  logo: { textAlign: 'center' },
  logoIcon: { fontSize: 48, marginBottom: 8 },
  logoText: { fontFamily: 'Sora', fontSize: 32, fontWeight: 800, color: '#F0F0FF' },
  logoSub: { color: '#8888AA', marginTop: 4, fontSize: 14 },
  card: { width: '100%', display: 'flex', flexDirection: 'column', gap: 16 },
  title: { fontSize: 22, fontWeight: 700 },
  subtitle: { color: '#8888AA', fontSize: 14, marginTop: -8 },
  form: { display: 'flex', flexDirection: 'column', gap: 16 },
  inputGroup: { display: 'flex', gap: 0, alignItems: 'stretch' },
  prefix: {
    background: '#2A2A3E', border: '1px solid #2A2A3E', borderRight: 'none',
    borderRadius: '8px 0 0 8px', padding: '12px 14px', color: '#8888AA', fontSize: 15,
    display: 'flex', alignItems: 'center',
  },
  mobileInput: { borderRadius: '0 8px 8px 0', flex: 1 },
  terms: { fontSize: 12, color: '#5555777', textAlign: 'center' },
};

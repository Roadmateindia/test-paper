import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { activateSubscription, payWithWallet, getWallet } from '../utils/api';
import useAuthStore from '../store/authStore';

const SUBSCRIPTION_PRICE = 100;

const features = [
  'Unlimited practice tests across all exams',
  'Study groups with peer collaboration',
  'Create & sell your own question papers',
  'Spaced repetition revision reminders',
  'Leaderboards, streaks & badges',
  'Lifetime access — pay once',
];

export default function SubscriptionPage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const navigate = useNavigate();
  const { fetchProfile, user } = useAuthStore();

  useEffect(() => {
    fetchProfile().then(u => {
      if (u?.hasSubscription) navigate('/dashboard', { replace: true });
    }).catch(() => {});

    getWallet()
      .then(r => setWalletBalance(parseFloat(r.data.wallet?.balance) || 0))
      .catch(() => setWalletBalance(0))
      .finally(() => setWalletLoading(false));
  }, []);

  const handleActivate = async (e) => {
    e.preventDefault();
    if (!code.trim()) { toast.error('Enter a promo code'); return; }
    setLoading(true);
    try {
      await activateSubscription(code.trim());
      await fetchProfile();
      toast.success('Access granted! Welcome to TestPrep.');
      navigate('/dashboard');
    } catch (e) {
      const msg = e.response?.data?.message || 'Invalid or expired code';
      if (msg.toLowerCase().includes('already')) {
        await fetchProfile();
        toast.success('You already have access. Taking you in!');
        navigate('/dashboard');
      } else {
        toast.error(msg);
      }
    } finally { setLoading(false); }
  };

  const handleWalletPay = async () => {
    setPaying(true);
    try {
      await payWithWallet();
      await fetchProfile();
      toast.success('Payment successful! Welcome to TestPrep.');
      navigate('/dashboard');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Payment failed');
    } finally { setPaying(false); }
  };

  const canPayWithWallet = walletBalance !== null && walletBalance >= SUBSCRIPTION_PRICE;
  const shortfall = walletBalance !== null ? Math.max(0, SUBSCRIPTION_PRICE - walletBalance) : SUBSCRIPTION_PRICE;

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.hero}>
          <div style={s.logoMark}>🎯</div>
          <h1 style={s.title}>TestPrep Platform</h1>
          <p style={s.subtitle}>Unlock full access to practice tests, study groups, peer papers, and more.</p>
        </div>

        {/* Pricing card */}
        <div style={s.pricingCard}>
          <div style={s.priceRow}>
            <span style={s.price}>₹{SUBSCRIPTION_PRICE}</span>
            <span style={s.priceSub}>lifetime access</span>
          </div>
          <ul style={s.featureList}>
            {features.map(f => (
              <li key={f} style={s.featureItem}>
                <span style={s.checkmark}>✓</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <div style={s.comingSoonBanner}>
            <span style={s.comingSoonIcon}>🔔</span>
            <span>Payment gateway coming soon. Use a promo code or your wallet balance below to access for free.</span>
          </div>
        </div>

        {/* Wallet pay */}
        <div className="card" style={s.walletCard}>
          <h2 style={s.sectionTitle}>Pay with Wallet</h2>
          {walletLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 14 }}>
              <div className="loader" style={{ width: 16, height: 16 }} /> Checking balance…
            </div>
          ) : (
            <>
              <div style={s.balRow}>
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Your wallet balance</span>
                <span style={{ fontSize: 22, fontWeight: 800, color: canPayWithWallet ? 'var(--success)' : 'var(--text)' }}>
                  ₹{walletBalance.toFixed(2)}
                </span>
              </div>
              {canPayWithWallet ? (
                <button className="btn btn-success btn-full" disabled={paying} onClick={handleWalletPay}>
                  {paying ? '…' : `Pay ₹${SUBSCRIPTION_PRICE} from Wallet`}
                </button>
              ) : (
                <p style={s.walletHint}>
                  You need ₹{shortfall.toFixed(0)} more in your wallet. Contact your admin to add funds.
                </p>
              )}
            </>
          )}
        </div>

        {/* Promo code */}
        <div className="card" style={s.promoCard}>
          <h2 style={s.sectionTitle}>Have a promo code?</h2>
          <form onSubmit={handleActivate} style={s.promoRow}>
            <input
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              placeholder="Enter code e.g. LAUNCH2025"
              className="input-field"
              style={s.promoInput}
            />
            <button type="submit" disabled={loading} className="btn btn-success" style={{ whiteSpace: 'nowrap' }}>
              {loading ? '…' : 'Apply Code'}
            </button>
          </form>
          <p style={s.promoHint}>Contact your admin or institution for a promo code.</p>
        </div>

        <p style={s.legal}>
          By continuing you agree to our{' '}
          <a href="/terms" target="_blank" style={s.legalLink}>Terms & Conditions</a>{' '}
          and{' '}
          <a href="/privacy" target="_blank" style={s.legalLink}>Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' },
  container: { width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 20 },
  hero: { textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 },
  logoMark: { fontSize: 52, lineHeight: 1 },
  title: { fontFamily: 'Sora', fontSize: 32, fontWeight: 800, color: 'var(--text)' },
  subtitle: { color: 'var(--text-muted)', fontSize: 15, lineHeight: 1.6 },
  pricingCard: {
    background: 'linear-gradient(135deg, rgba(108,71,255,0.15) 0%, rgba(155,89,182,0.15) 100%)',
    border: '1px solid rgba(108,71,255,0.35)', borderRadius: 'var(--radius)', padding: '28px 24px',
    display: 'flex', flexDirection: 'column', gap: 20,
  },
  priceRow: { display: 'flex', alignItems: 'baseline', gap: 10 },
  price: { fontFamily: 'Sora', fontSize: 42, fontWeight: 800, color: 'var(--text)' },
  priceSub: { color: 'var(--text-muted)', fontSize: 15 },
  featureList: { listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 },
  featureItem: { display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 14, color: 'var(--text)', lineHeight: 1.5 },
  checkmark: { color: 'var(--success)', fontWeight: 700, flexShrink: 0, marginTop: 1 },
  comingSoonBanner: {
    display: 'flex', alignItems: 'flex-start', gap: 10,
    background: 'rgba(234,179,8,0.12)', border: '1px solid rgba(234,179,8,0.3)',
    borderRadius: 'var(--radius-sm)', padding: '12px 14px',
    fontSize: 13, color: 'var(--text)', lineHeight: 1.5,
  },
  comingSoonIcon: { flexShrink: 0, fontSize: 16 },
  walletCard: { display: 'flex', flexDirection: 'column', gap: 14 },
  sectionTitle: { fontFamily: 'Sora', fontSize: 16, fontWeight: 700 },
  balRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: '10px 14px' },
  walletHint: { fontSize: 13, color: 'var(--warning)', lineHeight: 1.5 },
  promoCard: { display: 'flex', flexDirection: 'column', gap: 12 },
  promoRow: { display: 'flex', gap: 10 },
  promoInput: { flex: 1, fontFamily: 'monospace', fontSize: 15, letterSpacing: 1 },
  promoHint: { fontSize: 13, color: 'var(--text-muted)' },
  legal: { textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' },
  legalLink: { color: 'var(--primary-light)', textDecoration: 'underline' },
};

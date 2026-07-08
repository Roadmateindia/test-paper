import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { getReferralStats, getLiveUsers, getMyMarketPapers, sendDirectMessage } from '../utils/api';

export default function ReferralPage() {
  const [stats, setStats] = useState(null);
  const [live, setLive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shareModal, setShareModal] = useState(null); // referred user to share paper to
  const [myPapers, setMyPapers] = useState([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    Promise.all([getReferralStats(), getLiveUsers()])
      .then(([r, l]) => { setStats(r.data); setLive(l.data); })
      .finally(() => setLoading(false));
  }, []);

  const copyCode = () => {
    navigator.clipboard.writeText(stats.referral_code);
    toast.success('Referral code copied!');
  };

  const copyLink = () => {
    const link = `${window.location.origin}/login?ref=${stats.referral_code}`;
    navigator.clipboard.writeText(link);
    toast.success('Invite link copied!');
  };

  const openShareModal = async (user) => {
    setShareModal(user);
    if (!myPapers.length) {
      try {
        const r = await getMyMarketPapers();
        setMyPapers((r.data.papers || []).filter(p => p.status === 'published'));
      } catch {}
    }
  };

  const sharePaper = async (paper) => {
    if (!shareModal) return;
    setSending(true);
    try {
      const msg = `Hey! Check out my paper on TestPrep Marketplace: "${paper.title}" (${paper.questions_count} questions, ₹${paper.price === 0 ? 'Free' : paper.price}) 🎯`;
      await sendDirectMessage(shareModal.id, msg);
      toast.success(`Paper shared with ${shareModal.name || shareModal.mobile}!`);
      setShareModal(null);
    } catch { toast.error('Failed to send'); }
    finally { setSending(false); }
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}><div className="loader" style={{ width: 32, height: 32, margin: 'auto' }} /></div>;

  const { referral_code, completed_count, progress_to_next, milestone_size, reward_amount, total_earned, referred_users, rewards } = stats || {};
  const progressPct = ((progress_to_next || 0) / milestone_size) * 100;

  return (
    <div style={s.page}>
      <h1 style={s.title}>Refer & Earn</h1>
      <p style={s.subtitle}>Refer {milestone_size} friends → earn ₹{reward_amount} in your wallet. Repeat for every {milestone_size}!</p>

      {/* Code card */}
      <div style={s.codeCard}>
        <div style={s.codeSub}>Your referral code</div>
        <div style={s.codeBox}>{referral_code}</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline btn-sm" style={{ flex: 1 }} onClick={copyCode}>Copy Code</button>
          <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={copyLink}>Copy Invite Link</button>
        </div>
      </div>

      {/* Progress */}
      <div className="card" style={s.progressCard}>
        <div style={s.progressHeader}>
          <span style={{ fontWeight: 700 }}>Progress to next ₹{reward_amount}</span>
          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{progress_to_next}/{milestone_size} joined</span>
        </div>
        <div style={s.progressTrack}>
          <div style={{ ...s.progressFill, width: `${progressPct}%` }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
          <span>{completed_count} total joined & set up</span>
          <span>Total earned: ₹{total_earned || 0}</span>
        </div>
        {rewards?.length > 0 && (
          <div style={s.rewardHistory}>
            {rewards.map(r => (
              <div key={r.id} style={s.rewardRow}>
                <span>Milestone {r.milestone} ({r.milestone * milestone_size} referrals)</span>
                <span style={{ color: 'var(--success)', fontWeight: 700 }}>+₹{parseFloat(r.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live users */}
      {live && (
        <div className="card" style={s.liveCard}>
          <div style={s.liveHeader}>
            <span style={s.liveDot} />
            <span style={{ fontWeight: 700 }}>{live.total_live} students online right now</span>
          </div>
          <div style={s.liveGrid}>
            {live.by_category?.map(c => (
              <div key={c.category_id} style={s.liveItem}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{c.category_name}</span>
                <span style={s.liveCount}>{c.live_count}</span>
              </div>
            ))}
            {!live.by_category?.length && <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No students online right now</p>}
          </div>
        </div>
      )}

      {/* Referred users */}
      <div className="card" style={{ padding: 20 }}>
        <h2 style={s.sectionTitle}>People You Referred ({referred_users?.length || 0})</h2>
        {!referred_users?.length ? (
          <p style={s.empty}>No referrals yet. Share your code to get started!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {referred_users.map(u => (
              <div key={u.id} style={s.userRow}>
                <div style={s.userAvatar}>{(u.name || u.mobile)?.[0]?.toUpperCase()}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name || '—'}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.mobile} · {u.category_name || 'No exam'}</div>
                </div>
                <span className={`badge badge-${u.profile_completed ? 'success' : 'warning'}`} style={{ fontSize: 11, flexShrink: 0 }}>
                  {u.profile_completed ? 'Setup done' : 'Pending setup'}
                </span>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <a href={`/groups`} className="btn btn-sm btn-outline" style={{ fontSize: 12 }}>💬 Chat</a>
                  <button className="btn btn-sm btn-outline" style={{ fontSize: 12 }} onClick={() => openShareModal(u)}>📄 Share Paper</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Share Paper Modal */}
      {shareModal && (
        <div style={s.overlay} onClick={() => setShareModal(null)}>
          <div className="card fade-in" style={s.modal} onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Share a Paper with {shareModal.name || shareModal.mobile}</h2>
            {myPapers.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>You don't have any published marketplace papers yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {myPapers.map(p => (
                  <button key={p.id} className="btn btn-outline" style={{ textAlign: 'left', padding: '12px 14px' }}
                    disabled={sending} onClick={() => sharePaper(p)}>
                    <div style={{ fontWeight: 600 }}>{p.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                      {p.questions_count} questions · {p.price === 0 ? 'Free' : `₹${p.price}`}
                    </div>
                  </button>
                ))}
              </div>
            )}
            <button className="btn btn-ghost" onClick={() => setShareModal(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 700, margin: '0 auto' },
  title: { fontSize: 26, fontWeight: 800 },
  subtitle: { color: 'var(--text-muted)', fontSize: 15, marginTop: -12 },
  codeCard: {
    background: 'linear-gradient(135deg, rgba(108,71,255,0.2) 0%, rgba(155,89,182,0.2) 100%)',
    border: '1px solid rgba(108,71,255,0.4)', borderRadius: 'var(--radius)', padding: 24,
    display: 'flex', flexDirection: 'column', gap: 14,
  },
  codeSub: { fontSize: 13, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 },
  codeBox: { fontSize: 36, fontWeight: 900, fontFamily: 'monospace', letterSpacing: 6, color: 'var(--text)' },
  progressCard: { display: 'flex', flexDirection: 'column', gap: 10 },
  progressHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  progressTrack: { height: 8, background: 'var(--bg-elevated)', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', background: 'var(--primary)', borderRadius: 4, transition: 'width 0.5s' },
  rewardHistory: { borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 },
  rewardRow: { display: 'flex', justifyContent: 'space-between', fontSize: 13 },
  liveCard: { display: 'flex', flexDirection: 'column', gap: 12 },
  liveHeader: { display: 'flex', alignItems: 'center', gap: 8 },
  liveDot: { width: 10, height: 10, borderRadius: '50%', background: '#22C55E', boxShadow: '0 0 6px #22C55E' },
  liveGrid: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  liveItem: { display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-elevated)', borderRadius: 8, padding: '8px 14px' },
  liveCount: { background: 'var(--primary)', color: '#fff', fontSize: 12, fontWeight: 700, borderRadius: 20, padding: '2px 8px' },
  sectionTitle: { fontSize: 17, fontWeight: 700, marginBottom: 4 },
  empty: { color: 'var(--text-muted)', fontSize: 14 },
  userRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' },
  userAvatar: { width: 36, height: 36, borderRadius: '50%', background: '#6C47FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15, flexShrink: 0 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16 },
  modal: { width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 16 },
};

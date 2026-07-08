import React, { useState, useEffect } from 'react';
import { broadcastNotification, getAdminBroadcasts } from '../../utils/api';

export default function AdminNotificationsPage() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [broadcasts, setBroadcasts] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const fetchHistory = async () => {
    try {
      const { data } = await getAdminBroadcasts();
      setBroadcasts(data.broadcasts || []);
    } catch {}
    finally { setLoadingHistory(false); }
  };

  useEffect(() => { fetchHistory(); }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSending(true);
    setResult(null);
    try {
      const { data } = await broadcastNotification({ title: title.trim(), body: body.trim() });
      setResult({ success: true, message: data.message });
      setTitle('');
      setBody('');
      fetchHistory();
    } catch (err) {
      setResult({ success: false, message: err.response?.data?.message || 'Failed to send' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>📢 Broadcast Notifications</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>Send a notification to all active users instantly.</p>

      {/* Compose */}
      <div className="card" style={{ maxWidth: 600, marginBottom: 32 }}>
        <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={s.label}>Title</label>
            <input
              className="input-field"
              placeholder="e.g. New NEET questions added!"
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={100}
              required
            />
          </div>
          <div>
            <label style={s.label}>Message</label>
            <textarea
              className="input-field"
              placeholder="Write your message here…"
              value={body}
              onChange={e => setBody(e.target.value)}
              maxLength={500}
              rows={4}
              required
              style={{ resize: 'vertical' }}
            />
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, textAlign: 'right' }}>{body.length}/500</div>
          </div>

          {result && (
            <div style={{
              padding: '10px 14px', borderRadius: 8, fontSize: 14, fontWeight: 600,
              background: result.success ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
              border: `1px solid ${result.success ? '#22C55E' : '#EF4444'}`,
              color: result.success ? '#22C55E' : '#EF4444',
            }}>
              {result.success ? '✓ ' : '✕ '}{result.message}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={sending || !title.trim() || !body.trim()} style={{ alignSelf: 'flex-start' }}>
            {sending ? 'Sending…' : '📢 Send to All Users'}
          </button>
        </form>
      </div>

      {/* History */}
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Recent Broadcasts</h2>
      {loadingHistory ? (
        <div className="loader" />
      ) : broadcasts.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No broadcasts sent yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 600 }}>
          {broadcasts.map((b, i) => (
            <div key={i} className="card" style={{ gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>{b.title}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', flexShrink: 0 }}>
                  {new Date(b.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>{b.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const s = {
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 },
};

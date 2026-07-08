import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import { getMarketPapers, getMyMarketPapers, getPurchasedPapers, buyMarketPaper } from '../utils/api';

export default function MarketplacePage() {
  const [tab, setTab] = useState('browse');
  const [papers, setPapers] = useState([]);
  const [myPapers, setMyPapers] = useState([]);
  const [purchased, setPurchased] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [buying, setBuying] = useState(null);
  const navigate = useNavigate();

  const loadBrowse = useCallback(() => {
    setLoading(true);
    getMarketPapers({ search }).then(r => setPapers(r.data.papers)).finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { if (tab === 'browse') loadBrowse(); }, [tab, loadBrowse]);
  useEffect(() => { if (tab === 'mine') { setLoading(true); getMyMarketPapers().then(r => setMyPapers(r.data.papers)).finally(() => setLoading(false)); } }, [tab]);
  useEffect(() => { if (tab === 'purchased') { setLoading(true); getPurchasedPapers().then(r => setPurchased(r.data.papers)).finally(() => setLoading(false)); } }, [tab]);

  const handleBuy = async (paper) => {
    setBuying(paper.id);
    try {
      await buyMarketPaper(paper.id);
      toast.success('Paper purchased!');
      loadBrowse();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setBuying(null); }
  };

  const PaperCard = ({ paper, showBuy, showSolve }) => (
    <div className="card" style={s.paperCard}>
      <div style={s.paperTop}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={s.paperTitle}>{paper.title}</div>
          {paper.subject && <div style={s.paperSubject}>{paper.subject}</div>}
        </div>
        <div style={s.paperPriceBox}>
          <div style={s.paperPrice}>{paper.price > 0 ? `₹${paper.price}` : 'Free'}</div>
          <div style={s.paperQCount}>{paper.questions_count} Qs</div>
        </div>
      </div>
      {paper.description && <p style={s.paperDesc}>{paper.description}</p>}
      <div style={s.paperMeta}>
        <span>by {paper.creator_name}</span>
        {paper.total_sales !== undefined && <span>{paper.total_sales} sales</span>}
        {paper.purchased_at && <span>Purchased {new Date(paper.purchased_at).toLocaleDateString()}</span>}
      </div>
      <div style={s.paperActions}>
        {showBuy && (
          paper.is_purchased
            ? <button className="btn btn-success btn-full" onClick={() => navigate(`/market/${paper.id}/solve`)}>Solve Paper</button>
            : <button className="btn btn-primary btn-full" disabled={buying === paper.id} onClick={() => handleBuy(paper)}>
                {buying === paper.id ? '…' : paper.price > 0 ? `Buy ₹${paper.price}` : 'Get Free'}
              </button>
        )}
        {showSolve && <button className="btn btn-primary btn-full" onClick={() => navigate(`/market/${paper.id}/solve`)}>Solve Paper</button>}
        {tab === 'mine' && (
          <>
            {(() => {
              const st = paper.status || (paper.is_published ? 'published' : 'draft');
              const badgeMap = { published: 'badge-success', pending: 'badge-warning', rejected: 'badge-danger', draft: 'badge-muted' };
              const labelMap = { published: 'Published', pending: 'Pending Review', rejected: 'Rejected', draft: 'Draft' };
              return (
                <span className={`badge ${badgeMap[st] || 'badge-muted'}`} style={{ alignSelf: 'center' }}>
                  {labelMap[st] || st}
                </span>
              );
            })()}
            {paper.admin_note && (
              <span style={{ fontSize: 12, color: '#EF4444', alignSelf: 'center' }} title={paper.admin_note}>⚠ Note</span>
            )}
            <button className="btn btn-outline btn-sm" onClick={() => navigate(`/market/create?edit=${paper.id}`)}>Manage</button>
          </>
        )}
      </div>
    </div>
  );

  const TABS = [['browse', 'Browse All'], ['purchased', 'My Purchases'], ['mine', 'My Papers']];

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.container}>
        <div style={s.header} className="header-row-r">
          <div>
            <h1 style={s.title}>Paper Marketplace</h1>
            <p style={s.sub}>Buy and sell question papers. Creators earn 70% of every sale.</p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/market/create')}>+ Create Paper</button>
        </div>

        <div style={s.tabs}>
          {TABS.map(([v, l]) => (
            <button key={v} onClick={() => setTab(v)}
              className={tab === v ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}>
              {l}
            </button>
          ))}
        </div>

        {tab === 'browse' && (
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by title or subject…"
            className="input-field" />
        )}

        {loading ? (
          <div style={s.center}><div className="loader" /></div>
        ) : (
          <div style={s.grid}>
            {tab === 'browse' && (papers.length === 0
              ? <div style={s.empty}>No papers yet. Be the first to create one!</div>
              : papers.map(p => <PaperCard key={p.id} paper={p} showBuy />)
            )}
            {tab === 'purchased' && (purchased.length === 0
              ? <div style={s.empty}>No purchases yet. Browse papers above.</div>
              : purchased.map(p => <PaperCard key={p.id} paper={p} showSolve />)
            )}
            {tab === 'mine' && (myPapers.length === 0
              ? <div style={s.empty}>You haven't created any papers yet.</div>
              : myPapers.map(p => <PaperCard key={p.id} paper={p} />)
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg)' },
  container: { maxWidth: 900, margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 24 },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  title: { fontFamily: 'Sora', fontSize: 26, fontWeight: 800 },
  sub: { color: 'var(--text-muted)', marginTop: 4, fontSize: 14 },
  tabs: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 },
  center: { display: 'flex', justifyContent: 'center', padding: '48px 0' },
  empty: { gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-muted)', padding: '48px 0', fontSize: 15 },
  paperCard: { display: 'flex', flexDirection: 'column', gap: 12, padding: '20px' },
  paperTop: { display: 'flex', alignItems: 'flex-start', gap: 12 },
  paperTitle: { fontWeight: 700, fontSize: 16, lineHeight: 1.4 },
  paperSubject: { color: 'var(--primary-light)', fontSize: 13, marginTop: 3 },
  paperPriceBox: { textAlign: 'right', flexShrink: 0 },
  paperPrice: { fontFamily: 'Sora', fontSize: 20, fontWeight: 800 },
  paperQCount: { fontSize: 12, color: 'var(--text-muted)', marginTop: 2 },
  paperDesc: { fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 },
  paperMeta: { display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' },
  paperActions: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 },
};

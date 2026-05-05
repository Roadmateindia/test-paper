import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserTests } from '../utils/api';
import Navbar from '../components/common/Navbar';

export default function HistoryPage() {
  const [tests, setTests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    getUserTests({ status: filter === 'all' ? undefined : filter, page: 1, limit: 20 })
      .then(r => { setTests(r.data.tests); setPagination(r.data.pagination); })
      .finally(() => setLoading(false));
  }, [filter]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 16px' }}>
        <h1 style={{ fontFamily: 'Sora', fontSize: 28, fontWeight: 800, marginBottom: 24 }}>Test History</h1>

        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {['all', 'completed', 'active'].map(f => (
            <button
              key={f}
              className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 60 }}><div className="loader" /></div>
        ) : tests.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 60 }}>
            <div style={{ fontSize: 48 }}>📝</div>
            <p style={{ color: '#8888AA', marginTop: 16 }}>No tests found</p>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/dashboard')}>
              Take a Test
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tests.map(test => (
              <div key={test.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{test.title || 'Practice Test'}</div>
                  <div style={{ fontSize: 13, color: '#8888AA', marginTop: 4 }}>
                    {test.total_questions} questions · {test.time_limit_minutes} min · {new Date(test.created_at).toLocaleString()}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {test.score != null && (
                    <span style={{ fontSize: 20, fontWeight: 800, color: test.score >= 70 ? '#22C55E' : test.score >= 40 ? '#F59E0B' : '#EF4444' }}>
                      {parseFloat(test.score).toFixed(0)}%
                    </span>
                  )}
                  <span className={`badge badge-${test.status === 'completed' ? 'success' : test.status === 'active' ? 'warning' : 'primary'}`}>
                    {test.status}
                  </span>
                  {test.status === 'completed' && (
                    <button className="btn btn-outline btn-sm" onClick={() => navigate(`/result/${test.id}`)}>
                      Review
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

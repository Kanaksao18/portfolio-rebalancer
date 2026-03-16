import React from 'react';
import { Calendar, Trash2, CheckCircle } from 'lucide-react';

const History = ({ history }) => {
  return (
    <div className="history-content">
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ margin: 0 }}>Rebalancing History</h2>
        <p style={{ color: '#64748b', marginTop: '0.5rem' }}>Previous recommendations and their status.</p>
      </div>

      <div className="grid" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
        {history.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', color: '#64748b' }}>No history found.</div>
        ) : (
          history.map((session) => (
            <div key={session.session_id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <Calendar size={16} color="#64748b" />
                  <span style={{ fontWeight: 'bold' }}>{new Date(session.created_at).toLocaleString()}</span>
                  <span style={{ 
                    fontSize: '0.75rem', 
                    padding: '2px 6px', 
                    borderRadius: '4px',
                    background: session.status === 'PENDING' ? '#fef9c3' : '#dcfce7',
                    color: session.status === 'PENDING' ? '#854d0e' : '#166534'
                  }}>
                    {session.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.9rem', color: '#4b5563' }}>
                  Portfolio Value: Rs {session.portfolio_value.toLocaleString()} | 
                  Net Cash: Rs {session.net_cash_needed.toLocaleString()}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn" style={{ background: '#f1f5f9', color: '#475569' }}>
                   View Details
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default History;

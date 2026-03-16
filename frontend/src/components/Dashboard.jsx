import React from 'react';
import { Save, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';

const Dashboard = ({ portfolio, onSave }) => {
  const { client, totalValue, rebalanceItems } = portfolio;

  const totalToBuy = rebalanceItems
    .filter(i => i.is_model_fund && i.action === 'BUY')
    .reduce((sum, i) => sum + parseFloat(i.amount), 0);

  const totalToSell = rebalanceItems
    .filter(i => i.is_model_fund && i.action === 'SELL')
    .reduce((sum, i) => sum + parseFloat(i.amount), 0);

  const netCashNeeded = totalToBuy - totalToSell;

  const handleSave = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/rebalance/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: client.client_id,
          portfolio_value: totalValue,
          total_to_buy: totalToBuy,
          total_to_sell: totalToSell,
          net_cash_needed: netCashNeeded,
          items: rebalanceItems.map(i => ({
            ...i,
            post_rebalance_pct: i.target_pct || i.current_pct
          }))
        })
      });
      if (res.ok) {
        alert('Rebalancing recommendation saved successfully!');
        onSave();
      }
    } catch (err) {
      console.error('Save failed:', err);
    }
  };

  return (
    <div className="dashboard-content">
      <div className="card" style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1e293b' }}>Portfolio Comparison</h2>
          <p style={{ margin: '0.5rem 0 0', color: '#64748b' }}>Client: {client.client_name} | Total Value: Rs {totalValue.toLocaleString()}</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave}>
          <Save size={18} /> Save Recommendation
        </button>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Fund Name</th>
              <th>Target %</th>
              <th>Current %</th>
              <th>Drift (%)</th>
              <th>Action</th>
              <th>Amount (Rs)</th>
            </tr>
          </thead>
          <tbody>
            {rebalanceItems.map((item, idx) => (
              <tr key={idx}>
                <td style={{ fontWeight: 500 }}>{item.fund_name} {!item.is_model_fund && <span style={{ color: '#ef4444', fontSize: '0.75rem', marginLeft: '4px' }}>(NOT IN PLAN)</span>}</td>
                <td>{item.target_pct ? `${item.target_pct}%` : '—'}</td>
                <td>{item.current_pct}%</td>
                <td className={parseFloat(item.drift) > 0 ? 'drift-positive' : 'drift-negative'}>
                  {item.drift ? `${parseFloat(item.drift) > 0 ? '+' : ''}${item.drift}%` : '—'}
                </td>
                <td>
                  <span className={`action-${item.action.toLowerCase()}`}>
                    {item.action === 'BUY' && <TrendingUp size={14} style={{ marginRight: '4px' }} />}
                    {item.action === 'SELL' && <TrendingDown size={14} style={{ marginRight: '4px' }} />}
                    {item.action === 'REVIEW' && <AlertCircle size={14} style={{ marginRight: '4px' }} />}
                    {item.action}
                  </span>
                </td>
                <td style={{ fontWeight: 600 }}>Rs {parseFloat(item.amount).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: '2rem', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
        <div className="card" style={{ borderLeft: '4px solid #10b981' }}>
          <h4 style={{ margin: 0, color: '#64748b' }}>Total to BUY</h4>
          <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0.5rem 0 0', color: '#166534' }}>Rs {totalToBuy.toLocaleString()}</p>
        </div>
        <div className="card" style={{ borderLeft: '4px solid #ef4444' }}>
          <h4 style={{ margin: 0, color: '#64748b' }}>Total to SELL</h4>
          <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0.5rem 0 0', color: '#991b1b' }}>Rs {totalToSell.toLocaleString()}</p>
        </div>
        <div className="card" style={{ borderLeft: '4px solid #2563eb' }}>
          <h4 style={{ margin: 0, color: '#64748b' }}>Fresh Money Needed</h4>
          <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0.5rem 0 0', color: '#1e40af' }}>Rs {netCashNeeded.toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

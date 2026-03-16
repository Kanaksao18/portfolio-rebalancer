import React from 'react';

const Holdings = ({ portfolio }) => {
  const { rebalanceItems, totalValue } = portfolio;

  return (
    <div className="holdings-content">
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ margin: 0 }}>Current Investments</h2>
        <p style={{ color: '#64748b', marginTop: '0.5rem' }}>Full list of funds currently held in the portfolio.</p>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Fund Name</th>
              <th>Current Value (Rs)</th>
              <th>Weight (%)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rebalanceItems.map((item, idx) => (
              <tr key={idx}>
                <td style={{ fontWeight: 500 }}>{item.fund_name}</td>
                <td>Rs {parseFloat(item.current_value).toLocaleString()}</td>
                <td>{item.current_pct}%</td>
                <td>
                  <span style={{ 
                    padding: '4px 8px', 
                    borderRadius: '4px', 
                    fontSize: '0.85rem',
                    background: item.is_model_fund ? '#dcfce7' : '#fee2e2',
                    color: item.is_model_fund ? '#166534' : '#991b1b'
                  }}>
                    {item.is_model_fund ? 'In Model' : 'Custom'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ background: '#f8fafc', fontWeight: 'bold' }}>
              <td>Total Portfolio Value</td>
              <td colSpan="3">Rs {totalValue.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default Holdings;

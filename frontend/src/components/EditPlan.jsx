import React, { useState, useEffect } from 'react';
import { Save, AlertTriangle } from 'lucide-react';

const EditPlan = ({ onUpdate }) => {
  const [funds, setFunds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:3001/api/model-funds')
      .then(res => res.json())
      .then(data => {
        setFunds(data);
        setLoading(false);
      });
  }, []);

  const total = funds.reduce((sum, f) => sum + (parseFloat(f.allocation_pct) || 0), 0);
  const isValid = Math.abs(total - 100) < 0.01;

  const handleChange = (id, val) => {
    setFunds(funds.map(f => f.fund_id === id ? { ...f, allocation_pct: val } : f));
  };

  const handleSave = async () => {
    if (!isValid) return;
    try {
      const res = await fetch('http://localhost:3001/api/model-funds', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ funds })
      });
      if (res.ok) {
        alert('Model plan updated!');
        onUpdate();
      }
    } catch (err) {
      console.error('Update failed:', err);
    }
  };

  if (loading) return <div>Loading model...</div>;

  return (
    <div className="edit-plan-content">
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ margin: 0 }}>Edit Recommended Plan</h2>
        <p style={{ color: '#64748b', marginTop: '0.5rem' }}>Adjust target percentages for Wealth Builder 2025.</p>
      </div>

      <div className="card">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {funds.map(fund => (
            <div key={fund.fund_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{fund.fund_name}</div>
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{fund.asset_class}</div>
              </div>
              <div style={{ width: '120px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input 
                  type="number" 
                  value={fund.allocation_pct} 
                  onChange={(e) => handleChange(fund.fund_id, e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                />
                <span>%</span>
              </div>
            </div>
          ))}

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: isValid ? '#10b981' : '#ef4444' }}>
              {!isValid && <AlertTriangle size={20} />}
              <span style={{ fontWeight: 'bold' }}>Total Allocation: {total}%</span>
              {!isValid && <span style={{ fontSize: '0.85rem' }}>(Must be exactly 100%)</span>}
            </div>
            <button 
              className="btn btn-primary" 
              disabled={!isValid}
              onClick={handleSave}
              style={{ opacity: isValid ? 1 : 0.5, cursor: isValid ? 'pointer' : 'not-allowed' }}
            >
              <Save size={18} /> Recalculate & Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditPlan;

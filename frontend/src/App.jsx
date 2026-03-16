import React, { useState, useEffect } from 'react';
import { Layout, PieChart as PieIcon, History, Edit3, Briefcase, Users, AlertCircle, CheckCircle } from 'lucide-react';
import Dashboard from './components/Dashboard';
import Holdings from './components/Holdings';
import HistoryScreen from './components/History';
import EditPlan from './components/EditPlan';

const API_BASE = 'http://localhost:3001/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [portfolio, setPortfolio] = useState(null);
  const [history, setHistory] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState('C001');
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = async (clientId = selectedClientId) => {
    setLoading(true);
    try {
      const cRes = await fetch(`${API_BASE}/clients`);
      const cData = await cRes.json();
      setClients(cData);

      const res = await fetch(`${API_BASE}/portfolio/${clientId}`);
      const data = await res.json();
      setPortfolio(data);

      const histRes = await fetch(`${API_BASE}/rebalance/history/${clientId}`);
      const histData = await histRes.json();
      setHistory(histData);
    } catch (err) {
      console.error('Fetch error:', err);
      showToast('Connection failed. Is the backend running?', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedClientId]);

  const renderContent = () => {
    if (loading) return <div style={{ textAlign: 'center', padding: '4rem', color: '#64748b' }}>
      <div className="spinner" style={{ marginBottom: '1rem' }}>⏳</div>
      Refining portfolio data...
    </div>;
    
    if (!portfolio) return <div className="card">Error loading portfolio. Check backend.</div>;

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard portfolio={portfolio} onSave={() => { fetchData(); showToast('Recommendation saved!'); }} onApply={() => { fetchData(); showToast('Portfolio rebalanced!'); }} />;
      case 'holdings':
        return <Holdings portfolio={portfolio} />;
      case 'history':
        return <HistoryScreen history={history} clientId={selectedClientId} onRefresh={fetchData} />;
      case 'edit':
        return <EditPlan onUpdate={() => { fetchData(); setActiveTab('dashboard'); showToast('Model plan updated!'); }} />;
      default:
        return <Dashboard portfolio={portfolio} />;
    }
  };

  return (
    <div className="container">
      {toast && (
        <div style={{
          position: 'fixed', top: '2rem', right: '2rem', zIndex: 1000,
          background: toast.type === 'success' ? '#10b981' : '#ef4444',
          color: 'white', padding: '1rem 1.5rem', borderRadius: '8px',
          boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          animation: 'slideIn 0.3s ease-out'
        }}>
          {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          {toast.message}
        </div>
      )}

      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 800 }}>
            WealthAdvisor Pro
          </h1>
          <p style={{ color: '#64748b' }}>Precision wealth management and rebalancing tools.</p>
        </div>
        
        <div className="card" style={{ padding: '0.75rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Users size={20} color="#2563eb" />
          <select 
            value={selectedClientId} 
            onChange={(e) => setSelectedClientId(e.target.value)}
            style={{ border: 'none', background: 'transparent', fontWeight: 600, fontSize: '1rem', outline: 'none', cursor: 'pointer' }}
          >
            {clients.map(c => (
              <option key={c.client_id} value={c.client_id}>{c.client_name}</option>
            ))}
          </select>
        </div>
      </header>

      <nav>
        <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => setActiveTab('dashboard')}>
          <Layout size={18} /> Dashboard
        </button>
        <button className={activeTab === 'holdings' ? 'active' : ''} onClick={() => setActiveTab('holdings')}>
          <Briefcase size={18} /> My Assets
        </button>
        <button className={activeTab === 'history' ? 'active' : ''} onClick={() => setActiveTab('history')}>
          <History size={18} /> Activity Log
        </button>
        <button className={activeTab === 'edit' ? 'active' : ''} onClick={() => setActiveTab('edit')}>
          <Edit3 size={18} /> System Config
        </button>
      </nav>

      <main>
        {renderContent()}
      </main>

      <style>{`
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        .spinner { animation: rotate 2s linear infinite; display: inline-block; font-size: 2rem; }
        @keyframes rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

export default App;

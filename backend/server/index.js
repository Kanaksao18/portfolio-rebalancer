const express = require('express');
const cors = require('cors');
const { getDb } = require('./db');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Get all clients
app.get('/api/clients', async (req, res) => {
  try {
    const db = await getDb();
    const clients = await db.all('SELECT * FROM clients');
    res.json(clients);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get model funds
app.get('/api/model-funds', async (req, res) => {
  try {
    const db = await getDb();
    const funds = await db.all('SELECT * FROM model_funds');
    res.json(funds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update model fund allocation
app.put('/api/model-funds', async (req, res) => {
  const { funds } = req.body; // Array of { fund_id, allocation_pct }

  const total = funds.reduce((sum, f) => sum + parseFloat(f.allocation_pct), 0);
  if (Math.abs(total - 100) > 0.01) {
    return res.status(400).json({ error: 'Total allocation must be exactly 100%' });
  }

  try {
    const db = await getDb();
    await db.run('BEGIN TRANSACTION');
    for (const fund of funds) {
      await db.run('UPDATE model_funds SET allocation_pct = ? WHERE fund_id = ?', [fund.allocation_pct, fund.fund_id]);
    }
    await db.run('COMMIT');
    res.json({ message: 'Model funds updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get client holdings and rebalance data
app.get('/api/portfolio/:client_id', async (req, res) => {
  const { client_id } = req.params;
  try {
    const db = await getDb();
    const client = await db.get('SELECT * FROM clients WHERE client_id = ?', client_id);
    if (!client) return res.status(404).json({ error: 'Client not found' });

    const holdings = await db.all('SELECT * FROM client_holdings WHERE client_id = ?', client_id);
    const modelFunds = await db.all('SELECT * FROM model_funds');

    // Calculate Rebalancing Logic
    const totalValue = holdings.reduce((sum, h) => sum + h.current_value, 0);

    // Map holdings for easy access
    const holdingsMap = holdings.reduce((acc, h) => {
      acc[h.fund_id] = h;
      return acc;
    }, {});

    const rebalanceData = modelFunds.map(mf => {
      const holding = holdingsMap[mf.fund_id];
      const currentValue = holding ? holding.current_value : 0;
      const currentPct = (currentValue / totalValue) * 100;
      const targetPct = mf.allocation_pct;
      const drift = targetPct - currentPct;

      // Amount to buy/sell = (target % - current %) x total portfolio value / 100
      const amount = (drift / 100) * totalValue;
      const action = amount > 0 ? 'BUY' : 'SELL';

      return {
        fund_id: mf.fund_id,
        fund_name: mf.fund_name,
        current_value: currentValue,
        current_pct: currentPct.toFixed(1),
        target_pct: targetPct.toFixed(1),
        drift: drift.toFixed(1),
        action: action,
        amount: Math.abs(amount).toFixed(2),
        is_model_fund: true
      };
    });

    // Add holdings NOT in model
    const nonModelHoldings = holdings.filter(h => !modelFunds.find(mf => mf.fund_id === h.fund_id));
    const nonModelData = nonModelHoldings.map(h => ({
      fund_id: h.fund_id,
      fund_name: h.fund_name,
      current_value: h.current_value,
      current_pct: totalValue > 0 ? ((h.current_value / totalValue) * 100).toFixed(1) : "0",
      target_pct: null,
      drift: null,
      action: 'REVIEW',
      amount: h.current_value.toFixed(2),
      is_model_fund: false
    }));

    res.json({
      client: {
        ...client,
        client_name: client.client_name // Ensure name is passed
      },
      totalValue,
      rebalanceItems: [...rebalanceData, ...nonModelData]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save rebalance session
app.post('/api/rebalance/save', async (req, res) => {
  const { client_id, portfolio_value, total_to_buy, total_to_sell, net_cash_needed, items } = req.body;
  try {
    const db = await getDb();
    await db.run('BEGIN TRANSACTION');

    const result = await db.run(
      'INSERT INTO rebalance_sessions (client_id, portfolio_value, total_to_buy, total_to_sell, net_cash_needed, status) VALUES (?, ?, ?, ?, ?, ?)',
      [client_id, portfolio_value, total_to_buy, total_to_sell, net_cash_needed, 'PENDING']
    );

    const sessionId = result.lastID;

    for (const item of items) {
      await db.run(
        `INSERT INTO rebalance_items 
        (session_id, fund_id, fund_name, action, amount, current_pct, target_pct, post_rebalance_pct, is_model_fund) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sessionId, item.fund_id, item.fund_name, item.action, item.amount,
          item.current_pct, item.target_pct, item.post_rebalance_pct, item.is_model_fund ? 1 : 0
        ]
      );
    }

    await db.run('COMMIT');
    res.json({ success: true, sessionId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Apply rebalance (Update holdings)
app.post('/api/rebalance/apply', async (req, res) => {
  const { session_id, client_id } = req.body;
  try {
    const db = await getDb();
    await db.run('BEGIN TRANSACTION');

    // Get rebalance items for this session
    const items = await db.all('SELECT * FROM rebalance_items WHERE session_id = ?', session_id);

    // Update or Insert into client_holdings
    for (const item of items) {
      if (item.action === 'REVIEW') continue;

      const currentHolding = await db.get('SELECT * FROM client_holdings WHERE client_id = ? AND fund_id = ?', [client_id, item.fund_id]);

      const session = await db.get('SELECT portfolio_value FROM rebalance_sessions WHERE session_id = ?', session_id);
      const totalValue = session.portfolio_value;
      const targetValue = (item.target_pct / 100) * totalValue;

      if (currentHolding) {
        await db.run(
          'UPDATE client_holdings SET current_value = ? WHERE holding_id = ?',
          [targetValue, currentHolding.holding_id]
        );
      } else {
        await db.run(
          'INSERT INTO client_holdings (client_id, fund_id, fund_name, current_value) VALUES (?, ?, ?, ?)',
          [client_id, item.fund_id, item.fund_name, targetValue]
        );
      }
    }

    // Update session status
    await db.run('UPDATE rebalance_sessions SET status = ? WHERE session_id = ?', ['APPLIED', session_id]);

    await db.run('COMMIT');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get specific session details
app.get('/api/rebalance/session/:session_id', async (req, res) => {
  try {
    const db = await getDb();
    const session = await db.get('SELECT * FROM rebalance_sessions WHERE session_id = ?', req.params.session_id);
    const items = await db.all('SELECT * FROM rebalance_items WHERE session_id = ?', req.params.session_id);
    res.json({ ...session, items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get rebalance history for a client
app.get('/api/rebalance/history/:client_id', async (req, res) => {
  try {
    const db = await getDb();
    const history = await db.all(
      'SELECT * FROM rebalance_sessions WHERE client_id = ? ORDER BY created_at DESC',
      req.params.client_id
    );
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));

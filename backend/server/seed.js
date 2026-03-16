const { getDb } = require('./db');

async function seed() {
  const db = await getDb();

  console.log('Creating tables...');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      client_id TEXT PRIMARY KEY,
      client_name TEXT,
      total_invested REAL
    );

    CREATE TABLE IF NOT EXISTS model_funds (
      fund_id TEXT PRIMARY KEY,
      fund_name TEXT,
      asset_class TEXT,
      allocation_pct REAL
    );

    CREATE TABLE IF NOT EXISTS client_holdings (
      holding_id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id TEXT,
      fund_id TEXT,
      fund_name TEXT,
      current_value REAL,
      FOREIGN KEY (client_id) REFERENCES clients (client_id)
    );

    CREATE TABLE IF NOT EXISTS rebalance_sessions (
      session_id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      portfolio_value REAL,
      total_to_buy REAL,
      total_to_sell REAL,
      net_cash_needed REAL,
      status TEXT,
      FOREIGN KEY (client_id) REFERENCES clients (client_id)
    );

    CREATE TABLE IF NOT EXISTS rebalance_items (
      item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER,
      fund_id TEXT,
      fund_name TEXT,
      action TEXT,
      amount REAL,
      current_pct REAL,
      target_pct REAL,
      post_rebalance_pct REAL,
      is_model_fund INTEGER,
      FOREIGN KEY (session_id) REFERENCES rebalance_sessions (session_id)
    );
  `);

  console.log('Seeding data...');

  // Seed Clients
  await db.run('INSERT OR IGNORE INTO clients (client_id, client_name, total_invested) VALUES (?, ?, ?)', 
    'C001', 'Amit Sharma', 500000);
  await db.run('INSERT OR IGNORE INTO clients (client_id, client_name, total_invested) VALUES (?, ?, ?)', 
    'C002', 'Priya Nair', 800000);
  await db.run('INSERT OR IGNORE INTO clients (client_id, client_name, total_invested) VALUES (?, ?, ?)', 
    'C003', 'Rohan Mehta', 1000000);

  // Seed Model Funds
  const modelFunds = [
    ['F001', 'Mirae Asset Large Cap Fund', 'EQUITY', 30],
    ['F002', 'Parag Parikh Flexi Cap Fund', 'EQUITY', 25],
    ['F003', 'HDFC Mid Cap Opportunities Fund', 'EQUITY', 20],
    ['F004', 'ICICI Prudential Bond Fund', 'DEBT', 15],
    ['F005', 'Nippon India Gold ETF', 'GOLD', 10]
  ];

  for (const fund of modelFunds) {
    await db.run('INSERT OR IGNORE INTO model_funds (fund_id, fund_name, asset_class, allocation_pct) VALUES (?, ?, ?, ?)', fund);
  }

  // Seed Client Holdings (Amit Sharma)
  const amitHoldings = [
    ['C001', 'F001', 'Mirae Asset Large Cap Fund', 90000],
    ['C001', 'F002', 'Parag Parikh Flexi Cap Fund', 155000],
    ['C001', 'F004', 'ICICI Prudential Bond Fund', 110000],
    ['C001', 'F005', 'Nippon India Gold ETF', 145000],
    ['C001', 'F006', 'Axis Bluechip Fund', 80000]
  ];

  // Clear existing holdings to avoid duplicates on re-run
  await db.run('DELETE FROM client_holdings WHERE client_id = ?', 'C001');

  for (const h of amitHoldings) {
    await db.run('INSERT INTO client_holdings (client_id, fund_id, fund_name, current_value) VALUES (?, ?, ?, ?)', h);
  }

  console.log('Seeding completed successfully!');
  await db.close();
}

seed().catch(err => {
  console.error('Seed failed:', err);
});

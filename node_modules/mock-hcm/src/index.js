const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// In-memory pseudo DB for the HCM
const balances = {
  'emp-1_loc-US': { employeeId: 'emp-1', locationId: 'loc-US', balance: 15, name: 'Alice' },
  'emp-2_loc-EU': { employeeId: 'emp-2', locationId: 'loc-EU', balance: 25, name: 'Bob' },
  'emp-3_loc-US': { employeeId: 'emp-3', locationId: 'loc-US', balance: 5, name: 'Charlie' }
};

// 1. Real-time GET balance
app.get('/api/v1/balances', (req, res) => {
  const { employeeId, locationId } = req.query;
  if (!employeeId || !locationId) {
    return res.status(400).json({ error: 'Missing employeeId or locationId' });
  }

  const key = `${employeeId}_${locationId}`;
  const record = balances[key];
  if (!record) {
    return res.status(404).json({ error: 'Balance record not found' });
  }

  return res.json({
    employeeId: record.employeeId,
    locationId: record.locationId,
    balance: record.balance
  });
});

// 2. Real-time POST time-off (Submit request)
app.post('/api/v1/time-off', (req, res) => {
  const { employeeId, locationId, days } = req.body;

  if (!employeeId || !locationId || !days || days <= 0) {
    return res.status(400).json({ error: 'Invalid input' });
  }

  const key = `${employeeId}_${locationId}`;
  const record = balances[key];

  if (!record) {
    return res.status(404).json({ error: 'Employee or Location not found in HCM' });
  }

  if (record.balance < days) {
    // Explicit Validation Error from HCM
    return res.status(400).json({ error: 'Insufficient balance' });
  }

  // Deduct
  record.balance -= days;

  return res.status(200).json({
    message: 'Time off successfully recorded in HCM',
    employeeId,
    locationId,
    newBalance: record.balance
  });
});

// 3. Admin endpoint to reset / seed balances independently to test sync
app.post('/api/admin/refresh', (req, res) => {
  // e.g. Work anniversary simulation
  Object.keys(balances).forEach(key => {
    balances[key].balance += 5; // Adds 5 days to everyone
  });
  return res.json({ message: 'Balances refreshed, +5 added to all', balances });
});

// 4. Batch sync hook (For Mock HCM to SEND entire corpus to ReadyOn)
// This is typically called by a CRON in Mock HCM
app.post('/api/admin/trigger-batch-sync', async (req, res) => {
  const readyOnWebhookUrl = req.body.webhookUrl || 'http://localhost:3000/sync/batch';
  
  try {
    const corpus = Object.values(balances);
    // Dynamic import for node-fetch if using Node 16/18 or you can use native fetch on Node 18+
    const response = await fetch(readyOnWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ balances: corpus })
    });
    
    if (!response.ok) {
      throw new Error(`Failed with status ${response.status}`);
    }
    return res.json({ message: 'Batch sync sent successfully' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to push batch sync', details: err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Mock HCM running on port ${PORT}`);
});

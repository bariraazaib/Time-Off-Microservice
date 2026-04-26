import React, { useState, useEffect } from 'react';
import './index.css';

const employees = [
  { id: 'emp-1', name: 'Alice', location: 'loc-US' },
  { id: 'emp-2', name: 'Bob', location: 'loc-EU' },
  { id: 'emp-3', name: 'Charlie', location: 'loc-US' },
];

function App() {
  const [employeeId, setEmployeeId] = useState('emp-1');
  const [locationId, setLocationId] = useState('loc-US');
  const [dashboard, setDashboard] = useState({ balance: 0, requests: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [days, setDays] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`http://localhost:3000/time-off/dashboard?employeeId=${employeeId}&locationId=${locationId}`);
      if (!res.ok) throw new Error('Failed to fetch dashboard. Is the backend running?');
      const data = await res.json();
      setDashboard(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [employeeId, locationId]);

  const handleRequestTimeOff = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('http://localhost:3000/time-off/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId, locationId, days: parseInt(days) })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Error requesting time off');
      } else {
        setShowModal(false);
        fetchDashboard();
      }
    } catch (err) {
      alert('Network error. Is the backend running on port 3000?');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedEmployee = employees.find(e => e.id === employeeId);

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '1.5rem' }}>
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 900, background: 'linear-gradient(135deg, #e91e8c, #9c27b0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', margin: 0 }}>
            ✨ ReadyOn Time-Off
          </h1>
          <p style={{ margin: '4px 0 0', opacity: 0.6, fontSize: '0.9rem' }}>Manage your leave beautifully</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {employees.map(emp => (
            <button
              key={emp.id}
              onClick={() => { setEmployeeId(emp.id); setLocationId(emp.location); }}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '9999px',
                border: '2px solid',
                borderColor: employeeId === emp.id ? '#e91e8c' : '#f8bbd0',
                background: employeeId === emp.id ? 'linear-gradient(135deg, #f8bbd0, #fce4ec)' : 'white',
                color: '#4a148c',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {emp.name}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <div style={{ background: '#fde8e8', color: '#c62828', padding: '1rem', borderRadius: '0.75rem', marginBottom: '1.5rem', border: '1px solid #ffcdd2' }}>
          ⚠️ {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
        {/* Balance Card */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div style={{ fontSize: '3rem' }}>🌸</div>
          <h2 style={{ margin: 0, opacity: 0.7, fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Available Balance</h2>
          <div style={{ fontSize: '5rem', fontWeight: 900, lineHeight: 1, color: '#9c27b0' }}>
            {loading ? '…' : dashboard.balance}
          </div>
          <p style={{ margin: 0, opacity: 0.5, fontSize: '0.85rem' }}>Days for {selectedEmployee?.name} · {locationId}</p>
          <button className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }} onClick={() => setShowModal(true)}>
            Request Time Off 🌴
          </button>
          <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={fetchDashboard}>
            🔄 Refresh
          </button>
        </div>

        {/* Request History */}
        <div className="glass-card" style={{ flex: 1 }}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.2rem', fontWeight: 700 }}>📋 Request History</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '400px', overflowY: 'auto' }}>
            {dashboard.requests.length === 0 && !loading ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', opacity: 0.4, fontStyle: 'italic' }}>
                No requests yet.<br />Take a break! 💖
              </div>
            ) : (
              dashboard.requests.map(req => (
                <div
                  key={req.id}
                  style={{
                    background: 'rgba(255,255,255,0.5)',
                    borderRadius: '1rem',
                    padding: '0.75rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    border: '1px solid rgba(248,187,208,0.3)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{req.days} Day{req.days > 1 ? 's' : ''}</div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.55 }}>{new Date(req.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                    {req.rejectionReason && <div style={{ fontSize: '0.7rem', color: '#c62828', marginTop: '2px' }}>{req.rejectionReason}</div>}
                  </div>
                  <span className={`badge-${req.status.toLowerCase()}`}>{req.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.25)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 50 }}>
          <div className="glass-card" style={{ maxWidth: '420px', width: '100%' }}>
            <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.5rem', fontWeight: 800, textAlign: 'center' }}>Plan your getaway 🌺</h2>
            <p style={{ margin: '0 0 1.5rem', opacity: 0.5, textAlign: 'center', fontSize: '0.9rem' }}>
              {selectedEmployee?.name} · {locationId} · {dashboard.balance} days left
            </p>
            <form onSubmit={handleRequestTimeOff}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.5rem', fontSize: '0.9rem' }}>How many days do you need?</label>
                <input
                  type="number"
                  min="1"
                  max="365"
                  className="input-field"
                  style={{ fontSize: '2rem', textAlign: 'center', fontWeight: 700 }}
                  value={days}
                  onChange={e => setDays(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} disabled={submitting}>
                  {submitting ? 'Submitting…' : 'Submit ✨'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

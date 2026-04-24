import React, { useState, useEffect } from 'react';
import './index.css';

function App() {
  const [employeeId, setEmployeeId] = useState('emp-1');
  const [locationId, setLocationId] = useState('loc-US');
  const [dashboard, setDashboard] = useState({ balance: 0, requests: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [days, setDays] = useState(1);

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`http://localhost:3000/time-off/dashboard?employeeId=${employeeId}&locationId=${locationId}`);
      if (!res.ok) {
        throw new Error('Failed to fetch dashboard');
      }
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
        alert('Request processed successfully! Status: ' + data.status);
        setShowModal(false);
        fetchDashboard();
      }
    } catch (err) {
      alert('Network error. Failed to request time off.');
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <header className="flex items-center justify-between py-6">
        <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pastel-rose to-pastel-dark">
          ✨ ReadyOn Time-Off ✨
        </h1>
        <div className="flex gap-4">
          <input
            type="text"
            className="input-field max-w-[150px]"
            value={employeeId}
            onChange={e => setEmployeeId(e.target.value)}
            placeholder="Employee ID"
          />
          <input
            type="text"
            className="input-field max-w-[150px]"
            value={locationId}
            onChange={e => setLocationId(e.target.value)}
            placeholder="Location ID"
          />
        </div>
      </header>

      {error && <div className="bg-red-100 text-red-500 p-4 rounded-xl mb-6">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="glass-card md:col-span-1 flex flex-col items-center justify-center space-y-4">
          <h2 className="text-2xl font-bold opacity-80">Remaining Balance</h2>
          <div className="text-7xl font-extrabold text-pastel-dark drop-shadow-sm">
            {loading ? '...' : dashboard.balance}
          </div>
          <p className="text-sm uppercase tracking-widest opacity-60">Days Available</p>
          
          <button 
            className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
            onClick={() => setShowModal(true)}
          >
            <span>Request Time Off</span>
            <span className="text-xl">🌸</span>
          </button>
        </div>

        <div className="glass-card md:col-span-2">
          <h2 className="text-2xl font-bold opacity-80 mb-4">Recent Requests</h2>
          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
            {dashboard.requests.map(req => (
              <div key={req.id} className="bg-white bg-opacity-40 p-4 rounded-2xl flex justify-between items-center shadow-sm">
                <div>
                  <div className="font-bold text-lg">{req.days} Day(s)</div>
                  <div className="text-xs opacity-60">{new Date(req.createdAt).toLocaleDateString()}</div>
                  {req.rejectionReason && (
                    <div className="text-xs text-red-500 mt-1">{req.rejectionReason}</div>
                  )}
                </div>
                <div>
                  <span className={`px-4 py-1 rounded-full text-sm font-bold shadow-sm ${
                    req.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                    req.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {req.status}
                  </span>
                </div>
              </div>
            ))}
            {dashboard.requests.length === 0 && !loading && (
              <div className="text-center opacity-50 py-10 italic">
                No recent time off requests. Treat yourself to a break! 💖
              </div>
            )}
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-card max-w-md w-full animate-[bounce_0.3s_ease-out]">
            <h2 className="text-2xl font-bold mb-6 text-center">Plan your escape 🌴</h2>
            <form onSubmit={handleRequestTimeOff}>
              <div className="mb-4">
                <label className="block text-sm font-bold mb-2 opacity-80">How many days?</label>
                <input 
                  type="number" 
                  min="1" 
                  max="365"
                  className="input-field text-2xl text-center" 
                  value={days}
                  onChange={e => setDays(e.target.value)}
                  required
                />
              </div>
              <div className="flex gap-4 mt-8">
                <button type="button" className="btn-secondary flex-1" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary flex-1">Submit ✨</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

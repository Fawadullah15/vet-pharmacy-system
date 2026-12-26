import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Customers from './pages/Customers';
import Suppliers from './pages/Suppliers';
import Invoices from './pages/Invoices';
import Dues from './pages/Dues';
import Purchasing from './pages/Purchasing';
import Analytics from './pages/Analytics';
import Payments from './pages/Payments';
import Settings from './pages/Settings';
import ActivationScreen from './pages/ActivationScreen';

const API_URL = 'http://localhost:8000/api';

// App states: 'loading' | 'trial' | 'expired' | 'needs_license' | 'ready'
function App() {
  const [appState, setAppState] = useState('loading');
  const [trialInfo, setTrialInfo] = useState(null);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const res = await axios.get(`${API_URL}/trial-status`);
      const data = res.data;

      if (data.licensed) {
        setAppState('ready');
      } else if (data.expired) {
        setTrialInfo(data);
        setAppState('expired');
      } else {
        setTrialInfo(data);
        setAppState('trial');
      }
    } catch {
      // Server not ready yet — retry
      setTimeout(checkStatus, 1500);
    }
  };

  // ── Loading spinner ──────────────────────────────────────────────────────
  if (appState === 'loading') {
    return (
      <div style={{
        minHeight: '100vh', background: '#0F172A',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: '"Inter", system-ui, sans-serif', color: '#94A3B8',
        fontSize: '15px', flexDirection: 'column', gap: '16px',
      }}>
        <div style={{
          width: '48px', height: '48px',
          border: '3px solid rgba(37,99,235,0.2)',
          borderTop: '3px solid #2563EB',
          borderRadius: '50%',
          animation: 'spin 0.9s linear infinite',
        }} />
        <span>Starting Pharmacy Manager…</span>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // ── Trial expired screen ─────────────────────────────────────────────────
  if (appState === 'expired') {
    return (
      <ActivationScreen
        mode="expired"
        trialInfo={trialInfo}
        onActivated={() => setAppState('ready')}
      />
    );
  }

  // ── Needs license (this path is not currently used but kept for safety) ──
  if (appState === 'needs_license') {
    return (
      <ActivationScreen
        mode="activation"
        trialInfo={trialInfo}
        onActivated={() => setAppState('ready')}
      />
    );
  }

  // ── Full app (trial active OR licensed) ──────────────────────────────────
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout trialInfo={appState === 'trial' ? trialInfo : null} />}>
          <Route index element={<Dashboard />} />
          <Route path="sales" element={<Sales />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="customers" element={<Customers />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="payments" element={<Payments />} />
          <Route path="dues" element={<Dues />} />
          <Route path="purchasing" element={<Purchasing />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;

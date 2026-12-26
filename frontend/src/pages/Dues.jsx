import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CreditCard, Search, Pencil, Check, X } from 'lucide-react';
import { motion } from 'framer-motion';

const API_URL = 'http://localhost:8000/api';

export default function Dues() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [payAmount, setPayAmount] = useState('');

  const fetch = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API_URL}/customers`);
      setCustomers(r.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handlePay = async (customer) => {
    const amount = parseFloat(payAmount);
    if (isNaN(amount) || amount <= 0) return;
    try {
      await axios.post(`${API_URL}/customers/${customer.id}/pay-due`, {
        amount,
        payment_method: 'Cash',
        notes: `Recorded due payment of Rs ${amount} for ${customer.name}`
      });
      setEditingId(null);
      setPayAmount('');
      fetch();
    } catch (e) { alert('Error recording payment'); }
  };

  const withDues = customers.filter(c => c.credit_balance > 0);
  const filtered = withDues.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search)
  );

  const totalDues = withDues.reduce((sum, c) => sum + c.credit_balance, 0);

  return (
    <div className="space-y-6">
      <div className="page-header flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Pending Dues</h1>
          <p className="page-subtitle">Track and record outstanding customer balances</p>
        </div>
        
        <div className="card-p bg-surface border-l-4 border-l-danger flex items-center justify-between gap-6 py-4 px-6 rounded-2xl shadow-[0_1px_3px_0_rgba(0,0,0,0.04)]">
          <div>
            <p className="text-sm text-text-subtle font-medium uppercase tracking-wider">Total Outstanding</p>
            <p className="text-3xl font-bold text-danger mt-1">Rs {totalDues.toFixed(2)}</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-danger/10 flex items-center justify-center text-danger">
            <CreditCard size={24} />
          </div>
        </div>
      </div>

      {withDues.length === 0 && !loading ? (
        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="empty-state"
        >
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center text-success mx-auto mb-4">
            <CreditCard size={32} />
          </div>
          <h3 className="font-bold text-text text-xl mb-2">No Pending Dues</h3>
          <p className="text-text-muted">All customer accounts are clear!</p>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_3px_0_rgba(0,0,0,0.04)]"
        >
          <div className="p-4 border-b border-border bg-surface">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
              <input 
                value={search} 
                onChange={e => setSearch(e.target.value)} 
                placeholder="Search by name or phone..." 
                className="search-bar w-full pl-10 pr-4 py-2 border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm bg-bg transition-shadow" 
              />
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                {['Customer', 'Phone', 'Outstanding Due', 'Action'].map(h => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="px-6 py-12 text-center text-text-muted">Loading...</td></tr>
              ) : filtered.map(c => (
                <tr key={c.id}>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-text">{c.name}</div>
                    {c.address && <div className="text-xs text-text-muted mt-0.5">{c.address}</div>}
                  </td>
                  <td className="px-6 py-4 text-sm text-text-muted">{c.phone || '—'}</td>
                  <td className="px-6 py-4">
                    <span className="text-danger font-bold text-lg">Rs {c.credit_balance.toFixed(2)}</span>
                  </td>
                  <td className="px-6 py-4">
                    {editingId === c.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={payAmount}
                          onChange={e => setPayAmount(e.target.value)}
                          placeholder={`Max ${c.credit_balance}`}
                          className="input-field w-32 px-3 py-1.5"
                          autoFocus
                        />
                        <button onClick={() => handlePay(c)} className="btn-primary p-1.5 min-w-0" title="Confirm Payment">
                          <Check size={16} />
                        </button>
                        <button onClick={() => { setEditingId(null); setPayAmount(''); }} className="btn-ghost p-1.5 min-w-0" title="Cancel">
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setEditingId(c.id); setPayAmount(''); }}
                        className="btn-primary"
                      >
                        <Pencil size={16} className="mr-1 inline" /> Pay Due
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}
    </div>
  );
}

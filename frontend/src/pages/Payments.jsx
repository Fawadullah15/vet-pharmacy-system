import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BadgeDollarSign, Search, ArrowUpRight, ArrowDownLeft, Calendar } from 'lucide-react';
import { motion } from 'framer-motion';

const API_URL = 'http://localhost:8000/api';
const PKT = 'Asia/Karachi';

const formatPKTime = (dateStr) => {
  return new Date(dateStr).toLocaleString('en-PK', {
    timeZone: PKT,
    dateStyle: 'medium',
    timeStyle: 'short'
  });
};

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/payments`);
      setPayments(res.data);
    } catch (e) {
      console.error('Error fetching payments:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const filtered = payments.filter(p => 
    p.payment_type.toLowerCase().includes(search.toLowerCase()) ||
    (p.notes || '').toLowerCase().includes(search.toLowerCase()) ||
    p.payment_method.toLowerCase().includes(search.toLowerCase())
  );

  const totalInbound = payments
    .filter(p => p.payment_type !== 'Purchase Payment')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalOutbound = payments
    .filter(p => p.payment_type === 'Purchase Payment')
    .reduce((sum, p) => sum + p.amount, 0);
    
  const net = totalInbound - totalOutbound;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      className="space-y-6"
    >
      <div className="page-header flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Payments & Transactions</h1>
          <p className="page-subtitle">Audit log of all inbound and outbound payments</p>
        </div>
        <div className="flex gap-4">
          <div className="card-p py-3 px-5 border-l-4 border-success flex flex-col justify-center shadow-[0_1px_3px_0_rgba(0,0,0,0.04)]">
            <p className="text-xs text-text-subtle font-medium uppercase tracking-wider mb-1">Total Inbound</p>
            <p className="text-xl font-bold text-success">Rs {totalInbound.toFixed(2)}</p>
          </div>
          <div className="card-p py-3 px-5 border-l-4 border-danger flex flex-col justify-center shadow-[0_1px_3px_0_rgba(0,0,0,0.04)]">
            <p className="text-xs text-text-subtle font-medium uppercase tracking-wider mb-1">Total Outbound</p>
            <p className="text-xl font-bold text-danger">Rs {totalOutbound.toFixed(2)}</p>
          </div>
          <div className={`card-p py-3 px-5 border-l-4 flex flex-col justify-center shadow-[0_1px_3px_0_rgba(0,0,0,0.04)] ${net >= 0 ? 'border-primary' : 'border-warning'}`}>
            <p className="text-xs text-text-subtle font-medium uppercase tracking-wider mb-1">Net Balance</p>
            <p className={`text-xl font-bold ${net >= 0 ? 'text-primary' : 'text-warning'}`}>Rs {Math.abs(net).toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="card-p p-0 overflow-hidden shadow-[0_1px_3px_0_rgba(0,0,0,0.04)]">
        <div className="p-4 border-b border-border flex justify-between items-center gap-4 bg-surface">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
            <input
              type="text"
              placeholder="Search payments by type, notes, or method..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-10 w-full"
            />
          </div>
          <button 
            onClick={fetchPayments}
            className="btn-outline"
          >
            Refresh List
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Ref ID</th>
                <th>Method</th>
                <th>Date & Time</th>
                <th>Notes</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-text-muted">Loading payment transactions...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-text-muted">
                    <div className="empty-state">
                      <BadgeDollarSign size={40} className="mx-auto mb-3 opacity-20" />
                      <p>No payment history records found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map(p => {
                  const isInbound = p.payment_type !== 'Purchase Payment';
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          {isInbound ? (
                            <span className="badge badge-success flex items-center gap-1">
                              <ArrowDownLeft size={14} />
                              {p.payment_type}
                            </span>
                          ) : (
                            <span className="badge badge-danger flex items-center gap-1">
                              <ArrowUpRight size={14} />
                              {p.payment_type}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="font-medium text-text-subtle">
                        {p.reference_id ? `#${p.reference_id}` : '—'}
                      </td>
                      <td>
                        <span className="badge badge-neutral">
                          {p.payment_method}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5 text-text-muted">
                          <Calendar size={14} />
                          {formatPKTime(p.created_at)}
                        </div>
                      </td>
                      <td className="max-w-xs truncate text-text-muted">
                        {p.notes || '—'}
                      </td>
                      <td className="text-right">
                        <span className={`font-bold text-base ${isInbound ? 'text-success' : 'text-danger'}`}>
                          {isInbound ? '+' : '-'} Rs {p.amount.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}

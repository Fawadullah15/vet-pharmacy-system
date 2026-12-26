import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Receipt, Search, FileText, X, Printer } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:8000/api';

export default function Invoices() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchSales();
  }, []);

  const fetchSales = async () => {
    try {
      const res = await axios.get(`${API_URL}/sales`);
      setSales(res.data);
    } catch (error) {
      console.error('Error fetching sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredSales = sales.filter(s => 
    s.id.toString().includes(searchTerm) ||
    s.payment_method.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (new Date(s.created_at).toLocaleDateString().includes(searchTerm))
  );

  const getPaymentBadge = (method) => {
    const m = method.toLowerCase();
    if (m === 'cash') return 'badge-success';
    if (m === 'card') return 'badge-info';
    if (m === 'credit') return 'badge-warning';
    return 'badge-neutral';
  };

  const selectedSale = sales.find(s => s.id === expandedId);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">Invoices & History</h1>
          <p className="page-subtitle">Manage and view all transaction receipts</p>
        </div>
        <div className="badge badge-info text-sm py-2 px-3">
          Total Records: {sales.length}
        </div>
      </div>

      <div className="card-p">
        <div className="mb-6">
          <div className="relative w-full max-w-md search-bar">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-[var(--color-text-muted)]" />
            </div>
            <input
              type="text"
              placeholder="Search by Invoice ID, date, or payment method..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10 w-full"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
          <table className="data-table w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--color-bg)] border-b border-[var(--color-border)]">
                <th className="px-6 py-4 text-xs font-semibold text-[var(--color-text-subtle)] uppercase tracking-wider">Invoice ID</th>
                <th className="px-6 py-4 text-xs font-semibold text-[var(--color-text-subtle)] uppercase tracking-wider">Date & Time</th>
                <th className="px-6 py-4 text-xs font-semibold text-[var(--color-text-subtle)] uppercase tracking-wider">Payment Method</th>
                <th className="px-6 py-4 text-xs font-semibold text-[var(--color-text-subtle)] uppercase tracking-wider">Items</th>
                <th className="px-6 py-4 text-xs font-semibold text-[var(--color-text-subtle)] uppercase tracking-wider text-right">Total</th>
                <th className="px-6 py-4 text-xs font-semibold text-[var(--color-text-subtle)] uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {loading ? (
                <tr><td colSpan="6" className="px-6 py-12 text-center text-[var(--color-text-muted)]">Loading invoices...</td></tr>
              ) : filteredSales.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="empty-state flex flex-col items-center">
                      <Receipt size={48} className="opacity-20 mb-4 text-[var(--color-text-muted)]" />
                      <p className="text-[var(--color-text-muted)]">No invoice records found.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[var(--color-bg)] transition-colors">
                    <td className="px-6 py-4">
                      <span className="badge badge-neutral font-mono font-medium">#{sale.id}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-[var(--color-text-muted)]">
                      {new Date(sale.created_at).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`badge ${getPaymentBadge(sale.payment_method)}`}>
                        {sale.payment_method}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-[var(--color-text-muted)]">{sale.items.length} items</td>
                    <td className="px-6 py-4 font-bold text-[var(--color-text)] text-right">Rs {sale.grand_total.toFixed(2)}</td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        className="btn-ghost inline-flex items-center"
                        onClick={() => setExpandedId(sale.id)}
                      >
                        <FileText className="w-4 h-4 mr-2" /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {expandedId && selectedSale && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[var(--color-navy)]/50 backdrop-blur-sm"
              onClick={() => setExpandedId(null)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] overflow-hidden z-10 flex flex-col max-h-[90vh]"
            >
              {/* Receipt Header */}
              <div className="p-6 text-center border-b border-[var(--color-border)] bg-[var(--color-bg)] relative">
                <button 
                  className="absolute top-4 right-4 p-2 text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] rounded-full transition-colors"
                  onClick={() => setExpandedId(null)}
                >
                  <X className="w-5 h-5" />
                </button>
                
                <div className="mx-auto bg-[var(--color-primary)] w-12 h-12 rounded-xl flex items-center justify-center mb-4 text-white shadow-sm">
                  <Receipt className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-[var(--color-text)]">Vet Pharmacy System</h2>
                <p className="text-sm text-[var(--color-text-muted)] mt-1">Official Invoice Receipt</p>
                <div className="mt-4 flex justify-between items-center bg-white p-3 rounded-xl border border-[var(--color-border)]">
                  <div className="text-left">
                    <p className="text-xs text-[var(--color-text-subtle)] uppercase tracking-wider font-semibold">Invoice No</p>
                    <p className="font-mono font-medium text-[var(--color-text)]">#{selectedSale.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[var(--color-text-subtle)] uppercase tracking-wider font-semibold">Date</p>
                    <p className="text-sm text-[var(--color-text)]">{new Date(selectedSale.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              {/* Receipt Body */}
              <div className="p-6 overflow-y-auto">
                <table className="w-full text-sm mb-6">
                  <thead>
                    <tr className="text-[var(--color-text-subtle)] border-b border-[var(--color-border)]">
                      <th className="text-left pb-3 font-semibold uppercase text-xs tracking-wider">Item</th>
                      <th className="text-center pb-3 font-semibold uppercase text-xs tracking-wider">Qty</th>
                      <th className="text-right pb-3 font-semibold uppercase text-xs tracking-wider">Price</th>
                      <th className="text-right pb-3 font-semibold uppercase text-xs tracking-wider">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {selectedSale.items.map(item => (
                      <tr key={item.id}>
                        <td className="py-3 text-[var(--color-text)] font-medium">{item.medicine?.name || 'Unknown'}</td>
                        <td className="py-3 text-center text-[var(--color-text-muted)]">{item.quantity}</td>
                        <td className="py-3 text-right text-[var(--color-text-muted)]">Rs {item.unit_price.toFixed(2)}</td>
                        <td className="py-3 text-right font-medium text-[var(--color-text)]">Rs {item.total_price.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                <div className="space-y-3 text-sm bg-[var(--color-bg)] p-4 rounded-xl border border-[var(--color-border)]">
                  <div className="flex justify-between text-[var(--color-text-muted)]">
                    <span>Subtotal</span> 
                    <span>Rs {selectedSale.total_amount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--color-text-muted)]">
                    <span>Discount</span> 
                    <span>-Rs {selectedSale.discount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--color-text-muted)]">
                    <span>Tax</span> 
                    <span>Rs {selectedSale.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--color-text)] font-bold text-lg pt-3 border-t border-[var(--color-border)]">
                    <span>Grand Total</span> 
                    <span className="text-[var(--color-primary)]">Rs {selectedSale.grand_total.toFixed(2)}</span>
                  </div>
                </div>
                
                <div className="mt-6 flex justify-center">
                  <span className={`badge ${getPaymentBadge(selectedSale.payment_method)} px-4 py-1.5 text-sm`}>
                    Paid via {selectedSale.payment_method}
                  </span>
                </div>
              </div>

              {/* Receipt Footer */}
              <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-bg)] flex justify-end gap-3">
                <button 
                  className="btn-ghost"
                  onClick={() => setExpandedId(null)}
                >
                  Close
                </button>
                <button 
                  className="btn-primary flex items-center"
                  onClick={() => window.print()}
                >
                  <Printer className="w-4 h-4 mr-2" /> Print Receipt
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, ShoppingBag, ChevronDown, ChevronUp, Trash2, X, Truck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:8000/api';
const PKT = 'Asia/Karachi';

const fmt = (d) => new Date(d).toLocaleString('en-PK', { timeZone: PKT, dateStyle: 'medium', timeStyle: 'short' });

export default function Purchasing() {
  const [purchases, setPurchases] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const [form, setForm] = useState({
    supplier_id: '',
    payment_method: 'Cash',
    amount_paid: '',
    status: 'Received',
    notes: '',
    items: [],
  });

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [p, m, s] = await Promise.all([
        axios.get(`${API_URL}/purchases`),
        axios.get(`${API_URL}/medicines`),
        axios.get(`${API_URL}/suppliers`),
      ]);
      setPurchases(p.data);
      setMedicines(m.data);
      setSuppliers(s.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const openNew = () => {
    setForm({ supplier_id: '', payment_method: 'Cash', amount_paid: '', status: 'Received', notes: '', items: [] });
    setShowModal(true);
  };

  const addItem = () => {
    setForm(f => ({ ...f, items: [...f.items, { medicine_id: '', quantity: 1, unit_cost: '' }] }));
  };

  const updateItem = (i, field, value) => {
    setForm(f => {
      const items = [...f.items];
      items[i] = { ...items[i], [field]: value };
      if (field === 'medicine_id') {
        const med = medicines.find(m => m.id === parseInt(value));
        if (med) items[i].unit_cost = med.purchase_price;
      }
      return { ...f, items };
    });
  };

  const removeItem = (i) => {
    setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  };

  const total = form.items.reduce((sum, it) => sum + (parseFloat(it.quantity) || 0) * (parseFloat(it.unit_cost) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.items.length === 0) return alert('Add at least one item.');
    try {
      const payload = {
        supplier_id: form.supplier_id ? parseInt(form.supplier_id) : null,
        payment_method: form.payment_method,
        amount_paid: parseFloat(form.amount_paid) || 0,
        status: form.status,
        notes: form.notes,
        items: form.items.map(it => ({
          medicine_id: parseInt(it.medicine_id),
          quantity: parseInt(it.quantity),
          unit_cost: parseFloat(it.unit_cost),
        })),
      };
      await axios.post(`${API_URL}/purchases`, payload);
      setShowModal(false);
      fetchAll();
    } catch (err) { alert(err.response?.data?.detail || 'Error saving purchase'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this purchase record?')) return;
    await axios.delete(`${API_URL}/purchases/${id}`); fetchAll();
  };

  const statusBadge = { Received: 'badge-success', Pending: 'badge-warning', Partial: 'badge-neutral' };

  return (
    <div className="space-y-6">
      <div className="page-header flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Purchasing</h1>
          <p className="page-subtitle">Manage purchase orders and supplier invoices</p>
        </div>
        <button onClick={openNew} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> New Purchase
        </button>
      </div>

      <div className="card-p">
        <div className="overflow-hidden rounded-2xl border border-border-light bg-surface shadow-[0_1px_3px_0_rgba(0,0,0,0.04)]">
          <table className="data-table w-full text-left">
            <thead>
              <tr className="border-b border-border bg-bg/50">
                {['#', 'Date', 'Supplier', 'Status', 'Total', 'Paid', 'Remaining', ''].map(h => (
                  <th key={h} className="px-5 py-4 text-xs font-semibold text-text-subtle uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan="8" className="py-12 text-center text-text-muted">Loading...</td></tr>
              ) : purchases.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center text-text-muted">
                    <ShoppingBag size={48} className="mx-auto mb-4 opacity-20" />
                    <p className="text-lg font-medium text-text mb-1">No purchases yet</p>
                    <p className="text-sm">Click "New Purchase" to get started.</p>
                  </td>
                </tr>
              ) : purchases.map(p => (
                <React.Fragment key={p.id}>
                  <tr className={`hover:bg-bg transition-colors cursor-pointer ${expandedId === p.id ? 'bg-primary/5' : ''}`} onClick={() => setExpandedId(expandedId === p.id ? null : p.id)}>
                    <td className="px-5 py-4 font-bold text-text">#{p.id}</td>
                    <td className="px-5 py-4 text-sm text-text-muted">{fmt(p.created_at)}</td>
                    <td className="px-5 py-4 text-sm text-text">
                      <div className="flex items-center gap-2">
                        <Truck size={16} className="text-text-muted" />
                        {p.supplier?.name || '—'}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`badge ${statusBadge[p.status] || 'badge-neutral'}`}>{p.status}</span>
                    </td>
                    <td className="px-5 py-4 font-semibold text-text">Rs {p.total_amount.toFixed(2)}</td>
                    <td className="px-5 py-4 text-success font-medium">Rs {p.amount_paid.toFixed(2)}</td>
                    <td className="px-5 py-4 text-danger font-medium">Rs {Math.max(0, p.total_amount - p.amount_paid).toFixed(2)}</td>
                    <td className="px-5 py-4 flex items-center gap-2 justify-end">
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(p.id); }} className="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors"><Trash2 size={16} /></button>
                      {expandedId === p.id ? <ChevronUp size={16} className="text-text-muted" /> : <ChevronDown size={16} className="text-text-muted" />}
                    </td>
                  </tr>
                  <AnimatePresence>
                    {expandedId === p.id && (
                      <motion.tr
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-bg/50 border-b border-border"
                      >
                        <td colSpan="8" className="px-8 py-6">
                          <div className="bg-surface rounded-xl border border-border overflow-hidden">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-bg border-b border-border">
                                  <th className="px-4 py-3 text-left font-semibold text-text-muted">Medicine</th>
                                  <th className="px-4 py-3 text-center font-semibold text-text-muted">Qty</th>
                                  <th className="px-4 py-3 text-right font-semibold text-text-muted">Unit Cost</th>
                                  <th className="px-4 py-3 text-right font-semibold text-text-muted">Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {p.items.map(it => (
                                  <tr key={it.id} className="hover:bg-bg/50 transition-colors">
                                    <td className="px-4 py-3 text-text font-medium">{it.medicine?.name || '?'}</td>
                                    <td className="px-4 py-3 text-center text-text-muted">{it.quantity}</td>
                                    <td className="px-4 py-3 text-right text-text-muted">Rs {it.unit_cost.toFixed(2)}</td>
                                    <td className="px-4 py-3 text-right font-semibold text-text">Rs {it.total_cost.toFixed(2)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          {p.notes && <p className="mt-4 text-sm text-text-muted italic border-l-2 border-primary/30 pl-3">Note: {p.notes}</p>}
                        </td>
                      </motion.tr>
                    )}
                  </AnimatePresence>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-navy/50 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />
            
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className="bg-surface rounded-2xl w-full max-w-2xl shadow-xl z-10 relative overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-5 border-b border-border bg-surface">
                <div>
                  <h2 className="text-xl font-bold text-text">New Purchase Order</h2>
                  <p className="text-sm text-text-muted mt-1">Record items purchased from suppliers</p>
                </div>
                <button onClick={() => setShowModal(false)} className="p-2 text-text-muted hover:bg-bg rounded-xl transition-colors"><X size={20} /></button>
              </div>
              
              <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
                <div className="p-6 space-y-6 overflow-y-auto max-h-[60vh]">
                  <div className="grid grid-cols-2 gap-5">
                    <div>
                      <label className="label-text mb-2 block">Supplier</label>
                      <select value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})} className="input-field w-full">
                        <option value="">— None —</option>
                        {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label-text mb-2 block">Payment Method</label>
                      <select value={form.payment_method} onChange={e => setForm({...form, payment_method: e.target.value})} className="input-field w-full">
                        <option>Cash</option><option>Card</option><option>Bank Transfer</option><option>Credit</option>
                      </select>
                    </div>
                    <div>
                      <label className="label-text mb-2 block">Amount Paid (Rs)</label>
                      <input type="number" value={form.amount_paid} onChange={e => setForm({...form, amount_paid: e.target.value})} placeholder="0.00" className="input-field w-full" />
                    </div>
                    <div>
                      <label className="label-text mb-2 block">Status</label>
                      <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="input-field w-full">
                        <option>Received</option><option>Pending</option><option>Partial</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-text">Order Items</h3>
                      <button type="button" onClick={addItem} className="btn-outline flex items-center gap-1.5 py-1.5 px-3 text-sm">
                        <Plus size={14} /> Add Item
                      </button>
                    </div>
                    
                    <div className="space-y-3">
                      {form.items.map((it, i) => (
                        <div key={i} className="flex items-center gap-3 bg-bg p-3 rounded-xl border border-border">
                          <select required value={it.medicine_id} onChange={e => updateItem(i, 'medicine_id', e.target.value)} className="input-field flex-1 py-2 text-sm bg-surface">
                            <option value="">— Select Medicine —</option>
                            {medicines.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                          </select>
                          <input type="number" required min="1" value={it.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} placeholder="Qty" className="input-field w-20 py-2 text-sm text-center bg-surface" />
                          <input type="number" required step="0.01" value={it.unit_cost} onChange={e => updateItem(i, 'unit_cost', e.target.value)} placeholder="Cost" className="input-field w-28 py-2 text-sm bg-surface" />
                          <span className="text-sm font-semibold text-text w-24 text-right pr-2">Rs {((parseFloat(it.quantity)||0)*(parseFloat(it.unit_cost)||0)).toFixed(2)}</span>
                          <button type="button" onClick={() => removeItem(i)} className="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-colors"><X size={16} /></button>
                        </div>
                      ))}
                      {form.items.length === 0 && (
                        <div className="empty-state py-8">
                          <p className="text-sm text-text-muted">No items yet. Click "Add Item" to start adding products.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border">
                    <label className="label-text mb-2 block">Additional Notes</label>
                    <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows="2" placeholder="Any special instructions or comments..." className="input-field w-full resize-none" />
                  </div>
                </div>

                <div className="px-6 py-5 bg-bg/50 border-t border-border flex items-center justify-between">
                  <div>
                    <span className="text-sm text-text-muted mr-2">Total Amount:</span>
                    <span className="text-xl font-bold text-text">Rs {total.toFixed(2)}</span>
                  </div>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                    <button type="submit" className="btn-primary">Save Purchase Order</button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

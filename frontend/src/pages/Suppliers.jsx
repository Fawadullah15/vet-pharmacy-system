import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Pencil, Trash2, Search, Truck, Phone, Mail, MapPin, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:8000/api';

const EMPTY = { name: '', company: '', phone: '', email: '', address: '', gst_number: '' };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const fetch = async () => {
    setLoading(true);
    try { const r = await axios.get(`${API_URL}/suppliers`); setSuppliers(r.data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (s) => { setEditing(s); setForm({ ...s }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) await axios.put(`${API_URL}/suppliers/${editing.id}`, form);
      else await axios.post(`${API_URL}/suppliers`, form);
      setShowModal(false); fetch();
    } catch (err) { alert(err.response?.data?.detail || 'Error saving supplier'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this supplier?')) return;
    await axios.delete(`${API_URL}/suppliers/${id}`); fetch();
  };

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.company || '').toLowerCase().includes(search.toLowerCase())
  );

  const getInitials = (name) => {
    return name ? name.substring(0, 2).toUpperCase() : 'SU';
  };

  return (
    <div className="space-y-6">
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">Suppliers</h1>
          <p className="page-subtitle">Manage your pharmacy's vendors and suppliers</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> Add Supplier
        </button>
      </div>

      <div className="bg-surface rounded-2xl shadow-[0_1px_3px_0_rgba(0,0,0,0.04)] border border-border-light overflow-hidden">
        <div className="p-5 border-b border-border-light bg-surface flex justify-between items-center">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle" size={18} />
            <input 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              placeholder="Search suppliers by name or company..." 
              className="search-bar pl-10 w-full" 
            />
          </div>
          <div className="text-sm text-text-muted">
            {filtered.length} supplier{filtered.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table w-full text-left">
            <thead>
              <tr>
                {['Supplier', 'Contact Info', 'Address', 'Actions'].map(h => (
                  <th key={h} className="px-6 py-4 text-xs font-semibold text-text-subtle uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {loading ? (
                <tr><td colSpan="4" className="px-6 py-12 text-center text-text-muted">Loading suppliers...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-16">
                    <div className="empty-state flex flex-col items-center justify-center text-center">
                      <Truck size={48} className="text-text-subtle/30 mb-4" />
                      <p className="text-lg font-medium text-text">No suppliers found</p>
                      <p className="text-text-muted mt-1">Try adjusting your search or add a new supplier.</p>
                    </div>
                  </td>
                </tr>
              ) : filtered.map(s => (
                <tr key={s.id} className="hover:bg-bg/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                        {getInitials(s.name)}
                      </div>
                      <div>
                        <div className="font-semibold text-text">{s.name}</div>
                        {s.company && (
                          <div className="flex items-center gap-1.5 text-xs text-text-muted mt-0.5">
                            <Building2 size={12} />
                            {s.company}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-sm text-text-muted">
                        <Phone size={14} className="text-text-subtle" />
                        {s.phone || '—'}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-text-muted">
                        <Mail size={14} className="text-text-subtle" />
                        {s.email || '—'}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-start gap-2 text-sm text-text-muted max-w-[200px]">
                      <MapPin size={14} className="text-text-subtle shrink-0 mt-0.5" />
                      <span className="truncate" title={s.address}>{s.address || '—'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(s)} className="btn-ghost p-2 text-primary hover:bg-primary/5 rounded-lg transition-colors" title="Edit">
                        <Pencil size={18} />
                      </button>
                      <button onClick={() => handleDelete(s.id)} className="btn-ghost p-2 text-danger hover:bg-danger/10 rounded-lg transition-colors" title="Delete">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-navy/50 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-surface rounded-2xl w-full max-w-xl shadow-xl relative z-10 overflow-hidden"
            >
              <div className="px-6 py-5 border-b border-border-light bg-surface">
                <h2 className="text-xl font-bold text-text">{editing ? 'Edit Supplier' : 'New Supplier'}</h2>
                <p className="text-sm text-text-muted mt-1">Enter the supplier details below</p>
              </div>
              
              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div className="grid grid-cols-2 gap-5">
                  <div className="col-span-2">
                    <label className="label-text">Supplier Name *</label>
                    <input 
                      required 
                      value={form.name} 
                      onChange={e => setForm({...form, name: e.target.value})} 
                      className="input-field" 
                      placeholder="E.g. John Doe"
                    />
                  </div>
                  <div>
                    <label className="label-text">Company</label>
                    <input 
                      value={form.company} 
                      onChange={e => setForm({...form, company: e.target.value})} 
                      className="input-field" 
                      placeholder="E.g. PharmaCorp"
                    />
                  </div>
                  <div>
                    <label className="label-text">GST Number</label>
                    <input 
                      value={form.gst_number} 
                      onChange={e => setForm({...form, gst_number: e.target.value})} 
                      className="input-field" 
                      placeholder="E.g. 29ABCDE1234F1Z5"
                    />
                  </div>
                  <div>
                    <label className="label-text">Phone</label>
                    <input 
                      value={form.phone} 
                      onChange={e => setForm({...form, phone: e.target.value})} 
                      className="input-field" 
                      placeholder="E.g. +1 234 567 8900"
                    />
                  </div>
                  <div>
                    <label className="label-text">Email</label>
                    <input 
                      type="email" 
                      value={form.email} 
                      onChange={e => setForm({...form, email: e.target.value})} 
                      className="input-field" 
                      placeholder="E.g. contact@pharmacorp.com"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="label-text">Address</label>
                    <textarea 
                      value={form.address} 
                      onChange={e => setForm({...form, address: e.target.value})} 
                      className="input-field min-h-[80px] resize-none" 
                      placeholder="Enter full address..."
                    />
                  </div>
                </div>
                
                <div className="flex justify-end gap-3 pt-4 border-t border-border-light mt-6">
                  <button 
                    type="button" 
                    onClick={() => setShowModal(false)} 
                    className="btn-outline"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn-primary"
                  >
                    {editing ? 'Update Supplier' : 'Save Supplier'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { Users, Truck, Plus, Edit, Trash2, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:8000/api';

export default function Customers() {
  const [activeTab, setActiveTab] = useState('customers'); // 'customers' or 'suppliers'
  
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const location = useLocation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'customers') {
        const res = await axios.get(`${API_URL}/customers`);
        setCustomers(res.data);
      } else {
        const res = await axios.get(`${API_URL}/suppliers`);
        setSuppliers(res.data);
      }
    } catch (error) {
      console.error(`Error fetching ${activeTab}:`, error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    setSearchTerm('');
    if (location.state?.openModal) {
      openModal();
      window.history.replaceState({}, document.title);
    }
  }, [activeTab, location.state]);

  const handleDelete = async (id) => {
    if (window.confirm(`Delete this ${activeTab === 'customers' ? 'customer' : 'supplier'}?`)) {
      try {
        await axios.delete(`${API_URL}/${activeTab}/${id}`);
        fetchData();
      } catch (error) {
        console.error("Error deleting:", error);
      }
    }
  };

  const openModal = (item = null) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const currentData = activeTab === 'customers' ? customers : suppliers;
  const filteredData = currentData.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (item.phone && item.phone.includes(searchTerm))
  );

  const getInitials = (name) => {
    if (!name) return '?';
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">People Management</h1>
          <p className="page-subtitle">Manage your customers and suppliers</p>
        </div>
        <button onClick={() => openModal()} className="btn-primary flex items-center gap-2">
          <Plus size={20} /> Add {activeTab === 'customers' ? 'Customer' : 'Supplier'}
        </button>
      </div>

      <div className="card-p p-0 overflow-hidden">
        
        {/* Tabs */}
        <div className="flex border-b border-border">
          <button 
            className={`relative flex items-center gap-2 px-6 py-4 font-medium transition-colors ${activeTab === 'customers' ? 'text-primary' : 'text-text-muted hover:text-text hover:bg-surface'}`}
            onClick={() => setActiveTab('customers')}
          >
            <Users size={18} /> Customers
            {activeTab === 'customers' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
            )}
          </button>
          <button 
            className={`relative flex items-center gap-2 px-6 py-4 font-medium transition-colors ${activeTab === 'suppliers' ? 'text-primary' : 'text-text-muted hover:text-text hover:bg-surface'}`}
            onClick={() => setActiveTab('suppliers')}
          >
            <Truck size={18} /> Suppliers
            {activeTab === 'suppliers' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
            )}
          </button>
        </div>

        <div className="p-5 border-b border-border flex items-center justify-between bg-surface">
          <div className="search-bar w-96 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-text-subtle" />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <div className="text-sm text-text-muted font-medium">
            Total: {filteredData.length} records
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                {activeTab === 'suppliers' && <th>Company</th>}
                <th>Balance / GST</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="px-6 py-12 text-center text-text-muted">Loading...</td></tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12">
                    <div className="empty-state text-center">
                      <p className="text-text-muted">No records found.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredData.map((item) => (
                  <tr key={item.id} className="hover:bg-surface/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm border border-primary/20 shrink-0">
                          {getInitials(item.name)}
                        </div>
                        <div>
                          <div className="font-semibold text-text">{item.name}</div>
                          <div className="text-sm text-text-subtle">{item.address || 'No address'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-text">{item.phone || '-'}</div>
                      {activeTab === 'suppliers' && <div className="text-xs text-text-subtle">{item.email}</div>}
                    </td>
                    
                    {activeTab === 'suppliers' && (
                      <td className="px-6 py-4 text-sm text-text">{item.company || '-'}</td>
                    )}

                    <td className="px-6 py-4">
                      {activeTab === 'customers' ? (
                        <span className={`badge ${item.credit_balance > 0 ? 'badge-danger' : 'badge-success'}`}>
                          Rs {item.credit_balance.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-sm text-text-muted">{item.gst_number || '-'}</span>
                      )}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openModal(item)} className="btn-ghost p-2 text-primary hover:bg-primary/10">
                          <Edit size={16} />
                        </button>
                        <button onClick={() => handleDelete(item.id)} className="btn-ghost p-2 text-danger hover:bg-danger/10">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <PersonModal 
            isOpen={isModalOpen} 
            onClose={() => setIsModalOpen(false)} 
            type={activeTab} 
            item={editingItem} 
            onSaved={fetchData} 
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function PersonModal({ isOpen, onClose, type, item, onSaved }) {
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (item) {
      setFormData(item);
    } else {
      setFormData({
        name: '', phone: '', address: '',
        ...(type === 'customers' ? { animal_name: '', animal_type: '', credit_balance: 0 } : { company: '', email: '', gst_number: '' })
      });
    }
  }, [item, type]);

  const handleChange = (e) => {
    const { name, value, type: inputType } = e.target;
    setFormData({
      ...formData,
      [name]: inputType === 'number' ? parseFloat(value) || 0 : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (item) {
        await axios.put(`${API_URL}/${type}/${item.id}`, formData);
      } else {
        await axios.post(`${API_URL}/${type}`, formData);
      }
      onSaved();
      onClose();
    } catch (error) {
      console.error("Save error:", error);
      alert("Failed to save record.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-navy/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden relative z-10"
      >
        <div className="px-6 py-5 border-b border-border flex justify-between items-center bg-surface">
          <h2 className="text-xl font-bold text-text flex items-center gap-2">
            {type === 'customers' ? <Users size={20} className="text-primary" /> : <Truck size={20} className="text-primary" />}
            {item ? `Edit ${type === 'customers' ? 'Customer' : 'Supplier'}` : `Add New ${type === 'customers' ? 'Customer' : 'Supplier'}`}
          </h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-border/50 text-text-muted transition-colors"><X size={20}/></button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="label-text">Name *</label>
            <input type="text" name="name" required value={formData.name || ''} onChange={handleChange} className="input-field" />
          </div>
          
          <div className="grid grid-cols-2 gap-5">
            <div>
              <label className="label-text">Phone</label>
              <input type="text" name="phone" value={formData.phone || ''} onChange={handleChange} className="input-field" />
            </div>
            
            {type === 'suppliers' && (
              <div>
                <label className="label-text">Email</label>
                <input type="email" name="email" value={formData.email || ''} onChange={handleChange} className="input-field" />
              </div>
            )}
          </div>
          
          <div>
            <label className="label-text">Address</label>
            <input type="text" name="address" value={formData.address || ''} onChange={handleChange} className="input-field" />
          </div>

          {type === 'customers' && (
            <div className="grid grid-cols-1 gap-5">
              <div>
                <label className="label-text">Credit Balance (Rs)</label>
                <input type="number" step="0.01" name="credit_balance" value={formData.credit_balance || 0} onChange={handleChange} className="input-field" />
              </div>
            </div>
          )}

          {type === 'suppliers' && (
            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="label-text">Company</label>
                <input type="text" name="company" value={formData.company || ''} onChange={handleChange} className="input-field" />
              </div>
              <div>
                <label className="label-text">GST Number</label>
                <input type="text" name="gst_number" value={formData.gst_number || ''} onChange={handleChange} className="input-field" />
              </div>
            </div>
          )}
          
          <div className="mt-8 flex justify-end gap-3 pt-5 border-t border-border">
            <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
            <button type="submit" className="btn-primary">Save {type === 'customers' ? 'Customer' : 'Supplier'}</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

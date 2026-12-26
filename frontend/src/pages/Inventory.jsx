import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { Plus, Search, Edit, Trash2, AlertTriangle, X, Package, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:8000/api/medicines';

export default function Inventory() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentMedicine, setCurrentMedicine] = useState(null);

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const response = await axios.get(API_URL);
      setMedicines(response.data);
    } catch (error) {
      console.error('Error fetching medicines:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
    if (location.state?.openModal) {
      openAddModal();
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this medicine?')) {
      try {
        await axios.delete(`${API_URL}/${id}`);
        fetchMedicines();
      } catch (error) {
        console.error('Error deleting medicine:', error);
        alert('Failed to delete medicine.');
      }
    }
  };

  const openAddModal = () => { setCurrentMedicine(null); setIsModalOpen(true); };
  const openEditModal = (med) => { setCurrentMedicine(med); setIsModalOpen(true); };

  const filteredMedicines = medicines.filter(med =>
    med.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (med.medicine_type && med.medicine_type.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const lowStockCount = medicines.filter(m => m.stock_quantity <= m.min_stock).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Medicines</h1>
          <p className="page-subtitle">{medicines.length} total medicines · {lowStockCount > 0 && <span className="text-warning font-semibold">{lowStockCount} low stock</span>}</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={fetchMedicines} className="btn-outline flex items-center gap-2">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button onClick={openAddModal} className="btn-primary">
            <Plus size={16} />
            Add Medicine
          </button>
        </div>
      </div>

      {/* Low Stock Alert */}
      {lowStockCount > 0 && (
        <div className="alert-warning flex items-center gap-2">
          <AlertTriangle size={15} />
          <span>{lowStockCount} medicine(s) are below minimum stock level and need reordering.</span>
        </div>
      )}

      {/* Table Card */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-border-light flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-subtle" />
            <input
              type="text"
              placeholder="Search by name or type…"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="input-field pl-9"
            />
          </div>
          <span className="text-xs text-text-subtle font-medium">
            {filteredMedicines.length} of {medicines.length} medicines
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Category</th>
                <th>Stock</th>
                <th>Pricing</th>
                <th>Margin</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="py-16 text-center"><RefreshCw size={20} className="animate-spin mx-auto text-text-subtle" /></td></tr>
              ) : filteredMedicines.length === 0 ? (
                <tr>
                  <td colSpan="6">
                    <div className="empty-state">
                      <Package size={36} className="text-border mb-3" />
                      <p className="font-semibold text-text-muted">No medicines found</p>
                      <p className="text-xs mt-1">Try a different search term or add a new medicine.</p>
                    </div>
                  </td>
                </tr>
              ) : filteredMedicines.map((med, i) => {
                const isLow = med.stock_quantity <= med.min_stock;
                const margin = med.purchase_price > 0
                  ? (((med.selling_price - med.purchase_price) / med.purchase_price) * 100).toFixed(0)
                  : 0;
                return (
                  <motion.tr
                    key={med.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="group"
                  >
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center flex-shrink-0">
                          <Package size={14} className="text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold text-text leading-tight">{med.name}</p>
                          <p className="text-xs text-text-subtle">{med.brand_name || 'Generic'}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge-neutral">{med.medicine_type || '—'}</span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold text-sm ${isLow ? 'text-danger' : 'text-text'}`}>
                          {med.stock_quantity}
                        </span>
                        {isLow ? (
                          <span className="badge-danger">
                            <AlertTriangle size={10} />
                            Low
                          </span>
                        ) : (
                          <span className="badge-success">OK</span>
                        )}
                      </div>
                      <p className="text-[10px] text-text-subtle mt-0.5">Min: {med.min_stock}</p>
                    </td>
                    <td>
                      <p className="font-semibold text-text text-sm">Rs {med.selling_price.toFixed(2)}</p>
                      <p className="text-xs text-text-subtle">Cost: Rs {med.purchase_price.toFixed(2)}</p>
                    </td>
                    <td>
                      <span className={`badge ${margin >= 20 ? 'badge-success' : margin >= 0 ? 'badge-warning' : 'badge-danger'}`}>
                        {margin}%
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditModal(med)}
                          className="p-2 rounded-lg text-text-subtle hover:text-primary hover:bg-primary-light transition-colors"
                          title="Edit"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(med.id)}
                          className="p-2 rounded-lg text-text-subtle hover:text-danger hover:bg-danger-light transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <MedicineModal
            medicine={currentMedicine}
            onClose={() => setIsModalOpen(false)}
            onSaved={fetchMedicines}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function MedicineModal({ medicine, onClose, onSaved }) {
  const [formData, setFormData] = useState({
    name: '', brand_name: '', medicine_type: '',
    purchase_price: 0, selling_price: 0,
    stock_quantity: 0, min_stock: 10,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (medicine) {
      setFormData({
        name: medicine.name,
        brand_name: medicine.brand_name || '',
        medicine_type: medicine.medicine_type || '',
        purchase_price: medicine.purchase_price,
        selling_price: medicine.selling_price,
        stock_quantity: medicine.stock_quantity,
        min_stock: medicine.min_stock,
      });
    }
  }, [medicine]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'number' ? (value ? parseFloat(value) : 0) : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (medicine) {
        await axios.put(`${API_URL}/${medicine.id}`, formData);
      } else {
        await axios.post(API_URL, formData);
      }
      onSaved();
      onClose();
    } catch (error) {
      console.error('Error saving medicine:', error);
      alert('Failed to save medicine.');
    } finally {
      setSaving(false);
    }
  };

  const margin = formData.purchase_price > 0
    ? (((formData.selling_price - formData.purchase_price) / formData.purchase_price) * 100).toFixed(1)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.2 }}
        className="bg-surface rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-border-light"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-border-light flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-light flex items-center justify-center">
              {medicine ? <Edit size={16} className="text-primary" /> : <Plus size={16} className="text-primary" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-text">{medicine ? 'Edit Medicine' : 'Add New Medicine'}</h2>
              <p className="text-xs text-text-subtle">{medicine ? 'Update medicine details' : 'Add medicine to inventory'}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-text-subtle hover:text-text hover:bg-bg transition-colors">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label-text">Medicine Name *</label>
              <input type="text" name="name" required value={formData.name} onChange={handleChange} className="input-field" placeholder="e.g. Paracetamol 500mg" autoFocus />
            </div>
            <div>
              <label className="label-text">Brand Name</label>
              <input type="text" name="brand_name" value={formData.brand_name} onChange={handleChange} className="input-field" placeholder="e.g. Panadol" />
            </div>
            <div>
              <label className="label-text">Type</label>
              <input type="text" name="medicine_type" value={formData.medicine_type} onChange={handleChange} className="input-field" placeholder="Tablet, Syrup, Injection…" />
            </div>
            <div>
              <label className="label-text">Purchase Price (Rs) *</label>
              <input type="number" step="0.01" name="purchase_price" required value={formData.purchase_price} onChange={handleChange} className="input-field" />
            </div>
            <div>
              <label className="label-text">Selling Price (Rs) *</label>
              <div className="relative">
                <input type="number" step="0.01" name="selling_price" required value={formData.selling_price} onChange={handleChange} className="input-field pr-20" />
                {formData.purchase_price > 0 && (
                  <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold ${Number(margin) >= 0 ? 'text-success' : 'text-danger'}`}>
                    {margin}% margin
                  </span>
                )}
              </div>
            </div>
            <div>
              <label className="label-text">Stock Quantity *</label>
              <input type="number" name="stock_quantity" required value={formData.stock_quantity} onChange={handleChange} className="input-field" />
            </div>
            <div>
              <label className="label-text">Low Stock Alert Level</label>
              <input type="number" name="min_stock" value={formData.min_stock} onChange={handleChange} className="input-field" />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6 pt-5 border-t border-border-light">
            <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <><RefreshCw size={14} className="animate-spin" />Saving…</> : <>{medicine ? 'Update Medicine' : 'Add Medicine'}</>}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

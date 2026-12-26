import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Save, Store, Receipt, Database, Upload, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { motion } from 'framer-motion';

const API_URL = 'http://localhost:8000/api';

export default function Settings() {
  const [activeTab, setActiveTab] = useState('general');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [backupMsg, setBackupMsg] = useState({ type: '', text: '' });
  const [restoreMsg, setRestoreMsg] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  const [settings, setSettings] = useState({
    pharmacy_name: 'Pharmacy Care',
    license_number: '',
    address: '',
    phone: '',
    email: '',
    tax_rate: '5',
    currency: 'Rs',
    invoice_footer: 'Thank you for choosing Pharmacy Care. Wishing you a speedy recovery!',
  });

  useEffect(() => {
    axios.get(`${API_URL}/settings`)
      .then(res => {
        if (res.data && res.data.length > 0) {
          const db = {};
          res.data.forEach(item => { db[item.key] = item.value; });
          setSettings(prev => ({ ...prev, ...db }));
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/settings`, settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      alert('Failed to save settings');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleBackup = async () => {
    setBackupMsg({ type: 'info', text: 'Preparing backup download...' });
    try {
      const response = await axios.post(`${API_URL}/backup`, {}, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.href = url;
      a.download = `vet_pharmacy_backup_${timestamp}.bak`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setBackupMsg({ type: 'success', text: '✓ Backup downloaded successfully to your Downloads folder.' });
    } catch (e) {
      setBackupMsg({ type: 'error', text: `Error: ${e.response?.data?.detail || e.message}` });
    }
  };

  const handleRestore = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!window.confirm('⚠️ WARNING: This will replace all current data with the backup. Continue?')) {
      e.target.value = null;
      return;
    }
    setRestoreMsg({ type: 'info', text: 'Restoring database...' });
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await axios.post(`${API_URL}/restore`, formData);
      if (res.data.ok) {
        setRestoreMsg({ type: 'success', text: '✓ ' + res.data.message });
      }
    } catch (e) {
      setRestoreMsg({ type: 'error', text: `Error: ${e.response?.data?.detail || e.message}` });
    }
    e.target.value = null;
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center text-text-muted text-lg font-medium">
        Loading settings...
      </div>
    );
  }

  const tabs = [
    { key: 'general', label: 'General', icon: Store },
    { key: 'invoice', label: 'Invoice & Taxes', icon: Receipt },
    { key: 'backup', label: 'Database', icon: Database },
    { key: 'about', label: 'About', icon: Info },
  ];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="page-title">System Settings</h1>
        <p className="page-subtitle">Manage your pharmacy system preferences, taxes, and database backups.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-13rem)]">
        {/* Sidebar */}
        <div className="w-full lg:w-64 card-p flex flex-col gap-2 h-fit bg-white rounded-2xl shadow-[0_1px_3px_0_rgba(0,0,0,0.04)] border border-border-light p-4">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all font-medium text-sm ${
                activeTab === key
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-text-muted hover:bg-surface hover:text-text'
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>

        {/* Content Panel */}
        <div className="flex-1 bg-white rounded-2xl shadow-[0_1px_3px_0_rgba(0,0,0,0.04)] border border-border-light overflow-auto flex flex-col">
          <form onSubmit={handleSave} className="flex-1 flex flex-col">
            <div className="p-6 md:p-8 flex-1">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'general' && (
                  <div className="space-y-6">
                    <div className="border-b border-border-light pb-4">
                      <h2 className="section-title">Store Information</h2>
                      <p className="text-text-muted text-sm mt-1">Update your primary business details here.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="label-text">Pharmacy Name</label>
                        <input type="text" name="pharmacy_name" value={settings.pharmacy_name} onChange={handleChange} className="input-field" />
                      </div>
                      <div>
                        <label className="label-text">License Number</label>
                        <input type="text" name="license_number" value={settings.license_number} onChange={handleChange} className="input-field" />
                      </div>
                      <div className="md:col-span-2">
                        <label className="label-text">Address</label>
                        <input type="text" name="address" value={settings.address} onChange={handleChange} className="input-field" />
                      </div>
                      <div>
                        <label className="label-text">Phone Number</label>
                        <input type="text" name="phone" value={settings.phone} onChange={handleChange} className="input-field" />
                      </div>
                      <div>
                        <label className="label-text">Email Address</label>
                        <input type="email" name="email" value={settings.email} onChange={handleChange} className="input-field" />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'invoice' && (
                  <div className="space-y-6">
                    <div className="border-b border-border-light pb-4">
                      <h2 className="section-title">Invoice & Tax Settings</h2>
                      <p className="text-text-muted text-sm mt-1">Configure your default tax rates and invoice details.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="label-text">Tax Rate (%)</label>
                        <input type="number" name="tax_rate" value={settings.tax_rate} onChange={handleChange} className="input-field" />
                      </div>
                      <div>
                        <label className="label-text">Currency Symbol</label>
                        <input type="text" name="currency" value={settings.currency} onChange={handleChange} className="input-field" />
                      </div>
                      <div className="md:col-span-2">
                        <label className="label-text">Invoice Footer Message</label>
                        <textarea name="invoice_footer" value={settings.invoice_footer} onChange={handleChange} rows="3" className="input-field resize-none" />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'backup' && (
                  <div className="space-y-6">
                    <div className="border-b border-border-light pb-4">
                      <h2 className="section-title">Database Management</h2>
                      <p className="text-text-muted text-sm mt-1">Protect your pharmacy data by downloading a backup. You can restore it anytime.</p>
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                      {/* Backup */}
                      <div className="card-p border border-border-light bg-surface rounded-2xl p-6 flex flex-col items-start">
                        <div className="mb-4">
                          <h3 className="font-semibold text-text mb-1 text-lg">Download Backup</h3>
                          <p className="text-sm text-text-muted">Creates a copy of your entire database and downloads it as a `.bak` file. Run this regularly to prevent data loss.</p>
                        </div>
                        <button type="button" onClick={handleBackup} className="btn-primary flex items-center gap-2">
                          <Database size={18} /> Backup Database Now
                        </button>
                        {backupMsg.text && (
                          <div className={`mt-4 w-full p-3 rounded-xl flex items-center gap-2 text-sm font-medium ${backupMsg.type === 'success' ? 'alert-success' : backupMsg.type === 'error' ? 'alert-danger' : 'alert-warning'}`}>
                            {backupMsg.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                            {backupMsg.text}
                          </div>
                        )}
                      </div>

                      {/* Restore */}
                      <div className="card-p border border-border-light bg-surface rounded-2xl p-6 flex flex-col items-start">
                        <div className="mb-4">
                          <h3 className="font-semibold text-text mb-1 text-lg">Restore from Backup</h3>
                          <p className="text-sm text-text-muted">Upload a `.bak` file to replace your current database. <strong className="text-danger">Warning: This cannot be undone.</strong></p>
                        </div>
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-danger flex items-center gap-2">
                          <Upload size={18} /> Choose Backup File to Restore
                        </button>
                        <input type="file" ref={fileInputRef} className="hidden" accept=".bak,.db,.sqlite" onChange={handleRestore} />
                        {restoreMsg.text && (
                          <div className={`mt-4 w-full p-3 rounded-xl flex items-center gap-2 text-sm font-medium ${restoreMsg.type === 'success' ? 'alert-success' : restoreMsg.type === 'error' ? 'alert-danger' : 'alert-warning'}`}>
                            {restoreMsg.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                            {restoreMsg.text}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'about' && (
                  <div className="space-y-6">
                    <div className="border-b border-border-light pb-4">
                      <h2 className="section-title">About Application</h2>
                      <p className="text-text-muted text-sm mt-1">System version and licensing information.</p>
                    </div>
                    
                    <div className="card-p border border-border-light bg-surface rounded-2xl">
                      <div className="flex justify-between items-center py-4 border-b border-border-light">
                        <span className="text-text-muted font-medium">Software Version</span>
                        <span className="text-text font-semibold">1.0.0</span>
                      </div>
                      <div className="flex justify-between items-center py-4 border-b border-border-light">
                        <span className="text-text-muted font-medium">License Status</span>
                        <span className="badge badge-success px-3 py-1">Active Enterprise</span>
                      </div>
                      <div className="flex justify-between items-center py-4">
                        <span className="text-text-muted font-medium">Technical Support</span>
                        <span className="text-primary font-semibold hover:underline cursor-pointer">support@pharmacycare.com</span>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </div>

            {/* Save Footer — only for general and invoice tabs */}
            {['general', 'invoice'].includes(activeTab) && (
              <div className="px-6 py-4 border-t border-border-light flex items-center justify-end gap-4 bg-surface rounded-b-2xl">
                {saved && (
                  <span className="text-success text-sm font-medium flex items-center gap-1">
                    <CheckCircle size={16} /> Saved Successfully!
                  </span>
                )}
                <button type="submit" className="btn-primary flex items-center gap-2">
                  <Save size={18} /> Save Settings
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

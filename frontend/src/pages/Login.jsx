import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Activity, Lock, User, Eye, EyeOff, Wifi, WifiOff, Shield } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Login({ setAuth }) {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/api/auth/login', { username, password });
      if (res.data.ok) {
        localStorage.setItem('auth', 'true');
        localStorage.setItem('user', JSON.stringify(res.data.user));
        if (setAuth) setAuth(true);
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--color-navy)' }}>
      {/* Left Panel — Branding */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 flex-col justify-between p-12"
           style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1E3A5F 100%)' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Activity size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-white text-sm font-bold tracking-tight">Pharmacy Manager</h1>
            <p className="text-slate-500 text-[10px] uppercase tracking-widest mt-0.5">Management System</p>
          </div>
        </div>

        <div>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          >
            <p className="text-5xl font-bold text-white leading-tight mb-6">
              Complete Pharmacy<br />
              <span style={{ color: 'var(--color-primary)' }}>Management</span><br />
              in One Place
            </p>
            <p className="text-slate-400 text-base leading-relaxed max-w-md">
              Manage medicines, sales, customers, dues, purchasing, suppliers, and full analytics — all offline, all in one click.
            </p>
          </motion.div>

          <div className="mt-12 grid grid-cols-3 gap-6">
            {[
              { label: 'Medicines', value: '∞', sub: 'Unlimited stock' },
              { label: 'Speed', value: '<1s', sub: 'Dashboard load' },
              { label: 'Mode', value: '100%', sub: 'Fully offline' },
            ].map(s => (
              <div key={s.label} className="p-4 rounded-2xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <p className="text-2xl font-bold text-white">{s.value}</p>
                <p className="text-xs font-semibold text-slate-400 mt-1 uppercase tracking-wider">{s.label}</p>
                <p className="text-xs text-slate-600 mt-0.5">{s.sub}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-600">
          <div className="flex items-center gap-1.5"><Shield size={12} /><span>Enterprise Grade Security</span></div>
          <div className="flex items-center gap-1.5"><WifiOff size={12} /><span>Fully Offline</span></div>
          <span>v1.0.0</span>
        </div>
      </div>

      {/* Right Panel — Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-12"
           style={{ background: 'var(--color-bg)' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Activity size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-text">Pharmacy Manager</h1>
              <p className="text-xs text-text-subtle">Management System</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-text tracking-tight">Welcome back</h2>
            <p className="text-sm text-text-subtle mt-1.5">Sign in to your account to continue</p>
          </div>

          {/* Offline Badge */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl mb-6 text-xs font-semibold"
               style={{ background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.2)', color: 'var(--color-success)' }}>
            <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span>System Online</span>
            <span className="ml-auto flex items-center gap-1 text-text-subtle font-normal">
              <WifiOff size={11} />
              Offline Mode
            </span>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="alert-danger mb-5 flex items-start gap-2"
            >
              <span className="text-danger mt-0.5">⚠</span>
              <span>{error}</span>
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="label-text">Username</label>
              <div className="relative">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-subtle" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="input-field pl-10"
                  placeholder="Enter username"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="label-text">Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-subtle" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="input-field pl-10 pr-10"
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text transition-colors"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-border text-primary" />
                <span className="text-xs text-text-muted font-medium">Remember me</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-3 text-sm mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  <Lock size={15} />
                  Sign In
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-border text-center">
            <p className="text-xs text-text-subtle">Default credentials: <strong className="text-text">admin</strong> / <strong className="text-text">admin123</strong></p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

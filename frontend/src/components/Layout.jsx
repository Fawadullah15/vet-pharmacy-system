import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingCart, Package, Users, Settings,
  Receipt, Truck, CreditCard, ShoppingBag, BarChart2,
  BadgeDollarSign, Activity, Search, Bell, ChevronRight,
  Database, Wifi, WifiOff, HardDrive, Shield, Clock,
  X, AlertTriangle, TrendingUp, User
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:8000/api';

const navSections = [
  {
    title: 'Overview',
    items: [
      { path: '/', icon: LayoutDashboard, label: 'Dashboard', shortcut: 'D' },
      { path: '/analytics', icon: BarChart2, label: 'Analytics', shortcut: 'A' },
    ]
  },
  {
    title: 'Sales',
    items: [
      { path: '/sales', icon: ShoppingCart, label: 'Point of Sale', shortcut: 'S' },
      { path: '/invoices', icon: Receipt, label: 'Invoices', shortcut: 'I' },
    ]
  },
  {
    title: 'Inventory',
    items: [
      { path: '/inventory', icon: Package, label: 'Medicines', shortcut: 'M' },
      { path: '/purchasing', icon: ShoppingBag, label: 'Purchasing', shortcut: 'P' },
      { path: '/suppliers', icon: Truck, label: 'Suppliers' },
    ]
  },
  {
    title: 'Accounts',
    items: [
      { path: '/customers', icon: Users, label: 'Customers', shortcut: 'C' },
      { path: '/dues', icon: CreditCard, label: 'Dues', shortcut: 'U' },
      { path: '/payments', icon: BadgeDollarSign, label: 'Payments' },
    ]
  },
  {
    title: 'System',
    items: [
      { path: '/settings', icon: Settings, label: 'Settings' },
    ]
  }
];

function NavItem({ item, isActive }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group relative ${
        isActive
          ? 'bg-primary text-white shadow-lg shadow-primary/30'
          : 'text-slate-400 hover:text-white hover:bg-white/8'
      }`}
    >
      <Icon size={17} className="flex-shrink-0" />
      <span className="flex-1 truncate">{item.label}</span>
      {item.shortcut && !isActive && (
        <kbd className="hidden group-hover:flex items-center text-[10px] bg-white/10 px-1.5 py-0.5 rounded font-mono text-white/60">
          {item.shortcut}
        </kbd>
      )}
      {isActive && <ChevronRight size={14} className="text-white/60" />}
    </Link>
  );
}

function GlobalSearch({ onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const [meds, custs] = await Promise.all([
          fetch(`${API_URL}/medicines?search=${encodeURIComponent(query)}`).then(r => r.json()),
          fetch(`${API_URL}/customers?search=${encodeURIComponent(query)}`).then(r => r.json()),
        ]);
        const r = [
          ...((Array.isArray(meds) ? meds : []).slice(0, 3).map(m => ({ type: 'Medicine', label: m.name, sub: m.generic_name, icon: Package, path: '/inventory' }))),
          ...((Array.isArray(custs) ? custs : []).slice(0, 3).map(c => ({ type: 'Customer', label: c.name, sub: c.phone, icon: Users, path: '/customers' }))),
        ];
        setResults(r);
      } catch { setResults([]); } finally { setLoading(false); }
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: -20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.97 }}
        transition={{ duration: 0.15 }}
        className="w-full max-w-xl bg-surface rounded-2xl shadow-2xl border border-border overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
          <Search size={18} className="text-text-subtle flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search medicines, customers, invoices…"
            className="flex-1 text-sm text-text placeholder:text-text-subtle bg-transparent outline-none"
          />
          {loading && <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />}
          <button onClick={onClose} className="text-text-subtle hover:text-text p-1 rounded-lg hover:bg-bg">
            <X size={16} />
          </button>
        </div>

        {results.length > 0 && (
          <ul className="py-2 max-h-72 overflow-y-auto">
            {results.map((r, i) => {
              const Icon = r.icon;
              return (
                <li key={i}>
                  <button
                    onClick={() => { navigate(r.path); onClose(); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-bg text-left transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center flex-shrink-0">
                      <Icon size={15} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text truncate">{r.label}</p>
                      {r.sub && <p className="text-xs text-text-subtle truncate">{r.sub}</p>}
                    </div>
                    <span className="badge-neutral text-xs">{r.type}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {query && results.length === 0 && !loading && (
          <div className="py-10 text-center text-sm text-text-subtle">
            No results for <strong className="text-text">"{query}"</strong>
          </div>
        )}

        {!query && (
          <div className="px-4 py-6 text-center text-sm text-text-subtle">
            <Search size={28} className="mx-auto mb-2 text-border" />
            Start typing to search across all records
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

function SidebarStatus() {
  const [dbStatus] = useState('Connected');
  const now = new Date().toLocaleTimeString('en-PK', { timeZone: 'Asia/Karachi', timeStyle: 'short' });

  return (
    <div className="p-3 border-t border-white/8 space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <div className="flex items-center gap-1.5">
          <Database size={11} />
          <span>{dbStatus}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <WifiOff size={11} />
          <span>Offline</span>
        </div>
      </div>
      <div className="flex items-center justify-between text-xs text-slate-600 px-1">
        <div className="flex items-center gap-1.5">
          <Shield size={11} />
          <span>Licensed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock size={11} />
          <span>{now} PKT</span>
        </div>
      </div>
      <div className="text-center text-[10px] text-slate-700 pt-1">
        Pharmacy Manager v1.0
      </div>
    </div>
  );
}

export default function Layout({ trialInfo }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifications] = useState([
    { id: 1, text: 'Low stock alert: 3 medicines below threshold', type: 'warning', time: '2 min ago' },
  ]);
  const [notifOpen, setNotifOpen] = useState(false);

  const user = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  })();

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(v => !v);
      }
      if (e.key === 'Escape') { setSearchOpen(false); setNotifOpen(false); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const pageTitle = (() => {
    const all = navSections.flatMap(s => s.items);
    return all.find(i => i.path === location.pathname || (i.path !== '/' && location.pathname.startsWith(i.path)))?.label || 'Dashboard';
  })();

  const PKT = { timeZone: 'Asia/Karachi' };
  const dateStr = new Date().toLocaleDateString('en-PK', { ...PKT, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--color-bg)' }}>
      {/* ── Sidebar ─────────────────── */}
      <motion.aside
        initial={{ x: -260 }}
        animate={{ x: 0 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
        className="w-60 flex-shrink-0 flex flex-col overflow-hidden z-10"
        style={{ background: 'var(--color-navy)', boxShadow: '4px 0 24px rgba(0,0,0,0.15)' }}
      >
        {/* Logo */}
        <div className="px-4 py-5 border-b border-white/8 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                 style={{ background: 'var(--color-primary)' }}>
              <Activity size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white leading-none tracking-tight">Pharmacy Manager</h1>
              <p className="text-[10px] text-slate-500 mt-0.5 uppercase tracking-widest">Management System</p>
            </div>
          </div>
        </div>

        {/* Search Trigger */}
        <div className="px-3 pt-3 pb-2 flex-shrink-0">
          <button
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/6 text-slate-400 hover:bg-white/10 hover:text-white transition-all text-sm group"
          >
            <Search size={14} />
            <span className="flex-1 text-left text-xs">Search everything…</span>
            <kbd className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded font-mono hidden group-hover:block">⌘K</kbd>
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {navSections.map(sec => (
            <div key={sec.title}>
              <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-3 mb-1.5">
                {sec.title}
              </p>
              <div className="space-y-0.5">
                {sec.items.map(item => (
                  <NavItem
                    key={item.path}
                    item={item}
                    isActive={location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path))}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Trial Countdown Banner */}
        {trialInfo && !trialInfo.expired && (
          <div style={{
            margin: '0 12px 8px',
            padding: '10px 12px',
            borderRadius: '10px',
            background: trialInfo.days_left <= 2
              ? 'rgba(220,38,38,0.15)'
              : 'rgba(245,158,11,0.12)',
            border: `1px solid ${trialInfo.days_left <= 2 ? 'rgba(220,38,38,0.3)' : 'rgba(245,158,11,0.25)'}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '3px' }}>
              <Clock size={12} style={{ color: trialInfo.days_left <= 2 ? '#FCA5A5' : '#FCD34D', flexShrink: 0 }} />
              <span style={{
                fontSize: '11px', fontWeight: 700,
                color: trialInfo.days_left <= 2 ? '#FCA5A5' : '#FCD34D',
                textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>
                Trial Mode
              </span>
            </div>
            <p style={{ fontSize: '11px', color: '#94A3B8', margin: 0, lineHeight: '1.5' }}>
              {trialInfo.days_left === 1
                ? '⚠️ Last day of trial!'
                : `${trialInfo.days_left} day${trialInfo.days_left !== 1 ? 's' : ''} remaining`}
            </p>
          </div>
        )}

        {/* Sidebar Status */}
        <SidebarStatus />
      </motion.aside>

      {/* ── Main Content ────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Header */}
        <header className="h-14 flex-shrink-0 bg-surface border-b border-border flex items-center justify-between px-6 gap-4"
                style={{ boxShadow: '0 1px 0 rgba(0,0,0,0.04)' }}>

          {/* Page Title */}
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-base font-semibold text-text truncate">{pageTitle}</h2>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Global Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-bg text-xs text-text-subtle hover:text-text hover:border-slate-300 transition-all"
            >
              <Search size={13} />
              <span>Search</span>
              <kbd className="ml-1 text-[10px] bg-border px-1.5 py-0.5 rounded font-mono">Ctrl K</kbd>
            </button>

            {/* Date */}
            <span className="hidden xl:block text-xs text-text-subtle border-l border-border pl-3">{dateStr}</span>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(v => !v)}
                className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-bg transition-colors text-text-muted hover:text-text"
              >
                <Bell size={17} />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-danger border border-surface" />
                )}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    className="absolute right-0 top-11 w-80 bg-surface rounded-2xl border border-border shadow-xl z-50"
                  >
                    <div className="p-4 border-b border-border flex items-center justify-between">
                      <span className="text-sm font-semibold text-text">Notifications</span>
                      <button onClick={() => setNotifOpen(false)} className="text-text-subtle hover:text-text"><X size={14} /></button>
                    </div>
                    {notifications.map(n => (
                      <div key={n.id} className="p-4 flex gap-3 border-b border-border-light last:border-0 hover:bg-bg transition-colors">
                        <div className="w-8 h-8 rounded-xl bg-warning-light flex items-center justify-center flex-shrink-0">
                          <AlertTriangle size={15} className="text-warning" />
                        </div>
                        <div>
                          <p className="text-xs text-text leading-relaxed">{n.text}</p>
                          <p className="text-[10px] text-text-subtle mt-1">{n.time}</p>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Settings */}
            <button
              onClick={() => navigate('/settings')}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-bg transition-colors text-text-muted hover:text-text"
            >
              <Settings size={17} />
            </button>

            {/* User Avatar */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-border">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white"
                   style={{ background: 'var(--color-primary)' }}>
                {(user?.username || 'A')[0].toUpperCase()}
              </div>
              <div className="hidden lg:block">
                <p className="text-xs font-semibold text-text leading-none">{user?.username || 'Admin'}</p>
                <p className="text-[10px] text-text-subtle leading-none mt-0.5">{user?.role || 'Administrator'}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
              className="h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global Search Modal */}
      <AnimatePresence>
        {searchOpen && <GlobalSearch onClose={() => setSearchOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

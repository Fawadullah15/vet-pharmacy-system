import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp, PackageSearch, AlertTriangle, BadgeDollarSign,
  Users, RefreshCw, CreditCard, ShoppingCart, Package,
  TrendingDown, Activity, ArrowUpRight, ArrowDownRight,
  ShoppingBag, ChevronRight, Zap, Plus
} from 'lucide-react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, ArcElement, Filler
} from 'chart.js';
import { motion } from 'framer-motion';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement, Filler);

const API_URL = 'http://localhost:8000/api';
const PKT = { timeZone: 'Asia/Karachi' };

const formatTime = () => new Date().toLocaleString('en-PK', { ...PKT, dateStyle: 'medium', timeStyle: 'medium' });

const statCards = [
  {
    key: 'today_sales',
    label: "Today's Revenue",
    icon: BadgeDollarSign,
    format: v => `Rs ${Number(v || 0).toLocaleString()}`,
    color: 'bg-primary',
    lightColor: 'bg-primary-light',
    textColor: 'text-primary',
    path: '/invoices',
    trend: '+12%',
    trendUp: true,
  },
  {
    key: 'today_profit',
    label: "Today's Profit",
    icon: TrendingUp,
    format: v => `Rs ${Number(v || 0).toLocaleString()}`,
    color: 'bg-success',
    lightColor: 'bg-success-light',
    textColor: 'text-success',
    path: '/analytics',
    trend: '+8%',
    trendUp: true,
  },
  {
    key: 'medicines_in_stock',
    label: 'Medicines',
    icon: Package,
    format: v => Number(v || 0).toLocaleString(),
    color: 'bg-violet-600',
    lightColor: 'bg-violet-50',
    textColor: 'text-violet-600',
    path: '/inventory',
    trend: 'In Stock',
    trendUp: null,
  },
  {
    key: 'low_stock_alerts',
    label: 'Low Stock',
    icon: AlertTriangle,
    format: v => Number(v || 0).toLocaleString(),
    color: 'bg-warning',
    lightColor: 'bg-warning-light',
    textColor: 'text-warning',
    path: '/inventory',
    trend: 'Need reorder',
    trendUp: false,
  },
  {
    key: 'total_customers',
    label: 'Customers',
    icon: Users,
    format: v => Number(v || 0).toLocaleString(),
    color: 'bg-cyan-600',
    lightColor: 'bg-cyan-50',
    textColor: 'text-cyan-600',
    path: '/customers',
    trend: 'Total',
    trendUp: null,
  },
  {
    key: 'pending_dues',
    label: 'Pending Dues',
    icon: CreditCard,
    format: v => `Rs ${Number(v || 0).toLocaleString()}`,
    color: 'bg-danger',
    lightColor: 'bg-danger-light',
    textColor: 'text-danger',
    path: '/dues',
    trend: 'Outstanding',
    trendUp: false,
  },
];

function KpiCard({ conf, value, onClick, index }) {
  const Icon = conf.icon;
  const TrendIcon = conf.trendUp === true ? ArrowUpRight : conf.trendUp === false ? ArrowDownRight : Activity;
  const trendColor = conf.trendUp === true ? 'text-success' : conf.trendUp === false ? 'text-danger' : 'text-text-subtle';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      onClick={onClick}
      className="card-hover p-5 cursor-pointer group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 ${conf.lightColor} rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-200 group-hover:scale-105`}>
          <Icon size={18} className={conf.textColor} />
        </div>
        <div className={`flex items-center gap-1 text-xs font-semibold ${trendColor}`}>
          <TrendIcon size={13} />
          <span>{conf.trend}</span>
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold text-text-subtle uppercase tracking-wider mb-1">{conf.label}</p>
        <p className="text-2xl font-bold text-text leading-none">{conf.format(value)}</p>
      </div>
    </motion.div>
  );
}

const quickActions = [
  { label: 'New Sale', icon: ShoppingCart, path: '/sales', desc: 'Process a sale or prescription', shortcut: 'F1', color: 'text-primary', bg: 'bg-primary-light' },
  { label: 'Add Medicine', icon: Package, path: '/inventory', desc: 'Add stock to inventory', shortcut: 'F2', color: 'text-violet-600', bg: 'bg-violet-50' },
  { label: 'New Purchase', icon: ShoppingBag, path: '/purchasing', desc: 'Record a supplier purchase', shortcut: 'F3', color: 'text-success', bg: 'bg-success-light' },
  { label: 'Add Customer', icon: Users, path: '/customers', desc: 'Register a new customer', shortcut: 'F4', color: 'text-cyan-600', bg: 'bg-cyan-50' },
  { label: 'View Analytics', icon: TrendingUp, path: '/analytics', desc: 'Business performance reports', shortcut: 'F5', color: 'text-warning', bg: 'bg-warning-light' },
  { label: 'Pending Dues', icon: CreditCard, path: '/dues', desc: 'Manage customer credit', shortcut: 'F6', color: 'text-danger', bg: 'bg-danger-light' },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(formatTime());
  const [chartRange] = useState('7');

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/dashboard/stats`);
      setStats(res.data);
      setLastUpdated(formatTime());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const labels = stats?.chart_data.slice(-Number(chartRange)).map(d => d.label) || [];
  const salesData = stats?.chart_data.slice(-Number(chartRange)).map(d => d.sales) || [];
  const profitData = stats?.chart_data.slice(-Number(chartRange)).map(d => d.profit) || [];

  const lineData = {
    labels,
    datasets: [
      {
        label: 'Revenue (Rs)',
        data: salesData,
        borderColor: '#2563EB',
        backgroundColor: (ctx) => {
          const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 200);
          g.addColorStop(0, 'rgba(37,99,235,0.15)');
          g.addColorStop(1, 'rgba(37,99,235,0)');
          return g;
        },
        fill: true, tension: 0.45, borderWidth: 2.5,
        pointRadius: 4, pointHoverRadius: 6,
        pointBackgroundColor: '#2563EB', pointBorderColor: '#fff', pointBorderWidth: 2,
      },
      {
        label: 'Profit (Rs)',
        data: profitData,
        borderColor: '#16A34A',
        backgroundColor: (ctx) => {
          const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 200);
          g.addColorStop(0, 'rgba(22,163,74,0.12)');
          g.addColorStop(1, 'rgba(22,163,74,0)');
          return g;
        },
        fill: true, tension: 0.45, borderWidth: 2.5,
        pointRadius: 4, pointHoverRadius: 6,
        pointBackgroundColor: '#16A34A', pointBorderColor: '#fff', pointBorderWidth: 2,
      },
    ],
  };

  const chartOpts = {
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: true, position: 'top', align: 'end', labels: { boxWidth: 8, boxHeight: 8, padding: 16, usePointStyle: true, font: { size: 11, weight: '600' } } },
      tooltip: {
        backgroundColor: '#0F172A',
        titleColor: '#F8FAFC',
        bodyColor: '#94A3B8',
        padding: 12,
        cornerRadius: 12,
        borderColor: '#1E293B',
        borderWidth: 1,
        callbacks: {
          label: (ctx) => ` Rs ${Number(ctx.raw).toLocaleString()}`,
        }
      }
    },
    scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { color: '#94A3B8', font: { size: 11 } } },
      y: { grid: { color: '#F1F5F9' }, border: { display: false, dash: [4, 4] }, ticks: { color: '#94A3B8', font: { size: 11 }, callback: v => `Rs ${(v/1000).toFixed(0)}k` } }
    }
  };

  const donutColors = ['#2563EB', '#16A34A', '#F59E0B', '#DC2626', '#7C3AED', '#0284C7'];
  const donutData = {
    labels: Object.keys(stats?.category_data || {}),
    datasets: [{
      data: Object.values(stats?.category_data || {}),
      backgroundColor: donutColors,
      borderWidth: 3,
      borderColor: '#FFFFFF',
      hoverBorderColor: '#FFFFFF',
    }],
  };
  const donutOpts = {
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: { position: 'bottom', labels: { boxWidth: 8, boxHeight: 8, padding: 12, usePointStyle: true, font: { size: 11, weight: '500' } } },
      tooltip: { backgroundColor: '#0F172A', titleColor: '#F8FAFC', bodyColor: '#94A3B8', padding: 10, cornerRadius: 10 }
    }
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-primary-light flex items-center justify-center">
          <RefreshCw size={22} className="text-primary animate-spin" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-text">Loading Dashboard</p>
          <p className="text-xs text-text-subtle mt-1">Fetching your business data…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your pharmacy performance today</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-subtle border border-border rounded-lg px-3 py-1.5 bg-surface">
            Updated: {lastUpdated}
          </span>
          <button
            onClick={fetchStats}
            className="btn-outline flex items-center gap-2 text-xs py-1.5"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((conf, i) => (
          <KpiCard
            key={conf.key}
            conf={conf}
            value={stats?.[conf.key]}
            onClick={() => navigate(conf.path)}
            index={i}
          />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Revenue & Profit Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.3 }}
          className="card-p lg:col-span-2"
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-bold text-text">Revenue & Profit</h3>
              <p className="text-xs text-text-subtle">Last {chartRange} days trend</p>
            </div>
            <button
              onClick={() => navigate('/analytics')}
              className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-dark transition-colors"
            >
              Full Report
              <ChevronRight size={13} />
            </button>
          </div>
          <div style={{ height: 220 }}>
            <Line data={lineData} options={chartOpts} />
          </div>
        </motion.div>

        {/* Stock Donut */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.35 }}
          className="card-p"
        >
          <div className="mb-4">
            <h3 className="text-sm font-bold text-text">Stock by Category</h3>
            <p className="text-xs text-text-subtle">Current inventory breakdown</p>
          </div>
          <div style={{ height: 220 }}>
            {Object.keys(stats?.category_data || {}).length > 0
              ? <Doughnut data={donutData} options={donutOpts} />
              : (
                <div className="h-full flex flex-col items-center justify-center text-text-subtle gap-2">
                  <PackageSearch size={32} className="text-border" />
                  <p className="text-xs">No inventory data yet</p>
                </div>
              )
            }
          </div>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.4 }}
        className="card-p"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-text">Quick Actions</h3>
            <p className="text-xs text-text-subtle">Frequently used operations</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-text-subtle">
            <Zap size={12} />
            <span>Use F1–F6 shortcuts</span>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((a, i) => {
            const Icon = a.icon;
            return (
              <button
                key={a.label}
                onClick={() => navigate(a.path)}
                className="quick-action text-left"
              >
                <div className={`w-9 h-9 ${a.bg} rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-200 group-hover:scale-105`}>
                  <Icon size={17} className={a.color} />
                </div>
                <div className="min-w-0 w-full">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-text leading-tight">{a.label}</p>
                    <kbd className="text-[9px] bg-bg border border-border px-1 rounded font-mono text-text-subtle ml-1 flex-shrink-0">{a.shortcut}</kbd>
                  </div>
                  <p className="text-[10px] text-text-subtle mt-0.5 leading-tight line-clamp-2">{a.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

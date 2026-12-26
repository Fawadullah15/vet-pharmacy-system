import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { RefreshCw, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

const API_URL = 'http://localhost:8000/api';

// Simple linear regression for future prediction
function linearRegression(values) {
  const n = values.length;
  const sumX = (n * (n - 1)) / 2;
  const sumY = values.reduce((a, b) => a + b, 0);
  const sumXY = values.reduce((acc, y, x) => acc + x * y, 0);
  const sumX2 = values.reduce((acc, _, x) => acc + x * x, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

function predict(slope, intercept, x) {
  return Math.max(0, slope * x + intercept);
}

export default function Analytics() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState(30);

  const fetch = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API_URL}/analytics`);
      setData(r.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const shown = data.slice(-period);
  const revenues = shown.map(d => d.revenue);
  const profits = shown.map(d => d.profit);
  const orders = shown.map(d => d.orders);
  const labels = shown.map(d => d.date);

  // Predict next 7 days
  const { slope: rs, intercept: ri } = revenues.length > 1 ? linearRegression(revenues) : { slope: 0, intercept: 0 };
  const { slope: ps, intercept: pi } = profits.length > 1 ? linearRegression(profits) : { slope: 0, intercept: 0 };

  const predLabels = ['Day +1', 'Day +2', 'Day +3', 'Day +4', 'Day +5', 'Day +6', 'Day +7'];
  const predRevenues = predLabels.map((_, i) => predict(rs, ri, revenues.length + i));
  const predProfits = predLabels.map((_, i) => predict(ps, pi, profits.length + i));

  const getGradient = (ctx, chartArea, colorStart, colorEnd) => {
    if (!chartArea) return null;
    const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
    gradient.addColorStop(0, colorStart);
    gradient.addColorStop(1, colorEnd);
    return gradient;
  };

  const lineOpts = {
    maintainAspectRatio: false,
    plugins: { 
      legend: { position: 'top', labels: { boxWidth: 10, padding: 15, font: { size: 11, family: 'Inter, sans-serif' }, color: '#64748B' } },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        titleColor: '#fff',
        bodyColor: '#e2e8f0',
        padding: 12,
        cornerRadius: 8,
        displayColors: true,
        titleFont: { family: 'Inter, sans-serif', size: 13, weight: 'bold' },
        bodyFont: { family: 'Inter, sans-serif', size: 12 }
      }
    },
    scales: {
      y: { beginAtZero: true, grid: { color: '#f1f5f9' }, border: { dash: [4, 4] }, ticks: { color: '#64748B', font: { family: 'Inter, sans-serif' }, callback: v => `Rs ${v.toFixed(0)}` } },
      x: { grid: { display: false }, ticks: { color: '#64748B', font: { family: 'Inter, sans-serif' }, maxRotation: 45 } }
    },
    interaction: {
      mode: 'index',
      intersect: false,
    },
  };

  const totalRevenue = revenues.reduce((a, b) => a + b, 0);
  const totalProfit = profits.reduce((a, b) => a + b, 0);
  const totalOrders = orders.reduce((a, b) => a + b, 0);
  const avgDaily = totalRevenue / (period || 1);
  const margin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0.0';

  const mainData = {
    labels,
    datasets: [
      {
        label: 'Revenue (Rs)',
        data: revenues,
        borderColor: '#2563EB', // var(--color-primary)
        backgroundColor: (context) => {
          const chart = context.chart;
          const {ctx, chartArea} = chart;
          return getGradient(ctx, chartArea, 'rgba(37, 99, 235, 0.25)', 'rgba(37, 99, 235, 0.0)');
        },
        fill: true, tension: 0.4, borderWidth: 2, pointRadius: 0, pointHoverRadius: 6, pointBackgroundColor: '#2563EB',
      },
      {
        label: 'Profit (Rs)',
        data: profits,
        borderColor: '#16A34A', // var(--color-success)
        backgroundColor: (context) => {
          const chart = context.chart;
          const {ctx, chartArea} = chart;
          return getGradient(ctx, chartArea, 'rgba(22, 163, 74, 0.25)', 'rgba(22, 163, 74, 0.0)');
        },
        fill: true, tension: 0.4, borderWidth: 2, pointRadius: 0, pointHoverRadius: 6, pointBackgroundColor: '#16A34A',
      },
    ],
  };

  const predData = {
    labels: [...labels.slice(-5), ...predLabels],
    datasets: [
      {
        label: 'Actual Revenue',
        data: [...revenues.slice(-5), ...Array(7).fill(null)],
        borderColor: '#2563EB', backgroundColor: 'transparent', tension: 0.4, borderWidth: 2, pointRadius: 0, pointHoverRadius: 6,
      },
      {
        label: 'Predicted Revenue',
        data: [...Array(5).fill(null), revenues[revenues.length - 1] || 0, ...predRevenues],
        borderColor: '#93C5FD', backgroundColor: 'rgba(147, 197, 253, 0.1)',
        borderDash: [5, 5], fill: true, tension: 0.4, borderWidth: 2, pointRadius: 4, pointBackgroundColor: '#93C5FD',
      },
      {
        label: 'Actual Profit',
        data: [...profits.slice(-5), ...Array(7).fill(null)],
        borderColor: '#16A34A', backgroundColor: 'transparent', tension: 0.4, borderWidth: 2, pointRadius: 0, pointHoverRadius: 6,
      },
      {
        label: 'Predicted Profit',
        data: [...Array(5).fill(null), profits[profits.length - 1] || 0, ...predProfits],
        borderColor: '#86EFAC', backgroundColor: 'rgba(134, 239, 172, 0.1)',
        borderDash: [5, 5], fill: true, tension: 0.4, borderWidth: 2, pointRadius: 4, pointBackgroundColor: '#86EFAC',
      },
    ],
  };

  const barData = {
    labels,
    datasets: [{
      label: 'Daily Orders',
      data: orders,
      backgroundColor: '#2563EB',
      borderColor: '#2563EB', borderWidth: 0, borderRadius: 6, barPercentage: 0.6
    }],
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  
  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
  };

  return (
    <motion.div 
      className="space-y-6"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Analytics & Reports</h1>
          <p className="page-subtitle">Track your pharmacy's financial performance and AI predictions.</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={period} onChange={e => setPeriod(Number(e.target.value))} className="input-field py-2 w-40">
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>
          <button onClick={fetch} className="btn-secondary whitespace-nowrap">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <motion.div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" variants={itemVariants}>
        {[
          { label: 'Total Revenue', value: `Rs ${totalRevenue.toFixed(0)}`, sub: `last ${period} days` },
          { label: 'Total Profit', value: `Rs ${totalProfit.toFixed(0)}`, sub: `${margin}% margin` },
          { label: 'Total Orders', value: totalOrders, sub: `${(totalOrders / period).toFixed(1)}/day avg` },
          { label: 'Avg Daily Revenue', value: `Rs ${avgDaily.toFixed(0)}`, sub: 'per day' },
        ].map(kpi => (
          <div key={kpi.label} className="card-p border-l-4 border-l-[var(--color-primary)]">
            <p className="text-sm text-text-subtle font-medium mb-1">{kpi.label}</p>
            <p className="text-2xl font-bold text-text">{kpi.value}</p>
            <p className="text-xs text-text-muted mt-2">{kpi.sub}</p>
          </div>
        ))}
      </motion.div>

      {/* Main trend chart */}
      <motion.div className="card-p" variants={itemVariants}>
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-text">Revenue & Profit Trend</h3>
          <span className="text-sm text-text-muted">Last {period} days</span>
        </div>
        <div style={{ height: 320 }}>
          {loading ? <div className="h-full flex items-center justify-center text-text-subtle">Loading data...</div>
            : <Line data={mainData} options={lineOpts} />}
        </div>
      </motion.div>

      {/* Prediction chart */}
      <motion.div className="card-p" variants={itemVariants}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-text">Future Prediction</h3>
            <span className="badge badge-primary flex items-center gap-1">
              <TrendingUp size={12} /> AI Forecast
            </span>
          </div>
        </div>
        <p className="text-sm text-text-muted mb-6">Based on linear trend regression from the last {period} days of data. Dashed lines show next 7 days predictions.</p>
        
        <div style={{ height: 320 }}>
          {loading ? <div className="h-full flex items-center justify-center text-text-subtle">Loading predictions...</div>
            : <Line data={predData} options={{ ...lineOpts, scales: { ...lineOpts.scales, x: { grid: { display: false }, ticks: { color: '#64748B', font: { family: 'Inter, sans-serif' }, maxRotation: 30 } } } }} />}
        </div>
        
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {predLabels.map((l, i) => (
            <div key={l} className="bg-surface rounded-xl p-3 border border-border text-center">
              <p className="text-xs text-text-subtle uppercase tracking-wider font-semibold mb-1">{l}</p>
              <p className="text-sm font-bold text-primary">Rs {predRevenues[i].toFixed(0)}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Daily orders bar */}
      <motion.div className="card-p" variants={itemVariants}>
        <h3 className="text-lg font-semibold text-text mb-6">Daily Order Count</h3>
        <div style={{ height: 260 }}>
          {loading ? <div className="h-full flex items-center justify-center text-text-subtle">Loading orders...</div>
            : <Bar data={barData} options={{ ...lineOpts, interaction: { mode: 'index', intersect: false }, scales: { y: { beginAtZero: true, grid: { color: '#f1f5f9' }, border: { dash: [4, 4] }, ticks: { stepSize: 1, color: '#64748B', font: { family: 'Inter, sans-serif' } } }, x: { grid: { display: false }, ticks: { color: '#64748B', font: { family: 'Inter, sans-serif' }, maxRotation: 45 } } } }} />}
        </div>
      </motion.div>
    </motion.div>
  );
}


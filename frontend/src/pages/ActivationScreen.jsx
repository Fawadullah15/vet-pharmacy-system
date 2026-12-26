import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, Copy, CheckCircle2, XCircle, Loader2,
  Lock, Key, Clock, AlertTriangle,
} from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

/**
 * props:
 *  mode        : "expired" | "activation"  (default "expired")
 *  trialInfo   : { days_left, days_used, trial_days, first_launch, expired }
 *  onActivated : () => void
 */
export default function ActivationScreen({ mode = 'expired', trialInfo, onActivated }) {
  const [machineId, setMachineId] = useState('');
  const [licenseKey, setLicenseKey] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    axios.get(`${API_URL}/machine-id`)
      .then(res => setMachineId(res.data.machine_id))
      .catch(() => setMachineId('XXXX-XXXX-XXXX-XXXX'));
  }, []);

  const handleCopy = () => {
    if (!machineId) return;
    navigator.clipboard.writeText(machineId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const formatKey = (raw) => {
    const cleaned = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 16);
    const parts = [];
    for (let i = 0; i < cleaned.length; i += 4) parts.push(cleaned.slice(i, i + 4));
    return parts.join('-');
  };

  const handleKeyInput = (e) => {
    setLicenseKey(formatKey(e.target.value));
    setStatus('idle');
    setMessage('');
  };

  const handleActivate = async () => {
    if (licenseKey.replace(/-/g, '').length < 16) {
      setStatus('error');
      setMessage('Please enter a complete 16-character license key.');
      return;
    }
    setStatus('loading');
    try {
      const res = await axios.post(`${API_URL}/activate`, { license_key: licenseKey });
      setStatus('success');
      setMessage(res.data.message || 'Activated successfully!');
      setTimeout(() => onActivated(), 1800);
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.detail || 'Activation failed. Please check your key and try again.');
    }
  };

  const isExpiredMode = mode === 'expired';

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: '"Inter", system-ui, sans-serif', padding: '24px',
    }}>
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{ width: '100%', maxWidth: '480px' }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            style={{
              width: '72px', height: '72px',
              background: isExpiredMode
                ? 'linear-gradient(135deg, #DC2626, #B91C1C)'
                : 'linear-gradient(135deg, #2563EB, #1D4ED8)',
              borderRadius: '20px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 20px',
              boxShadow: isExpiredMode
                ? '0 12px 40px rgba(220,38,38,0.4)'
                : '0 12px 40px rgba(37,99,235,0.4)',
            }}
          >
            {isExpiredMode ? <AlertTriangle size={32} color="white" /> : <Lock size={32} color="white" />}
          </motion.div>

          <h1 style={{ color: '#F8FAFC', fontSize: '24px', fontWeight: 700, margin: '0 0 8px', letterSpacing: '-0.5px' }}>
            {isExpiredMode ? 'Trial Period Ended' : 'Pharmacy Manager'}
          </h1>
          <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0, lineHeight: '1.6' }}>
            {isExpiredMode
              ? `Your ${trialInfo?.trial_days || 5}-day free trial has expired. Enter a license key to continue.`
              : 'This software requires a valid license to operate.'}
          </p>
        </div>

        {/* Trial expired banner */}
        {isExpiredMode && trialInfo && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: 'rgba(220,38,38,0.1)',
              border: '1px solid rgba(220,38,38,0.25)',
              borderRadius: '12px',
              padding: '14px 18px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <Clock size={20} style={{ color: '#FCA5A5', flexShrink: 0 }} />
            <div>
              <p style={{ color: '#FCA5A5', fontWeight: 600, fontSize: '13px', margin: '0 0 2px' }}>
                Trial started: {trialInfo.first_launch}
              </p>
              <p style={{ color: '#9CA3AF', fontSize: '12px', margin: 0 }}>
                {trialInfo.trial_days} days used — trial expired
              </p>
            </div>
          </motion.div>
        )}

        {/* Main Card */}
        <div style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '20px', padding: '32px',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
        }}>
          {/* Machine ID */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div style={{
                width: '24px', height: '24px', borderRadius: '50%',
                background: '#2563EB', color: 'white',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '12px', fontWeight: 700, flexShrink: 0,
              }}>1</div>
              <p style={{ color: '#CBD5E1', fontSize: '13px', fontWeight: 600, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Your Machine ID
              </p>
            </div>
            <p style={{ color: '#64748B', fontSize: '12px', marginBottom: '10px', lineHeight: '1.6' }}>
              Send this code to your software provider to receive a License Key.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <div style={{
                flex: 1, background: 'rgba(0,0,0,0.3)',
                border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px',
                padding: '12px 16px', fontFamily: 'monospace', fontSize: '18px',
                fontWeight: 700, color: '#60A5FA', letterSpacing: '0.12em', textAlign: 'center',
              }}>
                {machineId || '…'}
              </div>
              <motion.button whileTap={{ scale: 0.92 }} onClick={handleCopy} style={{
                background: copied ? 'rgba(22,163,74,0.2)' : 'rgba(255,255,255,0.06)',
                border: copied ? '1px solid rgba(22,163,74,0.4)' : '1px solid rgba(255,255,255,0.1)',
                borderRadius: '10px', padding: '12px 16px', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '6px',
                color: copied ? '#4ADE80' : '#94A3B8',
                fontSize: '13px', fontWeight: 600, transition: 'all 0.2s', whiteSpace: 'nowrap',
              }}>
                {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                {copied ? 'Copied!' : 'Copy'}
              </motion.button>
            </div>
          </div>

          {/* Divider */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', marginBottom: '24px' }} />

          {/* License Key input */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div style={{
                width: '24px', height: '24px', borderRadius: '50%',
                background: '#2563EB', color: 'white',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '12px', fontWeight: 700, flexShrink: 0,
              }}>2</div>
              <p style={{ color: '#CBD5E1', fontSize: '13px', fontWeight: 600, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Enter Your License Key
              </p>
            </div>
            <p style={{ color: '#64748B', fontSize: '12px', marginBottom: '12px', lineHeight: '1.6' }}>
              Enter the key provided by your software provider (e.g.{' '}
              <span style={{ color: '#94A3B8' }}>ABCD-1234-EFGH-5678</span>).
            </p>

            <div style={{ position: 'relative', marginBottom: '14px' }}>
              <Key size={16} style={{
                position: 'absolute', left: '14px', top: '50%',
                transform: 'translateY(-50%)', color: '#475569', pointerEvents: 'none',
              }} />
              <input
                value={licenseKey}
                onChange={handleKeyInput}
                onKeyDown={e => e.key === 'Enter' && handleActivate()}
                placeholder="XXXX-XXXX-XXXX-XXXX"
                maxLength={19}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  background: 'rgba(0,0,0,0.3)',
                  border: `1px solid ${
                    status === 'error' ? 'rgba(220,38,38,0.5)' :
                    status === 'success' ? 'rgba(22,163,74,0.5)' :
                    'rgba(255,255,255,0.1)'
                  }`,
                  borderRadius: '10px', padding: '13px 16px 13px 40px',
                  fontFamily: 'monospace', fontSize: '16px', fontWeight: 700,
                  color: '#F1F5F9', letterSpacing: '0.1em', textTransform: 'uppercase',
                  outline: 'none', textAlign: 'center', transition: 'border-color 0.2s',
                }}
              />
            </div>

            {/* Status Message */}
            <AnimatePresence>
              {message && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '10px 14px', borderRadius: '8px', marginBottom: '14px',
                    background: status === 'error' ? 'rgba(220,38,38,0.1)' : 'rgba(22,163,74,0.1)',
                    border: `1px solid ${status === 'error' ? 'rgba(220,38,38,0.3)' : 'rgba(22,163,74,0.3)'}`,
                    color: status === 'error' ? '#FCA5A5' : '#86EFAC', fontSize: '13px',
                  }}
                >
                  {status === 'error' ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
                  {message}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Activate Button */}
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={handleActivate}
              disabled={status === 'loading' || status === 'success'}
              style={{
                width: '100%', padding: '14px',
                background: status === 'success'
                  ? 'linear-gradient(135deg, #16A34A, #15803D)'
                  : 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                border: 'none', borderRadius: '12px', color: 'white',
                fontSize: '15px', fontWeight: 700,
                cursor: status === 'loading' || status === 'success' ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                boxShadow: '0 4px 20px rgba(37,99,235,0.35)', transition: 'all 0.2s',
                opacity: status === 'loading' ? 0.8 : 1,
              }}
            >
              {status === 'loading' && <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />}
              {status === 'success' && <CheckCircle2 size={18} />}
              {(status === 'idle' || status === 'error') && <ShieldCheck size={18} />}
              {status === 'loading' ? 'Activating…' :
               status === 'success' ? 'Activated! Loading…' :
               'Activate License'}
            </motion.button>
          </div>
        </div>

        <p style={{ textAlign: 'center', color: '#334155', fontSize: '12px', marginTop: '24px' }}>
          Contact your software provider to obtain a license key.
        </p>
      </motion.div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

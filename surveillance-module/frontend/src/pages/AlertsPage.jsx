/**
 * AlertsPage — Dedicated full-page view of all outbreak alerts with clinical guidance
 * Spec §2.3 Page 4: Expandable cards, Ack button, CRITICAL/WARNING/empty states
 */
import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';

const LEVEL_CONFIG = {
  CRITICAL: { bg: '#C0392B', border: '#922B21', icon: '🔴', label: 'CRITICAL OUTBREAK', textCol: '#fff' },
  WARNING: { bg: '#E67E22', border: '#A04000', icon: '🟠', label: 'WARNING ALERT', textCol: '#fff' },
};

const AlertCard = ({ alert, acknowledged, onAck }) => {
  const [expanded, setExpanded] = useState(false);
  const cfg = LEVEL_CONFIG[alert.level] || LEVEL_CONFIG.WARNING;
  const isAcked = acknowledged.has(alert.id);

  return (
    <div
      style={{
        borderRadius: '12px',
        borderLeft: `6px solid ${cfg.border}`,
        background: '#fff',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        overflow: 'hidden',
        marginBottom: '20px',
        opacity: isAcked ? 0.55 : 1,
        transition: 'opacity 0.3s',
        position: 'relative',
        animation: alert.level === 'CRITICAL' ? 'pulse-border 1.5s ease-in-out infinite' : 'none',
      }}
    >
      {isAcked && (
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'none', zIndex: 10,
        }}>
          <span style={{ fontSize: '72px', opacity: 0.15 }}>✓</span>
        </div>
      )}

      {/* Header */}
      <div
        onClick={() => setExpanded(e => !e)}
        style={{
          padding: '20px 24px', cursor: 'pointer',
          background: alert.level === 'CRITICAL' ? 'rgba(192,57,43,0.04)' : 'rgba(230,126,34,0.04)',
          borderBottom: expanded ? '1px solid #E5E7EB' : 'none',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span style={{ fontSize: '20px' }}>{cfg.icon}</span>
              <span style={{
                fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700,
                fontSize: '13px', letterSpacing: '1.5px', textTransform: 'uppercase',
                color: alert.level === 'CRITICAL' ? '#C0392B' : '#E67E22',
              }}>
                {cfg.label}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px 24px' }}>
              {[
                ['Disease', alert.disease],
                ['Region', alert.region || alert.clinicName],
                ['Cases', `${alert.caseCount || alert.count} high-severity cases in past ${alert.windowDays || 21} days`],
              ].map(([label, val]) => (
                <div key={label}>
                  <span style={{ fontSize: '11px', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}: </span>
                  <span style={{ fontSize: '14px', color: '#1A1A2E', fontWeight: 600 }}>{val}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
            <button
              onClick={e => { e.stopPropagation(); onAck(alert.id); }}
              style={{
                padding: '6px 14px', borderRadius: '8px', border: '1px solid #E5E7EB',
                background: isAcked ? '#F0FDF4' : '#fff', color: isAcked ? '#16A34A' : '#6B7280',
                fontSize: '12px', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.5px',
              }}
            >
              {isAcked ? '✓ Ack\'d' : '✓ Ack'}
            </button>
            <span style={{ color: '#9CA3AF', fontSize: '18px', transform: expanded ? 'rotate(180deg)' : 'none', transition: '0.2s' }}>▾</span>
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div style={{ padding: '20px 24px' }}>
          <div style={{ marginBottom: '16px' }}>
            <p style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
              RECOMMENDED ACTION
            </p>
            <div style={{
              background: alert.level === 'CRITICAL' ? '#FEF2F2' : '#FFFBEB',
              border: `1px solid ${alert.level === 'CRITICAL' ? '#FCA5A5' : '#FCD34D'}`,
              borderRadius: '8px', padding: '14px 16px',
              color: '#1A1A2E', fontSize: '14px', lineHeight: 1.6,
            }}>
              {alert.action || alert.recommendedAction || 'Deploy diagnostic resources to the affected region. Notify the District Medical Officer.'}
            </div>
          </div>
          {alert.dominantSymptoms && alert.dominantSymptoms.length > 0 && (
            <div>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
                DOMINANT SYMPTOMS
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {alert.dominantSymptoms.map(s => (
                  <span key={s} style={{
                    padding: '4px 10px', borderRadius: '6px', background: '#F3F4F6',
                    color: '#374151', fontSize: '12px', fontWeight: 500,
                  }}>
                    {s.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          )}
          <p style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '16px' }}>
            Detected: {new Date(alert.lastCase || Date.now()).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
            {alert.windowDays && ` · Window: ${alert.windowDays}-day rolling period`}
          </p>
        </div>
      )}
    </div>
  );
};

const AlertsPage = ({ onNavigate }) => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [acknowledged, setAcknowledged] = useState(new Set());

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiClient.getTrends();
      setAlerts(data.alerts || []);
    } catch (err) {
      setError('Failed to load alerts. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAlerts(); }, []);

  const handleAck = (id) => {
    setAcknowledged(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const criticals = alerts.filter(a => a.level === 'CRITICAL');
  const warnings = alerts.filter(a => a.level === 'WARNING');

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 24px', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: '28px', color: '#1A1A2E', margin: 0 }}>
            Active Outbreak Alerts
          </h1>
          <p style={{ color: '#6B7280', fontSize: '14px', marginTop: '6px' }}>
            {alerts.length > 0
              ? `${alerts.length} active alert${alerts.length > 1 ? 's' : ''} — ${criticals.length} CRITICAL, ${warnings.length} WARNING`
              : 'No active outbreak alerts this week'}
          </p>
        </div>
        <button
          onClick={loadAlerts}
          style={{
            padding: '10px 20px', background: '#1A6B38', color: '#fff',
            border: 'none', borderRadius: '8px', cursor: 'pointer',
            fontWeight: 600, fontSize: '14px',
          }}
        >
          ↺ Refresh
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '80px', color: '#6B7280' }}>
          <div style={{ fontSize: '40px', marginBottom: '16px', animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</div>
          <div>Loading alerts...</div>
        </div>
      ) : error ? (
        <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '12px', padding: '20px', textAlign: 'center', color: '#C0392B' }}>
          <div style={{ fontSize: '24px', marginBottom: '8px' }}>⚠️</div>
          <p style={{ fontWeight: 600, marginBottom: '12px' }}>{error}</p>
          <button onClick={loadAlerts} style={{ padding: '8px 20px', background: '#C0392B', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
            Retry
          </button>
        </div>
      ) : alerts.length === 0 ? (
        <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '12px', padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
          <h3 style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, color: '#1E8449', marginBottom: '8px' }}>
            No active outbreak alerts this week.
          </h3>
          <p style={{ color: '#6B7280' }}>All monitored regions are within normal ranges.</p>
        </div>
      ) : (
        <>
          {criticals.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h2 style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, fontSize: '16px', color: '#C0392B', marginBottom: '16px', letterSpacing: '0.5px' }}>
                🔴 CRITICAL OUTBREAKS ({criticals.length})
              </h2>
              {criticals.map(a => <AlertCard key={a.id || a.disease} alert={a} acknowledged={acknowledged} onAck={handleAck} />)}
            </div>
          )}
          {warnings.length > 0 && (
            <div>
              <h2 style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, fontSize: '16px', color: '#E67E22', marginBottom: '16px', letterSpacing: '0.5px' }}>
                🟠 WARNING ALERTS ({warnings.length})
              </h2>
              {warnings.map(a => <AlertCard key={a.id || a.disease} alert={a} acknowledged={acknowledged} onAck={handleAck} />)}
            </div>
          )}
        </>
      )}

      <style>{`
        @keyframes pulse-border { 0%, 100% { border-left-color: #C0392B; } 50% { border-left-color: #E74C3C; } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default AlertsPage;

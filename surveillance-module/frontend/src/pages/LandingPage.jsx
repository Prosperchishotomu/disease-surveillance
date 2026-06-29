/**
 * LandingPage - Public entry page with keyboard-driven passcode login
 */
import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { ICONS } from '../constants/icons';

const MAX_ATTEMPTS = 3;
const LOCKOUT_SECONDS = 30;

const LandingPage = ({ onNavigateToDashboard }) => {
  const { login, isAuthenticated } = useAuth();
  const [visible, setVisible] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Auth state
  const [pin, setPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState(null);
  const [shaking, setShaking] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockedOut, setLockedOut] = useState(false);
  const [lockCountdown, setLockCountdown] = useState(0);
  const [success, setSuccess] = useState(false);
  const timerRef = useRef(null);
  const inputRef = useRef(null);

  // Entrance animation
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 80);
    return () => {
      clearTimeout(t);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Auto-focus input when modal opens
  useEffect(() => {
    if (showLoginModal) {
      setTimeout(() => inputRef.current?.focus(), 80);
    } else {
      setPin('');
      setLoginError(null);
      setSuccess(false);
    }
  }, [showLoginModal]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) onNavigateToDashboard();
  }, [isAuthenticated, onNavigateToDashboard]);

  const startLockout = () => {
    setLockedOut(true);
    setLockCountdown(LOCKOUT_SECONDS);
    timerRef.current = setInterval(() => {
      setLockCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setLockedOut(false);
          setAttempts(0);
          setLoginError(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const submitPin = async (code) => {
    if (!code || isLoading || lockedOut || success) return;
    setIsLoading(true);
    setLoginError(null);
    const result = await login(code);
    if (result.success) {
      setSuccess(true);
      setTimeout(() => onNavigateToDashboard(), 700);
    } else {
      const next = attempts + 1;
      setAttempts(next);
      setPin('');
      setShaking(true);
      setTimeout(() => setShaking(false), 600);
      if (next >= MAX_ATTEMPTS) {
        setLoginError('Too many attempts. Locked out.');
        startLockout();
      } else {
        setLoginError(`Incorrect passcode. ${MAX_ATTEMPTS - next} attempt(s) left.`);
      }
    }
    setIsLoading(false);
  };

  const handleChange = (e) => {
    if (lockedOut || isLoading || success) return;
    setLoginError(null);
    setPin(e.target.value);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitPin(pin);
    }
    if (e.key === 'Escape') {
      setShowLoginModal(false);
    }
  };

  const features = [
    {
      icon: ICONS.lock,
      title: 'Anonymous Case Logging',
      desc: 'Patient coordinates are mapped to the nearest clinic and immediately discarded. Only the catchment region name is stored — never GPS data.',
      accent: '#2ECC71',
    },
    {
      icon: ICONS.alert,
      title: 'Automated Outbreak Alerts',
      desc: 'The heuristic engine scans all records every 60 seconds. CRITICAL and WARNING alerts fire automatically when case thresholds are exceeded.',
      accent: '#E67E22',
    },
    {
      icon: ICONS.reports,
      title: 'Real-Time Trend Intelligence',
      desc: 'Disease distribution, regional case loads, and a 7-day daily timeline — all rendered live from the surveillance database.',
      accent: '#3498DB',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#07150C', color: '#fff', fontFamily: 'Inter, system-ui, sans-serif', overflowX: 'hidden' }}>

      {/* Navbar */}
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 clamp(16px, 4vw, 48px)', height: '72px', maxWidth: '100%',
        background: 'rgba(7, 21, 12, 0.9)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(46, 204, 113, 0.12)',
        position: 'sticky', top: 0, zIndex: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ color: '#2ECC71', filter: 'drop-shadow(0 0 6px rgba(46,204,113,0.5))' }}>{ICONS.app}</div>
          <span style={{ color: '#E0EAE3', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: '18px', letterSpacing: '0.5px' }}>
            Health <span style={{ color: '#2ECC71' }}>AI</span>
          </span>
        </div>
        <button
          onClick={() => setShowLoginModal(true)}
          style={{
            padding: '10px 24px', background: 'transparent', color: '#2ECC71',
            border: '1px solid rgba(46, 204, 113, 0.45)', borderRadius: '8px', cursor: 'pointer',
            fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, fontSize: '13px', letterSpacing: '1px', textTransform: 'uppercase',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(46,204,113,0.1)'; e.currentTarget.style.boxShadow = '0 0 18px rgba(46,204,113,0.2)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.boxShadow = 'none'; }}
        >
          Initialize Uplink
        </button>
      </nav>

      {/* Hero */}
      <section style={{
        maxWidth: '1200px', margin: '0 auto',
        padding: 'clamp(60px, 10vw, 120px) clamp(16px, 4vw, 48px)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: '60px', flexWrap: 'wrap',
        background: 'radial-gradient(circle at 40% 40%, rgba(46,204,113,0.07) 0%, transparent 65%)',
      }}>
        <div style={{
          flex: '1 1 480px', maxWidth: '580px',
          opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(20px)',
          transition: 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#2ECC71', boxShadow: '0 0 10px #2ECC71', animation: 'pulse 2s infinite' }} />
            <p style={{ color: '#2ECC71', fontSize: '11px', fontWeight: 700, letterSpacing: '3px', textTransform: 'uppercase', margin: 0 }}>
              System Online · Hurungwe Node
            </p>
          </div>
          <h1 style={{
            fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700,
            fontSize: 'clamp(36px, 5vw, 60px)', color: '#fff',
            lineHeight: 1.1, marginBottom: '24px', letterSpacing: '-1px',
          }}>
            Epidemiological<br />
            <span style={{ color: '#2ECC71', textShadow: '0 0 30px rgba(46,204,113,0.35)' }}>Command Center.</span>
          </h1>
          <p style={{ color: '#9BB8A5', fontSize: '17px', lineHeight: 1.7, marginBottom: '40px', fontWeight: 300 }}>
            Real-time disease surveillance matrix. Empowering field operatives with autonomous outbreak detection and high-fidelity trend intelligence.
          </p>
          <button
            onClick={() => setShowLoginModal(true)}
            style={{
              padding: '16px 36px', background: '#2ECC71', color: '#07150C',
              border: 'none', borderRadius: '6px', cursor: 'pointer',
              fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: '15px',
              letterSpacing: '2px', textTransform: 'uppercase',
              boxShadow: '0 0 24px rgba(46,204,113,0.4)',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 0 36px rgba(46,204,113,0.6)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 0 24px rgba(46,204,113,0.4)'; }}
          >
            Access Terminal →
          </button>
        </div>

        {/* Radar */}
        <div style={{
          flex: '0 0 260px', width: '260px', height: '260px', position: 'relative',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: visible ? 1 : 0, transition: 'opacity 0.8s 0.3s',
        }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{
              position: 'absolute',
              width: `${i * 78}px`, height: `${i * 78}px`,
              borderRadius: '50%',
              border: `1px solid rgba(46,204,113,${0.35 / i})`,
              animation: `pulse-ring ${2 + i * 0.5}s ease-out infinite`,
              animationDelay: `${i * 0.3}s`,
            }} />
          ))}
          <div style={{
            width: '86px', height: '86px', borderRadius: '50%',
            background: 'rgba(46,204,113,0.08)',
            border: '2px solid #2ECC71',
            boxShadow: '0 0 28px rgba(46,204,113,0.35), 0 0 16px rgba(46,204,113,0.18) inset',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2ECC71',
          }}>
            <div style={{ transform: 'scale(2.2)' }}>{ICONS.app}</div>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section style={{
        maxWidth: '1200px', margin: '0 auto',
        padding: '0 clamp(16px, 4vw, 48px) 80px',
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
          {features.map((feat, i) => (
            <div
              key={i}
              style={{
                background: 'rgba(15, 38, 23, 0.55)', backdropFilter: 'blur(10px)',
                borderRadius: '10px', padding: '32px',
                border: '1px solid rgba(46,204,113,0.1)',
                borderTop: `3px solid ${feat.accent}`,
                boxShadow: '0 8px 28px rgba(0,0,0,0.25)',
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateY(0)' : 'translateY(18px)',
                transition: `all 0.55s cubic-bezier(0.4, 0, 0.2, 1) ${0.15 + i * 0.1}s`,
                cursor: 'default',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(46,204,113,0.25)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(46,204,113,0.1)'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              <div style={{ color: feat.accent, marginBottom: '18px', transform: 'scale(1.4)', transformOrigin: 'left' }}>{feat.icon}</div>
              <h3 style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, fontSize: '18px', color: '#fff', marginBottom: '10px' }}>
                {feat.title}
              </h3>
              <p style={{ color: '#88A392', fontSize: '14px', lineHeight: 1.7, margin: 0 }}>{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Login Modal */}
      {showLoginModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={e => { if (e.target === e.currentTarget) setShowLoginModal(false); }}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(4, 12, 7, 0.88)', backdropFilter: 'blur(10px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 100, padding: '24px',
            animation: 'fadeIn 0.25s ease-out',
          }}
        >
          <div style={{
            background: 'linear-gradient(160deg, rgba(13,33,20,0.98) 0%, rgba(7,18,11,0.99) 100%)',
            border: '1px solid rgba(46,204,113,0.28)',
            borderRadius: '18px', padding: 'clamp(28px, 5vw, 44px)',
            width: '100%', maxWidth: '420px',
            boxShadow: '0 28px 72px rgba(0,0,0,0.65), 0 0 48px rgba(46,204,113,0.08)',
            position: 'relative',
          }}>
            {/* Close */}
            <button
              onClick={() => setShowLoginModal(false)}
              aria-label="Close login"
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', color: '#6A8C76', cursor: 'pointer', fontSize: '20px', lineHeight: 1, padding: '4px' }}
            >
              ✕
            </button>

            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '28px' }}>
              <div style={{
                width: '68px', height: '68px', margin: '0 auto 18px',
                background: success ? 'rgba(46,204,113,0.2)' : 'rgba(46,204,113,0.06)',
                borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#2ECC71', fontSize: '28px',
                border: `1px solid ${success ? '#2ECC71' : 'rgba(46,204,113,0.25)'}`,
                boxShadow: success ? '0 0 28px rgba(46,204,113,0.45)' : 'none',
                transition: 'all 0.35s',
              }}>
                {success ? '✓' : ICONS.lock}
              </div>
              <h2 style={{ fontFamily: 'Space Grotesk, sans-serif', color: '#fff', fontWeight: 700, fontSize: '21px', letterSpacing: '1.5px', margin: '0 0 6px' }}>
                SECURITY PROTOCOL
              </h2>
              <p style={{ color: 'rgba(46,204,113,0.8)', fontSize: '12px', letterSpacing: '2px', textTransform: 'uppercase', margin: 0 }}>
                Enter passcode to continue
              </p>
            </div>

            {/* Input */}
            <div style={{ position: 'relative', marginBottom: '16px', animation: shaking ? 'shake 0.5s ease' : 'none' }}>
              <input
                ref={inputRef}
                type="password"
                value={pin}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                disabled={lockedOut || isLoading || success}
                maxLength={20}
                placeholder="Type your passcode…"
                autoComplete="current-password"
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '15px 48px 15px 18px',
                  background: 'rgba(255,255,255,0.04)',
                  border: `1.5px solid ${loginError ? 'rgba(231,76,60,0.55)' : 'rgba(46,204,113,0.22)'}`,
                  borderRadius: '10px',
                  color: '#fff', fontSize: '17px', fontFamily: 'Space Grotesk, sans-serif',
                  letterSpacing: '5px',
                  outline: 'none', transition: 'border-color 0.2s, box-shadow 0.2s',
                }}
                onFocus={e => { e.currentTarget.style.borderColor = 'rgba(46,204,113,0.65)'; e.currentTarget.style.boxShadow = '0 0 18px rgba(46,204,113,0.12)'; }}
                onBlur={e => { e.currentTarget.style.borderColor = loginError ? 'rgba(231,76,60,0.55)' : 'rgba(46,204,113,0.22)'; e.currentTarget.style.boxShadow = 'none'; }}
              />
              {isLoading && (
                <div style={{
                  position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                  width: '16px', height: '16px', borderRadius: '50%',
                  border: '2px solid rgba(46,204,113,0.2)', borderTopColor: '#2ECC71',
                  animation: 'spin 0.7s linear infinite',
                }} />
              )}
            </div>

            {/* Error */}
            {loginError && (
              <div style={{
                background: lockedOut ? 'rgba(231,76,60,0.14)' : 'rgba(231,76,60,0.09)',
                border: '1px solid rgba(231,76,60,0.3)', borderRadius: '8px',
                padding: '10px 14px', color: '#E74C3C', fontSize: '13px',
                textAlign: 'center', marginBottom: '14px',
                display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center',
              }}>
                {loginError}
                {lockedOut && lockCountdown > 0 && <strong>({lockCountdown}s)</strong>}
              </div>
            )}

            {/* Submit */}
            <button
              onClick={() => submitPin(pin)}
              disabled={lockedOut || isLoading || success || !pin}
              style={{
                width: '100%', padding: '14px',
                background: (!pin || lockedOut || success) ? 'rgba(46,204,113,0.09)' : '#2ECC71',
                color: (!pin || lockedOut || success) ? 'rgba(46,204,113,0.6)' : '#07150C',
                border: '1.5px solid rgba(46,204,113,0.35)',
                borderRadius: '10px',
                cursor: (!pin || lockedOut) ? 'not-allowed' : 'pointer',
                fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: '14px',
                letterSpacing: '2px', textTransform: 'uppercase',
                transition: 'all 0.2s',
                boxShadow: (!pin || lockedOut || success) ? 'none' : '0 0 22px rgba(46,204,113,0.28)',
              }}
            >
              {success ? '✓ Access Granted' : isLoading ? 'Verifying…' : lockedOut ? `Locked (${lockCountdown}s)` : 'Authenticate →'}
            </button>

            <p style={{ color: 'rgba(168,213,181,0.3)', textAlign: 'center', fontSize: '11px', marginTop: '14px', letterSpacing: '1px' }}>
              Press Enter or click Authenticate
            </p>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse-ring {
          0%   { transform: scale(0.85); opacity: 1; }
          100% { transform: scale(1.45); opacity: 0; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.35; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          15%       { transform: translateX(-7px); }
          30%       { transform: translateX(7px); }
          45%       { transform: translateX(-5px); }
          60%       { transform: translateX(5px); }
          75%       { transform: translateX(-3px); }
          90%       { transform: translateX(3px); }
        }
        @keyframes spin {
          to { transform: translateY(-50%) rotate(360deg); }
        }
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Space+Grotesk:wght@600;700&display=swap');
      `}</style>
    </div>
  );
};

export default LandingPage;

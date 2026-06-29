/**
 * Settings Page
 * User settings and system information
 */

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ICONS } from '../constants/icons';
import '../styles/pages.css';

const SettingsPage = ({ onNavigate }) => {
  const { logout, user } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
      onNavigate('login');
    }
    setShowLogoutConfirm(false);
  };

  return (
    <div className="settings-page">
      <div className="page-header">
        <h1>{ICONS.settings} Settings</h1>
      </div>

      {/* Session Information */}
      <div className="settings-section">
        <div className="settings-title">{ICONS.info} Session Information</div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">User Role</div>
            <div className="setting-label-desc">Current role in the system</div>
          </div>
          <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--color-accent)' }}>
            {user?.role || 'health_worker'}
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Session ID</div>
            <div className="setting-label-desc">Unique session identifier</div>
          </div>
          <div style={{
            fontSize: '11px',
            fontFamily: 'var(--font-mono)',
            color: 'var(--color-text-muted)',
            maxWidth: '300px',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {user?.id || '—'}
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Session Started</div>
            <div className="setting-label-desc">Login timestamp</div>
          </div>
          <div style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
            {user?.sessionStarted ? new Date(user.sessionStarted).toLocaleString('en-GB') : '—'}
          </div>
        </div>
      </div>

      {/* System Information */}
      <div className="settings-section">
        <div className="settings-title">{ICONS.info} System Information</div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Application Name</div>
            <div className="setting-label-desc">System identifier</div>
          </div>
          <div style={{ fontSize: '14px', fontWeight: '600' }}>
            Rural Health AI - Surveillance Module
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Version</div>
            <div className="setting-label-desc">Software version number</div>
          </div>
          <div style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', color: 'var(--color-accent)' }}>
            1.0.0
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Environment</div>
            <div className="setting-label-desc">Deployment environment</div>
          </div>
          <div style={{ fontSize: '14px', color: 'var(--color-ok)' }}>
            Production
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">API Endpoint</div>
            <div className="setting-label-desc">Backend API location</div>
          </div>
          <div style={{
            fontSize: '12px',
            fontFamily: 'var(--font-mono)',
            color: 'var(--color-text-muted)',
            maxWidth: '300px',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            http://localhost:3000/api
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Organization</div>
            <div className="setting-label-desc">Health authority</div>
          </div>
          <div style={{ fontSize: '14px', fontWeight: '600' }}>
            Hurungwe District Health Authority
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Location</div>
            <div className="setting-label-desc">Deployment region</div>
          </div>
          <div style={{ fontSize: '14px' }}>
            Zimbabwe
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="settings-section">
        <div className="settings-title">{ICONS.metrics} Features</div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Real-time Case Logging</div>
            <div className="setting-label-desc">Submit disease cases with geolocation</div>
          </div>
          <div style={{ fontSize: '16px' }}>{ICONS.ok}</div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Outbreak Detection</div>
            <div className="setting-label-desc">Automatic alert generation</div>
          </div>
          <div style={{ fontSize: '16px' }}>{ICONS.ok}</div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Regional Analytics</div>
            <div className="setting-label-desc">Clinic-based case tracking</div>
          </div>
          <div style={{ fontSize: '16px' }}>{ICONS.ok}</div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Data Visualization</div>
            <div className="setting-label-desc">Charts and interactive dashboards</div>
          </div>
          <div style={{ fontSize: '16px' }}>{ICONS.ok}</div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Data Export</div>
            <div className="setting-label-desc">CSV download with filtering</div>
          </div>
          <div style={{ fontSize: '16px' }}>{ICONS.ok}</div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Patient Anonymization</div>
            <div className="setting-label-desc">Privacy-preserving region mapping</div>
          </div>
          <div style={{ fontSize: '16px' }}>{ICONS.ok}</div>
        </div>
      </div>

      {/* Data & Privacy */}
      <div className="settings-section">
        <div className="settings-title">{ICONS.lock} Data & Privacy</div>

        <div style={{ padding: 'var(--spacing-md)', backgroundColor: 'var(--color-surface-2)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--spacing-md)' }}>
          <div style={{ fontSize: '13px', lineHeight: '1.6' }}>
            <strong>Privacy Notice:</strong> Patient coordinates are automatically anonymized and converted to nearest clinic region. No GPS coordinates are stored in the database. All data is encrypted in transit and at rest.
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Data Retention</div>
            <div className="setting-label-desc">Records kept indefinitely for epidemiological analysis</div>
          </div>
          <div style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
            Indefinite
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Encryption</div>
            <div className="setting-label-desc">Data protection in transit</div>
          </div>
          <div style={{ fontSize: '14px', color: 'var(--color-ok)' }}>
            HTTPS/TLS
          </div>
        </div>
      </div>

      {/* Support & Links */}
      <div className="settings-section">
        <div className="settings-title">{ICONS.info} Support</div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Documentation</div>
            <div className="setting-label-desc">User guide and API reference</div>
          </div>
          <a href="#" style={{ color: 'var(--color-accent)', textDecoration: 'none', fontWeight: '500' }}>
            View Docs {ICONS.next}
          </a>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Report Issue</div>
            <div className="setting-label-desc">Submit bug reports or feature requests</div>
          </div>
          <a href="#" style={{ color: 'var(--color-accent)', textDecoration: 'none', fontWeight: '500' }}>
            Report {ICONS.next}
          </a>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <div className="setting-label-text">Health Authority</div>
            <div className="setting-label-desc">Contact information</div>
          </div>
          <div style={{ fontSize: '13px' }}>
            <div>Hurungwe District Health Office</div>
            <div style={{ color: 'var(--color-text-muted)' }}>Zimbabwe Health Services</div>
          </div>
        </div>
      </div>

      {/* Account & Logout */}
      <div className="settings-section" style={{ borderColor: 'var(--color-critical)' }}>
        <div className="settings-title" style={{ color: 'var(--color-critical)' }}>
          {ICONS.logout} Account
        </div>

        <div style={{ padding: 'var(--spacing-md)', backgroundColor: 'rgba(226, 75, 74, 0.1)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--spacing-md)' }}>
          <div style={{ fontSize: '13px', lineHeight: '1.6', color: 'var(--color-critical)' }}>
            <strong>Logout:</strong> You will be returned to the login screen. Your session will be terminated.
          </div>
        </div>

        <button
          className="btn btn-danger btn-block"
          onClick={handleLogout}
        >
          {ICONS.logout} Logout
        </button>
      </div>

      {/* Footer */}
      <div style={{
        textAlign: 'center',
        padding: 'var(--spacing-xl)',
        color: 'var(--color-text-muted)',
        fontSize: '12px'
      }}>
        <div style={{ marginBottom: 'var(--spacing-md)' }}>
          {ICONS.app} Rural Health AI Surveillance Module
        </div>
        <div>
          2026 Hurungwe District Health Authority. All rights reserved.
        </div>
        <div style={{ marginTop: 'var(--spacing-md)', opacity: 0.7 }}>
          Designed for epidemiological surveillance and outbreak detection
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;

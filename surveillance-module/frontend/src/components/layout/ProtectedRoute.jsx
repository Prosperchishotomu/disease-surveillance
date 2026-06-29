/**
 * Protected Route Component
 * Wraps pages and requires authentication
 */

import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { ICONS } from '../../constants/icons';

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: 'var(--color-bg)',
        color: 'var(--color-text-muted)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>{ICONS.spin}</div>
          <div>Loading...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (requiredRole && user && user.role !== requiredRole) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: 'var(--color-bg)',
        color: 'var(--color-critical)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>{ICONS.critical}</div>
          <div>Access Denied</div>
          <div style={{ fontSize: '13px', marginTop: '8px', color: 'var(--color-text-muted)' }}>
            Your role ({user.role}) does not have access to this page
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;

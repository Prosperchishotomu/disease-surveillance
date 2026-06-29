/**
 * Toast Component
 * Displays temporary notifications
 */

import React, { useEffect } from 'react';
import { ICONS } from '../../constants/icons';

const Toast = ({
  message = '',
  type = 'info',
  duration = 4000,
  onClose = null,
  action = null
}) => {
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        if (onClose) {
          onClose();
        }
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);

  const typeClass = `alert-${type}`;
  const iconMap = {
    critical: ICONS.critical,
    warning: ICONS.warning,
    ok: ICONS.ok,
    info: ICONS.info
  };

  return (
    <div
      className={`alert ${typeClass}`}
      style={{
        position: 'fixed',
        bottom: 'var(--spacing-lg)',
        right: 'var(--spacing-lg)',
        maxWidth: '400px',
        animation: 'slide-in-left 0.3s ease',
        zIndex: 9999,
        boxShadow: 'var(--shadow-lg)'
      }}
    >
      <div className="alert-icon">{iconMap[type] || ICONS.info}</div>
      <div className="alert-content" style={{ flex: 1 }}>
        <div className="alert-message">{message}</div>
        {action && <div style={{ marginTop: '8px' }}>{action}</div>}
      </div>
      <button
        onClick={onClose}
        style={{
          background: 'none',
          border: 'none',
          color: 'inherit',
          cursor: 'pointer',
          fontSize: '18px',
          padding: '0 8px',
          flexShrink: 0
        }}
      >
        {ICONS.close}
      </button>
    </div>
  );
};

export default Toast;

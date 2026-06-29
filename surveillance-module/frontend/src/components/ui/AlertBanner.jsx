/**
 * Alert Banner Component
 * Displays CRITICAL/WARNING/OK/INFO alerts
 */

import React from 'react';
import { ICONS } from '../../constants/icons';

const AlertBanner = ({
  level = 'info',
  title = '',
  message = '',
  onClose = null,
  isDismissible = true,
  action = null
}) => {
  const [isVisible, setIsVisible] = React.useState(true);

  if (!isVisible) {
    return null;
  }

  const levelClass = `alert-${level}`;
  const iconMap = {
    critical: ICONS.critical,
    warning: ICONS.warning,
    ok: ICONS.ok,
    info: ICONS.info
  };

  const handleClose = () => {
    setIsVisible(false);
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className={`alert ${levelClass}`}>
      <div className="alert-icon">{iconMap[level] || ICONS.info}</div>
      <div className="alert-content" style={{ flex: 1 }}>
        {title && <div className="alert-title">{title}</div>}
        {message && <div className="alert-message">{message}</div>}
        {action && (
          <div style={{ marginTop: '8px' }}>
            {action}
          </div>
        )}
      </div>
      {isDismissible && (
        <button
          onClick={handleClose}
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
      )}
    </div>
  );
};

export default AlertBanner;

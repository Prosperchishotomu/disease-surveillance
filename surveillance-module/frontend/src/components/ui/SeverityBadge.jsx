/**
 * Severity Badge Component
 * Displays severity level (Low, Medium, High)
 */

import React from 'react';
import { ICONS } from '../../constants/icons';

const SeverityBadge = ({
  severity = 'Low',
  showIcon = true
}) => {
  const severityLower = severity.toLowerCase();

  const badgeMap = {
    low: {
      className: 'badge-ok',
      icon: ICONS.low,
      label: 'Low'
    },
    medium: {
      className: 'badge-warning',
      icon: ICONS.medium,
      label: 'Medium'
    },
    high: {
      className: 'badge-critical',
      icon: ICONS.high,
      label: 'High'
    }
  };

  const badge = badgeMap[severityLower] || badgeMap.low;

  return (
    <div className={`badge ${badge.className}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
      {showIcon && <span>{badge.icon}</span>}
      <span>{badge.label}</span>
    </div>
  );
};

export default SeverityBadge;

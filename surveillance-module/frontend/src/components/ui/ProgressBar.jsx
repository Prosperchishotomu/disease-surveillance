/**
 * Progress Bar Component
 * Displays progress with optional label and percentage
 */

import React from 'react';

const ProgressBar = ({
  value = 0,
  max = 100,
  label = null,
  showPercent = true,
  variant = 'primary',
  animated = false,
  size = 'medium'
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  const variantClass = `progress-bar ${variant === 'warning' ? 'warning' : variant === 'critical' ? 'critical' : ''}`;
  const sizeStyle = size === 'small' ? { height: '4px' } : size === 'large' ? { height: '12px' } : {};

  return (
    <div style={{ width: '100%' }}>
      {label && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--spacing-xs)',
          fontSize: '13px'
        }}>
          <span style={{ color: 'var(--color-text-muted)', fontWeight: '500' }}>
            {label}
          </span>
          {showPercent && (
            <span style={{
              color: 'var(--color-text-primary)',
              fontFamily: 'var(--font-mono)',
              fontWeight: '600'
            }}>
              {Math.round(percentage)}%
            </span>
          )}
        </div>
      )}
      <div className="progress" style={sizeStyle}>
        <div
          className={variantClass}
          style={{
            width: `${percentage}%`,
            transition: animated ? 'width 0.3s ease' : 'none'
          }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;

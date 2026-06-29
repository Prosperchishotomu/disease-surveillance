/**
 * Metric Card Component
 * Displays a key metric with value, label, and trend indicator
 */

import React from 'react';
import { ICONS } from '../../constants/icons';

const MetricCard = ({
  label = '',
  value = '—',
  unit = '',
  subtext = '',
  trend = null,
  trendValue = null,
  icon = null,
  onClick = null,
  isLoading = false,
  color = 'accent'
}) => {
  const colorClass = `text-${color}`;

  const trendIcon = trend === 'up' ? ICONS.up : trend === 'down' ? ICONS.down : ICONS.stable;

  return (
    <div
      className="card"
      onClick={onClick}
      style={{
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative'
      }}
    >
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 'var(--spacing-md)'
      }}>
        <div style={{ flex: 1 }}>
          <div style={{
            fontSize: '12px',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            color: 'var(--color-text-muted)',
            marginBottom: 'var(--spacing-xs)'
          }}>
            {label}
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 'var(--spacing-sm)'
          }}>
            <div style={{
              fontSize: '28px',
              fontWeight: '700',
              fontFamily: 'var(--font-mono)'
            }} className={colorClass}>
              {isLoading ? <span className="animate-spin">{ICONS.spin}</span> : value}
            </div>
            {unit && (
              <div style={{
                fontSize: '14px',
                color: 'var(--color-text-muted)',
                marginBottom: '4px'
              }}>
                {unit}
              </div>
            )}
          </div>
          {subtext && (
            <div style={{
              fontSize: '12px',
              color: 'var(--color-text-muted)',
              marginTop: 'var(--spacing-xs)'
            }}>
              {subtext}
            </div>
          )}
        </div>
        {icon && (
          <div style={{
            fontSize: '32px',
            opacity: 0.3
          }}>
            {icon}
          </div>
        )}
      </div>
      {trend && trendValue !== null && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-xs)',
          fontSize: '12px',
          color: trend === 'up' ? 'var(--color-ok)' : trend === 'down' ? 'var(--color-critical)' : 'var(--color-text-muted)'
        }}>
          <span>{trendIcon}</span>
          <span>{Math.abs(trendValue)}% {trend === 'up' ? 'increase' : trend === 'down' ? 'decrease' : 'change'}</span>
        </div>
      )}
    </div>
  );
};

export default MetricCard;

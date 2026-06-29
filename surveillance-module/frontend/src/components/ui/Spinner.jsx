/**
 * Spinner Component
 * Animated loading indicator
 */

import React from 'react';

const Spinner = ({
  size = 'medium',
  label = null,
  fullPage = false
}) => {
  const sizeClass = size === 'small' ? 'spinner' : size === 'large' ? 'spinner spinner-lg' : 'spinner';

  if (fullPage) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'var(--color-bg)',
        zIndex: 9999
      }}>
        <div className={sizeClass} style={{ marginBottom: label ? 'var(--spacing-md)' : 0 }} />
        {label && (
          <div style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>
            {label}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      gap: label ? 'var(--spacing-md)' : 0
    }}>
      <div className={sizeClass} />
      {label && (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>
          {label}
        </div>
      )}
    </div>
  );
};

export default Spinner;

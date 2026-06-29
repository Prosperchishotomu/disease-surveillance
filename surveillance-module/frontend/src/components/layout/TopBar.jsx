/**
 * TopBar Layout Component
 */

import React, { useState, useEffect } from 'react';
import { ICONS } from '../../constants/icons';
import '../../styles/layout.css';

const TopBar = ({ title, canGoBack = false, onBack = null }) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    return formatter.format(date);
  };

  const formatDate = (date) => {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    return formatter.format(date);
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="topbar-back"
          onClick={onBack}
          disabled={!canGoBack}
          title="Go back"
        >
          {ICONS.previous}
        </button>
        <h1 className="topbar-title">{title}</h1>
      </div>

      <div className="topbar-center">
        <div className="time-display">
          <span className="date">{formatDate(currentTime)}</span>
          <span className="time">{formatTime(currentTime)}</span>
        </div>
      </div>

      <div className="topbar-right">
        <div className="status-indicator">
          <span className="status-dot"></span>
          <span className="status-text">Online</span>
        </div>
      </div>
    </header>
  );
};

export default TopBar;

/**
 * Sidebar Layout Component
 */

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ICONS } from '../../constants/icons';
import '../../styles/layout.css';

const Sidebar = ({ activeRoute, onNavigate }) => {
  const { logout, user } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const allMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: ICONS.dashboard },
    { id: 'alerts', label: 'Alerts', icon: ICONS.alerts },
    { id: 'log-case', label: 'Log Case', icon: ICONS.logCase },
    { id: 'cases', label: 'Case Registry', icon: ICONS.cases },
    { id: 'regions', label: 'Regions', icon: ICONS.regions, adminOnly: true },
    { id: 'diseases', label: 'Diseases', icon: ICONS.diseases, adminOnly: true },
    { id: 'model', label: 'Model', icon: ICONS.model, adminOnly: true },
    { id: 'users', label: 'Personnel', icon: ICONS.users, adminOnly: true },
    { id: 'reports', label: 'Reports', icon: ICONS.reports, adminOnly: true },
    { id: 'settings', label: 'Settings', icon: ICONS.settings }
  ];
  const menuItems = allMenuItems.filter(item => !item.adminOnly || user?.role === 'admin');

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
      onNavigate('login');
    }
  };

  return (
    <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <span className="logo-icon">{ICONS.app}</span>
          {!isCollapsed && <span className="logo-text">Health AI</span>}
        </div>
        <button
          className="sidebar-toggle"
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? 'Expand' : 'Collapse'}
        >
          {isCollapsed ? ICONS.next : ICONS.previous}
        </button>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeRoute === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
            title={isCollapsed ? item.label : ''}
          >
            <span className="nav-icon">{item.icon}</span>
            {!isCollapsed && <span className="nav-label">{item.label}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button
          className="logout-btn"
          onClick={handleLogout}
          title={isCollapsed ? 'Logout' : ''}
        >
          <span className="logout-icon">{ICONS.logout}</span>
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

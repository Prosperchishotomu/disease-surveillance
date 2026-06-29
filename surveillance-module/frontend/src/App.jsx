/**
 * Main App Component
 * Client-side routing and layout management
 */

import React, { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import Sidebar from './components/layout/Sidebar';
import TopBar from './components/layout/TopBar';
import { ICONS } from './constants/icons';

import LandingPage from './pages/LandingPage';
import AlertsPage from './pages/AlertsPage';
import DashboardPage from './pages/DashboardPage';
import CaseLogPage from './pages/CaseLogPage';
import LogCasePage from './pages/LogCasePage';
import RegionsPage from './pages/RegionsPage';
import DiseasesPage from './pages/DiseasesPage';
import ModelPage from './pages/ModelPage';
import SettingsPage from './pages/SettingsPage';
import AdminDashboard from './pages/AdminDashboard';
import UserDashboard from './pages/UserDashboard';
import UsersPage from './pages/UsersPage';
import ReportsPage from './pages/ReportsPage';

import './styles/layout.css';

const routeToPath = {
  landing: '/',
  dashboard: '/dashboard',
  alerts: '/dashboard/alerts',
  'log-case': '/log-case',
  cases: '/cases',
  regions: '/regions',
  diseases: '/diseases',
  model: '/model',
  users: '/users',
  reports: '/reports',
  settings: '/settings'
};

const pathToRoute = Object.fromEntries(
  Object.entries(routeToPath).map(([route, path]) => [path, route])
);

const getRouteFromLocation = () => {
  const path = window.location.pathname;
  if (path === '/' || path === '') return 'landing';
  const route = pathToRoute[path];
  return route ? route : 'dashboard';
};

const App = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [currentRoute, setCurrentRoute] = useState(getRouteFromLocation);
  const [routeHistory, setRouteHistory] = useState([]);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(getRouteFromLocation());
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (isLoading) return;
  }, [currentRoute, isAuthenticated, isLoading]);

  const handleNavigate = (route, options = {}) => {
    if (route === currentRoute) return;
    setRouteHistory(prev => [...prev, currentRoute].slice(-12));
    setCurrentRoute(route);
    const path = routeToPath[route] || '/dashboard';
    if (!options.replace && window.location.pathname !== path) {
      window.history.pushState({ route }, '', path);
    } else if (options.replace) {
      window.history.replaceState({ route }, '', path);
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    }

    setRouteHistory(prev => {
      const next = [...prev];
      const previous = next.pop();
      if (previous) {
        setCurrentRoute(previous);
      }
      return next;
    });
  };

  const getPageTitle = () => {
    const titles = {
      dashboard: `Surveillance Dashboard`,
      alerts: `Alerts`,
      'log-case': `Log New Case`,
      cases: `Case Registry`,
      regions: `Regional Analysis`,
      diseases: `Disease Analytics`,
      model: `Model`,
      users: `Personnel Registry`,
      reports: `Reports Generator`,
      settings: `Settings`
    };
    return titles[currentRoute] || 'Surveillance Module';
  };

  const renderPage = () => {
    switch (currentRoute) {
      case 'landing':
        return <LandingPage onNavigateToDashboard={() => handleNavigate('dashboard')} />;
      case 'alerts':
        return (
          <ProtectedRoute>
            <AlertsPage onNavigate={handleNavigate} />
          </ProtectedRoute>
        );
      case 'dashboard':
        return (
          <ProtectedRoute>
            {user?.role === 'admin' ? (
              <AdminDashboard />
            ) : (
              <UserDashboard userId={user?.id || 'chw-default'} />
            )}
          </ProtectedRoute>
        );
      case 'log-case':
        return (
          <ProtectedRoute>
            <LogCasePage onNavigate={handleNavigate} />
          </ProtectedRoute>
        );
      case 'cases':
        return (
          <ProtectedRoute>
            <CaseLogPage onNavigate={handleNavigate} />
          </ProtectedRoute>
        );
      case 'regions':
        return (
          <ProtectedRoute requiredRole="admin">
            <RegionsPage />
          </ProtectedRoute>
        );
      case 'diseases':
        return (
          <ProtectedRoute requiredRole="admin">
            <DiseasesPage />
          </ProtectedRoute>
        );
      case 'model':
        return (
          <ProtectedRoute requiredRole="admin">
            <ModelPage />
          </ProtectedRoute>
        );
      case 'users':
        return (
          <ProtectedRoute requiredRole="admin">
            <UsersPage />
          </ProtectedRoute>
        );
      case 'reports':
        return (
          <ProtectedRoute requiredRole="admin">
            <ReportsPage />
          </ProtectedRoute>
        );
      case 'settings':
        return (
          <ProtectedRoute>
            <SettingsPage onNavigate={handleNavigate} />
          </ProtectedRoute>
        );
      default:
        return (
          <ProtectedRoute>
            {user?.role === 'admin' ? (
              <AdminDashboard />
            ) : (
              <UserDashboard userId={user?.id || 'chw-default'} />
            )}
          </ProtectedRoute>
        );
    }
  };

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
          <div>Initializing...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage onNavigateToDashboard={() => handleNavigate('dashboard')} />;
  }

  return (
    <div className="app-layout">
      <Sidebar activeRoute={currentRoute} onNavigate={handleNavigate} />
      <TopBar
        title={<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>{ICONS[currentRoute] || ICONS.dashboard} {getPageTitle()}</div>}
        canGoBack={routeHistory.length > 0}
        onBack={handleBack}
      />
      <main className="main-content">
        <div className="content-wrapper">
          <div className="page">
            {renderPage()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;

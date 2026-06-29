/**
 * Navigation Context
 * Manages route history and enables seamless back/forth navigation
 */

import React, { createContext, useState, useCallback, useContext } from 'react';

export const NavigationContext = createContext();

/**
 * Navigation Provider Component
 * Wraps the app to provide navigation context
 */
export const NavigationProvider = ({ children }) => {
  const [currentRoute, setCurrentRoute] = useState('dashboard');
  const [routeHistory, setRouteHistory] = useState([]);
  const [routeParams, setRouteParams] = useState({});

  /**
   * Navigate to a route and push current route to history
   */
  const navigate = useCallback((route, params = {}) => {
    setRouteHistory(prev => {
      // Keep only last 12 routes for memory efficiency
      const newHistory = [...prev.slice(-11), currentRoute];
      return newHistory;
    });
    setCurrentRoute(route);
    setRouteParams(params);
    
    // Log navigation for debugging
    console.log(`📍 Navigated to: ${route}`, params);
  }, [currentRoute]);

  /**
   * Go back to previous route
   */
  const goBack = useCallback(() => {
    if (routeHistory.length > 0) {
      const previous = routeHistory[routeHistory.length - 1];
      setCurrentRoute(previous);
      setRouteHistory(prev => prev.slice(0, -1));
      
      console.log(`⬅️  Went back to: ${previous}`);
    } else {
      console.warn('⚠️  Cannot go back - no history');
    }
  }, [routeHistory]);

  /**
   * Check if can go back
   */
  const canGoBack = routeHistory.length > 0;

  /**
   * Get current route params
   */
  const getParams = useCallback(() => routeParams, [routeParams]);

  /**
   * Clear history (useful on logout)
   */
  const clearHistory = useCallback(() => {
    setRouteHistory([]);
    setCurrentRoute('dashboard');
    setRouteParams({});
    console.log('🗑️  Navigation history cleared');
  }, []);

  /**
   * Go to a specific route and clear history after
   */
  const reset = useCallback((route = 'dashboard', params = {}) => {
    setCurrentRoute(route);
    setRouteHistory([]);
    setRouteParams(params);
    console.log(`🔄 Reset to: ${route}`);
  }, []);

  const value = {
    currentRoute,
    routeHistory,
    routeParams,
    navigate,
    goBack,
    canGoBack,
    getParams,
    clearHistory,
    reset,
  };

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
};

/**
 * Hook to use navigation context
 */
export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error(
      'useNavigation must be used within a NavigationProvider'
    );
  }
  return context;
};

export default NavigationContext;

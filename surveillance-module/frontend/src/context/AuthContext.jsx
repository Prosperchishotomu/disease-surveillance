/**
 * Authentication Context
 * Session-based authentication with passcode
 */

import React, { createContext, useState, useCallback, useEffect } from 'react';
import apiClient from '../api/client';
import { sessionToUser } from './authSession';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);


  const SESSION_KEY = 'rural_health_ai_session';

  // Initialize authentication from localStorage
  useEffect(() => {
    const storedSession = localStorage.getItem(SESSION_KEY);
    if (storedSession) {
      try {
        const session = JSON.parse(storedSession);
        const sessionAge = Date.now() - new Date(session.sessionStarted).getTime();
        const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

        if (session.authenticated && sessionAge < TWELVE_HOURS_MS) {
          setIsAuthenticated(true);
          setUser(sessionToUser(session));
        } else {
          // Session expired
          localStorage.removeItem(SESSION_KEY);
          setIsAuthenticated(false);
          setUser(null);
        }
      } catch (e) {
        console.error('Error restoring session:', e);
        localStorage.removeItem(SESSION_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (credential) => {
    setError(null);

    if (!credential || credential.trim() === '') {
      const message = 'Password or passcode is required';
      setError(message);
      return { success: false, message };
    }

    try {
      const response = await apiClient.login(credential.trim());
      const session = {
        authenticated: true,
        role: response.role,
        credentialType: response.credentialType,
        user: response.user,
        sessionStarted: new Date().toISOString(),
        id: `session_${Date.now()}`
      };

      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      setIsAuthenticated(true);
      setUser(sessionToUser(session));

      return { success: true, role: response.role };
    } catch (err) {
      const message = err.data?.message || err.message || 'Login failed. Please try again.';
      setError(message);
      return { success: false, message };
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setIsAuthenticated(false);
    setUser(null);
    setError(null);
  }, []);

  const value = {
    isAuthenticated,
    isLoading,
    user,
    error,
    login,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;

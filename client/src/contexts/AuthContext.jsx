/**
 * AuthContext
 *
 * React Context for authentication state management:
 * - Session persistence via localStorage
 * - Login/logout methods
 * - Token refresh on expiry
 * - JWT validation
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken, removeToken } from '../api/client';

const AuthContext = createContext(null);

/**
 * AuthProvider component
 * Wraps the app and provides auth state to all children
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Check if user is authenticated and load user data
   */
  const loadUser = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await api.get('/auth/me');
      setUser(response.data.user);
    } catch (err) {
      console.error('Failed to load user:', err);
      removeToken();
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Initialize auth state on mount
   */
  useEffect(() => {
    loadUser();
  }, [loadUser]);

  /**
   * Handle logout event from token expiry
   */
  useEffect(() => {
    const handleLogout = () => {
      setUser(null);
      removeToken();
    };

    window.addEventListener('auth:logout', handleLogout);
    return () => window.removeEventListener('auth:logout', handleLogout);
  }, []);

  /**
   * Handle login event from OAuth callback
   */
  useEffect(() => {
    const handleLogin = (event) => {
      const { user: userData, token } = event.detail || {};
      if (token) {
        setToken(token);
        if (userData) {
          setUser(userData);
        } else {
          loadUser();
        }
      }
    };

    window.addEventListener('auth:login', handleLogin);
    return () => window.removeEventListener('auth:login', handleLogin);
  }, [loadUser]);

  /**
   * Login with Google OAuth
   * Redirects to Google OAuth endpoint
   */
  const login = useCallback(() => {
    window.location.href = '/api/auth/google';
  }, []);

  /**
   * Exchange OAuth code for JWT token
   * Called by AuthCallback page after Google OAuth redirect
   */
  const exchangeCode = useCallback(async (code) => {
    try {
      const response = await api.post('/auth/exchange', { code });
      const { token, user: userData } = response.data;

      setToken(token);
      setUser(userData);
      setError(null);

      return { success: true };
    } catch (err) {
      console.error('Token exchange failed:', err);
      setError(err.response?.data?.error || 'Login failed');
      return { success: false, error: err.response?.data?.error };
    }
  }, []);

  /**
   * Logout user
   * Clears token and user data
   */
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      removeToken();
      setUser(null);
      localStorage.removeItem('authToken');
    }
  }, []);

  /**
   * Refresh JWT token (if needed)
   */
  const refreshToken = useCallback(async () => {
    try {
      const response = await api.get('/auth/me');
      return response.data.user;
    } catch (err) {
      removeToken();
      setUser(null);
      return null;
    }
  }, []);

  const value = {
    user,
    loading,
    error,
    login,
    logout,
    exchangeCode,
    refreshToken,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to use auth context
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export default AuthContext;
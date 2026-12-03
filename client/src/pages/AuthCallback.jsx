/**
 * AuthCallback Page
 *
 * OAuth callback handler:
 * - Parses code and state from URL
 * - Calls POST /api/auth/exchange with code and state
 * - Stores JWT in localStorage
 * - Redirects to dashboard on success
 * - Handles errors gracefully
 *
 * React StrictMode safe - only executes once on mount
 */

import React, { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../api/client';

export default function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent double execution in StrictMode
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const handleCallback = async () => {
      const params = new URLSearchParams(location.search);
      const code = params.get('code');
      const state = params.get('state');
      const error = params.get('error');

      // Handle OAuth error from Google
      if (error) {
        const errorMessage = params.get('error_description') || 'Authentication failed';
        navigate(`/login?error=${encodeURIComponent(errorMessage)}`, { replace: true });
        return;
      }

      // Handle missing code
      if (!code) {
        navigate('/login?error=Missing%20authorization%20code', { replace: true });
        return;
      }

      try {
        // Exchange authorization code for JWT token
        const response = await api.post('/auth/exchange', { code, state });
        const { token } = response.data;

        if (token) {
          localStorage.setItem('authToken', token);
          // Clear the auth callback URL to clean up the URL
          window.history.replaceState({}, document.title, '/');
          navigate('/dashboard', { replace: true });
        } else {
          navigate('/login?error=No%20token%20received', { replace: true });
        }
      } catch (err) {
        console.error('Token exchange failed:', err);
        const errorMessage = err.response?.data?.error || 'Login failed. Please try again.';
        navigate(`/login?error=${encodeURIComponent(errorMessage)}`, { replace: true });
      }
    };

    handleCallback();
  }, [location.search, navigate]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full space-y-8 p-4 text-center">
        <div>
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-500 mx-auto"></div>
          <h3 className="mt-4 text-lg font-medium text-gray-900">
            Completing authentication...
          </h3>
          <p className="mt-2 text-sm text-gray-600">
            Please wait while we verify your account.
          </p>
        </div>
      </div>
    </div>
  );
}
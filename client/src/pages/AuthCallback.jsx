/**
 * AuthCallback Page
 *
 * OAuth callback handler:
 * - Reads one-time authorization code from URL query parameter
 * - Calls POST /api/auth/exchange to get JWT
 * - Stores JWT in localStorage
 * - Updates auth context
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
      const error = params.get('error');

      // Handle OAuth error
      if (error) {
        const errorMessage = params.get('error_description') || 'Authentication failed';
        window.location.href = `/login?error=${encodeURIComponent(errorMessage)}`;
        return;
      }

      // Handle missing code
      if (!code) {
        window.location.href = '/login?error=Missing%20authorization%20code';
        return;
      }

      try {
        // Exchange one-time code for JWT
        const response = await api.post('/auth/exchange', { code });
        const { token, user } = response.data;

        if (token) {
          // Store JWT in localStorage
          localStorage.setItem('authToken', token);

          // Update auth context via custom event
          window.dispatchEvent(new CustomEvent('auth:login', {
            detail: {
              user: {
                userId: user.userId || user?.id,
                email: user?.email,
                name: user?.name
              },
              token
            }
          }));

          // Redirect to dashboard
          navigate('/dashboard', { replace: true });
        } else {
          window.location.href = '/login?error=No%20token%20received';
        }
      } catch (err) {
        console.error('Token exchange failed:', err);
        const errorMessage = err.response?.data?.error || 'Login failed. Please try again.';
        window.location.href = `/login?error=${encodeURIComponent(errorMessage)}`;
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
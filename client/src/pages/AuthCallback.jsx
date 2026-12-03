/**
 * AuthCallback Page
 *
 * OAuth callback handler:
 * - Parses code and state from URL
 * - Exchanges code for JWT token
 * - Stores JWT in localStorage
 * - Redirects to dashboard on success
 * - Handles errors gracefully
 *
 * React StrictMode safe - only executes once on mount
 */

import React, { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const { exchangeCode, user } = useAuth();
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

      // Exchange code for JWT token
      const result = await exchangeCode(code);

      if (result.success) {
        // Add a small delay to ensure localStorage is synced
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 100);
      } else {
        navigate(`/login?error=${encodeURIComponent(result.error || 'Login failed')}`, { replace: true });
      }
    };

    handleCallback();
  }, [location.search, exchangeCode, navigate]);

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
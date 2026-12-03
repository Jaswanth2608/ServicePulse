/**
 * AuthCallback Page
 *
 * OAuth callback handler:
 * - Reads token from URL fragment (#token=xxx)
 * - Stores JWT in localStorage
 * - Updates auth context
 * - Redirects to dashboard on success
 * - Handles errors gracefully
 *
 * When Google redirects back, the token is in the URL fragment (not query params)
 * because fragments are never sent to the server.
 *
 * React StrictMode safe - only executes once on mount
 */

import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AuthCallback() {
  const navigate = useNavigate();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent double execution in StrictMode
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const handleCallback = () => {
      // Parse token from URL fragment
      const hash = window.location.hash.substring(1); // Remove #
      const params = new URLSearchParams(hash);

      const token = params.get('token');
      const error = params.get('error');

      // Handle OAuth error
      if (error || !token) {
        const errorMessage = error || 'Authentication failed - no token received';
        window.location.href = `/login?error=${encodeURIComponent(errorMessage)}`;
        return;
      }

      // Store the JWT token
      localStorage.setItem('authToken', token);

      // Update auth context via custom event
      window.dispatchEvent(new CustomEvent('auth:login', {
        detail: {
          user: {
            userId: params.get('userId'),
            email: decodeURIComponent(params.get('email') || ''),
            name: decodeURIComponent(params.get('name') || '')
          },
          token
        }
      }));

      // Clear the URL fragment by navigating to clean URL
      window.history.replaceState({}, document.title, window.location.pathname);

      // Redirect to dashboard
      navigate('/dashboard', { replace: true });
    };

    handleCallback();
  }, [navigate]);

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
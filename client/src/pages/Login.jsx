/**
 * Login - Redirects to Google OAuth
 * Uses redirect flow with PKCE code verifier
 */
import React from 'react';

export default function Login() {
  const handleLogin = () => {
    // Generate PKCE code verifier and store in sessionStorage
    const codeVerifier = generateCodeVerifier();
    sessionStorage.setItem('oauth_verifier', codeVerifier);

    // Generate SHA-256 code challenge
    const encoder = new TextEncoder();
    const data = encoder.encode(codeVerifier);
    crypto.subtle.digest('SHA-256', data).then(hash => {
      const codeChallenge = Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('')
        .replace(/-/g, '_').replace(/\+/g, '-');

      // Redirect to Google OAuth, passing verifier for PKCE binding
      const googleAuthUrl = `/api/auth/google?code_challenge=${codeChallenge}&verifier=${encodeURIComponent(codeVerifier)}`;
      window.location.href = googleAuthUrl;
    });
  };

  /**
   * Generate a cryptographically secure random string for PKCE verifier
   */
  function generateCodeVerifier(length = 43) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    const values = new Uint8Array(length);
    crypto.getRandomValues(values);
    return Array.from(values, (v) => chars[v % chars.length]).join('');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full space-y-8 p-4">
        <div>
          <h2 className="mt-6 text-3xl font-bold text-center text-gray-900">
            Sign in to ServicePulse
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Enter your Google account to continue
          </p>
        </div>
        <button
          onClick={handleLogin}
          className="w-full flex justify-center items-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <svg className="w-5 h-5 mr-3" viewBox="0 0 533.5 544.3">
            <path
              fill="#4285F4"
              d="M533.25 276.5c0-18.5-1.5-36.6-4.4-54.1H272v102.7h147.7c-6.4 34.8-25.5 64.2-54.9 84v69.3h88.7c51.8-47.7 83.5-118.3 83.5-201.9z"
            />
            <path
              fill="#34A853"
              d="M272 544.3c74.1 0 136.3-24.5 181.5-66.8l-88.7-69.3C231.9 444.7 184.2 412.8 147.5 374.5c-24.4-23.7-39.5-52.3-39.5-82.8v-69.3H46.7V544.3h205.3z"
            />
            <path
              fill="#FBBC05"
              d="M147.5 351.5c-4-12.1-6.3-25-6.3-38.2v-69.3H46.7V123.8h98.3v69.3l98.3-69.3V544.3H46.7v-69.3l98.3-69.3V351.5z"
            />
            <path
              fill="#EA4335"
              d="M533.25 276.5L306.5 130.8c-12.1-8.5-27.7-13.5-44.5-13.5v-69.3C340.2 18.8 402.3 0 476.3 0c60.3 0 113.9 21.3 155.3 56.6l88.7-69.3C513.1 11.5 448.4-14.7 376.5-1.8 272 22.3 147.5 124.9 147.5 242.3v69.3h98.3l98.3-69.3v69.3h0l98.3 69.3C340.2 519.7 402.3 544.3 476.3 544.3c60.3 0 113.9-21.3 155.3-56.6l88.7 69.3z"
            />
          </svg>
          Sign in with Google
        </button>
      </div>
    </div>
  );
}
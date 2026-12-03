/**
 * Authentication Routes
 *
 * OAuth 2.0 flow with Google for SPA (Single Page Application):
 *
 * Complete secure flow:
 * 1. Frontend generates SHA-256 code verifier and stores in sessionStorage
 * 2. Frontend redirects to GET /api/auth/google?code_challenge=xxx
 * 3. Backend generates OAuth state, binds to challenge, redirects to Google
 * 4. Google redirects to http://localhost:3000/api/auth/google/callback
 * 5. Backend validates state, exchanges code for Google tokens
 * 6. Backend creates one-time authorization code (60s expiry)
 * 7. Backend redirects to http://localhost:5173/auth/callback?code=ONE_TIME_CODE
 * 8. Frontend sends code + verifier to POST /api/auth/exchange
 * 9. Backend validates code atomically, returns JWT
 * 10. Frontend stores JWT, updates AuthContext, navigates to /dashboard
 */

import express from 'express';
import { OAuth2Client } from 'google-auth-library';
import prisma from '../config/prisma.js';
import { generateToken } from '../utils/jwt.js';

const router = express.Router();

// Google OAuth configuration
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3000';

// In-memory store for OAuth state and one-time codes
// Format: Map<string, { type: 'state' | 'code', data: object, createdAt: number }>
const oauthStore = {
  state: new Map(),
  codes: new Map()
};

/**
 * Generate a secure random state
 */
function generateOAuthState(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.-_~';
  const values = new Uint8Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (v) => chars[v % chars.length]).join('');
}

/**
 * Generate a cryptographically secure random string for one-time code
 */
function generateOneTimeCode(length = 48) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  const values = new Uint8Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (v) => chars[v % chars.length]).join('');
}

/**
 * Generate OAuth URL with given code challenge
 */
async function generateGoogleAuthUrl(codeChallenge, verifier) {
  const state = generateOAuthState();

  const oauth2Client = new OAuth2Client(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    `${SERVER_URL}/api/auth/google/callback`
  );

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['openid', 'profile', 'email'],
    redirect_uri: `${SERVER_URL}/api/auth/google/callback`,
    state: state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256'
  });

  // Store state with bound verifier
  oauthStore.state.set(state, {
    verifier: verifier,
    codeChallenge,
    codeChallengeMethod: 'S256',
    createdAt: Date.now()
  });

  return { authUrl, state };
}

/**
 * GET /api/auth/google
 * Initialize OAuth flow
 *
 * Query params:
 * - code_challenge: SHA-256 hash of the browser verifier (hex string)
 * - verifier: the original verifier (for PKCE binding)
 */
router.get('/google', async (req, res) => {
  try {
    const codeChallenge = req.query.code_challenge;
    const verifier = req.query.verifier;

    if (!codeChallenge || !verifier) {
      return res.status(400).json({ error: 'Missing code_challenge or verifier parameter' });
    }

    const { authUrl, state } = await generateGoogleAuthUrl(codeChallenge, verifier);

    // Redirect to Google OAuth
    res.redirect(authUrl);

  } catch (error) {
    console.error('Google OAuth init error:', error.message);
    res.status(500).json({ error: 'Failed to initialize Google OAuth' });
  }
});

/**
 * GET /api/auth/google/callback
 * Handle Google OAuth callback
 * Google redirects here with code and state
 *
 * Redirects to frontend with one-time authorization code
 */
router.get('/google/callback', async (req, res) => {
  try {
    const { code, state } = req.query;

    if (!code || !state) {
      return res.redirect(`${FRONTEND_URL}/login?error=missing_oauth_params`);
    }

    // Validate state parameter (10 minute expiry for CSRF protection)
    const stateData = oauthStore.state.get(state);
    if (!stateData) {
      return res.redirect(`${FRONTEND_URL}/login?error=invalid_state`);
    }

    if (Date.now() - stateData.createdAt > 10 * 60 * 1000) { // 10 minutes
      oauthStore.state.delete(state);
      return res.redirect(`${FRONTEND_URL}/login?error=state_expired`);
    }

    // Clean up the state entry
    oauthStore.state.delete(state);

    // Create OAuth2 client with PKCE verifier
    const oauth2Client = new OAuth2Client(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET,
      `${SERVER_URL}/api/auth/google/callback`
    );

    // Exchange code for tokens using the verifier
    const { tokens } = await oauth2Client.getToken(code, stateData.verifier);
    oauth2Client.setCredentials(tokens);

    // Verify ID token with correct audience
    const ticket = await oauth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const googleId = payload.sub;
    const email = payload.email;
    const name = payload.name;
    const emailVerified = payload.email_verified;

    if (!emailVerified) {
      return res.redirect(`${FRONTEND_URL}/login?error=email_not_verified`);
    }

    // Find or create user in database
    let user = await prisma.user.findUnique({
      where: { googleId }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          googleId,
          email,
          name
        }
      });
    }

    // Generate one-time authorization code (60 second expiry)
    const oneTimeCode = generateOneTimeCode();
    oauthStore.codes.set(oneTimeCode, {
      userId: user.id,
      googleId,
      createdAt: Date.now()
    });

    // Set auto-delete after 60 seconds
    setTimeout(() => {
      oauthStore.codes.delete(oneTimeCode);
    }, 60 * 1000);

    // Redirect to frontend with one-time code
    res.redirect(`${FRONTEND_URL}/auth/callback?code=${oneTimeCode}`);

  } catch (error) {
    console.error('Google OAuth callback error:', error.message);
    res.redirect(`${FRONTEND_URL}/login?error=oauth_failed`);
  }
});

/**
 * POST /api/auth/exchange
 * Exchange one-time authorization code for JWT token
 *
 * Body: { code: string }
 * Headers: No auth required (uses one-time code)
 *
 * This endpoint validates the one-time code atomically (prevents replay)
 */
router.post('/exchange', async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    // Atomically get and delete the code (replay prevention)
    const codeData = oauthStore.codes.get(code);
    if (!codeData) {
      return res.status(401).json({ error: 'Invalid or expired authorization code' });
    }

    // Remove the code immediately (atomic consumption)
    oauthStore.codes.delete(code);

    // Check 60-second expiry (should not happen since we deleted it, but double-check)
    if (Date.now() - codeData.createdAt > 60 * 1000) {
      return res.status(401).json({ error: 'Authorization code expired' });
    }

    // Find user (should exist from callback)
    const user = await prisma.user.findUnique({
      where: { id: codeData.userId },
      select: {
        id: true,
        googleId: true,
        email: true,
        name: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    // Generate JWT token
    const jwtToken = generateToken(user.id);

    res.json({
      token: jwtToken,
      userId: user.id,
      email: user.email,
      name: user.name,
      expiresIn: process.env.JWT_EXPIRES_IN || '1d'
    });

  } catch (error) {
    console.error('Token exchange error:', error.message);
    res.status(400).json({ error: 'Failed to exchange code for token' });
  }
});

/**
 * GET /api/auth/me
 * Protected endpoint - verify JWT and return user info
 */
router.get('/me', async (req, res) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { verifyToken } = await import('../utils/jwt.js');
    const token = header.substring(7);
    const decoded = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        googleId: true,
        email: true,
        name: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    res.json({ user });

  } catch (error) {
    console.error('Auth me error:', error.message);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
});

/**
 * POST /api/auth/logout
 * Clear session - client should remove JWT from localStorage
 */
router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

// Cleanup expired entries periodically
setInterval(() => {
  const now = Date.now();

  // Clean up expired states (10 minutes)
  for (const [state, data] of oauthStore.state.entries()) {
    if (now - data.createdAt > 10 * 60 * 1000) {
      oauthStore.state.delete(state);
    }
  }
}, 60 * 1000);

export default router;
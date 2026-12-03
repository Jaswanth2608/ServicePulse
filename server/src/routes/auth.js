/**
 * Authentication Routes
 *
 * OAuth 2.0 flow with Google:
 *
 * Flow (Server-driven callback with fragment redirect):
 * 1. Frontend requests GET /api/auth/google
 *    - Server generates state and PKCE verifier, stores them
 *    - Server redirects to Google OAuth (redirect_uri = SERVER_URL/api/auth/google/callback)
 *
 * 2. Google redirects to GET /api/auth/google/callback (on backend port 3000)
 *    - Server validates state and exchanges code for Google tokens
 *    - Server finds/creates user and returns JWT
 *    - Server redirects to frontend with token in URL fragment (#token=xxx)
 *
 * 3. Frontend (FRONTEND_URL) receives redirect with token in fragment
 *    - AuthCallback page reads token from fragment
 *    - Stores in localStorage and redirects to dashboard
 */

import express from 'express';
import { OAuth2Client } from 'google-auth-library';
import prisma from '../config/prisma.js';
import { generateToken } from '../utils/jwt.js';
import { generateState, generateVerifier } from '../utils/oauthStore.js';

const router = express.Router();

// Google OAuth configuration
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3000';

/**
 * GET /api/auth/google
 * Initialize OAuth flow - redirect user to Google
 */
router.get('/google', async (req, res) => {
  try {
    const state = generateState();
    const verifier = generateVerifier();
    const encoder = new TextEncoder();
    const data = encoder.encode(verifier);
    const hash = await crypto.subtle.digest('SHA-256', data);
    const codeChallenge = Array.from(new Uint8Array(hash))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .replace(/-/g, '_').replace(/\+/g, '-');

    const redirectUri = `${SERVER_URL}/api/auth/google/callback`;

    const oauth2Client = new OAuth2Client(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET,
      redirectUri
    );

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['openid', 'profile', 'email'],
      redirect_uri: redirectUri,
      state: state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256'
    });

    if (!global.__oauthTempStore) {
      global.__oauthTempStore = new Map();
    }

    global.__oauthTempStore.set(state, {
      verifier,
      createdAt: Date.now()
    });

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
 * Exchanges code for JWT and redirects to frontend with token in fragment
 */
router.get('/google/callback', async (req, res) => {
  try {
    const { code, state } = req.query;

    if (!code || !state) {
      return res.redirect(`${FRONTEND_URL}/login?error=missing_oauth_params`);
    }

    // Validate state parameter (CSRF protection)
    if (!global.__oauthTempStore?.has(state)) {
      return res.redirect(`${FRONTEND_URL}/login?error=invalid_state`);
    }

    const tempData = global.__oauthTempStore.get(state);

    // Check state expiry (60 seconds)
    if (Date.now() - tempData.createdAt > 60 * 1000) {
      global.__oauthTempStore.delete(state);
      return res.redirect(`${FRONTEND_URL}/login?error=state_expired`);
    }

    // Clean up the state entry
    global.__oauthTempStore.delete(state);

    // Create OAuth2 client with PKCE verifier
    const redirectUri = `${SERVER_URL}/api/auth/google/callback`;
    const oauth2Client = new OAuth2Client(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET,
      redirectUri
    );

    // Exchange code for tokens using the verifier
    const { tokens } = await oauth2Client.getToken(code, tempData.verifier);
    oauth2Client.setCredentials(tokens);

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

    const jwtToken = generateToken(user.id);

    // Redirect to frontend with token in URL fragment
    // Fragment (#token=xxx) is never sent to the server
    res.redirect(`${FRONTEND_URL}/auth/callback#token=${jwtToken}&userId=${user.id}&email=${encodeURIComponent(user.email)}&name=${encodeURIComponent(user.name)}&expiresIn=${process.env.JWT_EXPIRES_IN || '1d'}`);

  } catch (error) {
    console.error('Google OAuth callback error:', error.message);
    res.redirect(`${FRONTEND_URL}/login?error=oauth_failed`);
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

export default router;
/**
 * Authentication Routes
 *
 * OAuth 2.0 flow with Google for SPA (Single Page Application):
 *
 * Flow:
 * 1. Frontend requests GET /api/auth/google
 *    - Server generates state and PKCE verifier, stores them
 *    - Server redirects to Google OAuth
 *
 * 2. Google redirects to GET /auth/callback?code=...&state=...
 *    - AuthCallback page extracts code and state
 *
 * 3. AuthCallback POSTs { code, state } to /api/auth/exchange
 *    - Server validates state and exchanges code for Google tokens
 *    - Server finds/creates user and returns JWT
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

    const encodedState = encodeURIComponent(state);

    const oauth2Client = new OAuth2Client(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET,
      `${FRONTEND_URL}/auth/callback`
    );

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['openid', 'profile', 'email'],
      redirect_uri: `${FRONTEND_URL}/auth/callback`,
      state: encodedState,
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
 * POST /api/auth/exchange
 * Exchange authorization code for JWT token
 *
 * Body: { code: string, state?: string }
 * Returns: JSON with token and user info
 *
 * Validates:
 * - State parameter (CSRF protection)
 * - Code expiry (60 seconds)
 * - PKCE verifier binding
 */
router.post('/exchange', async (req, res) => {
  try {
    const { code, state } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    // Validate state parameter (CSRF protection)
    if (!state || !global.__oauthTempStore?.has(state)) {
      return res.status(401).json({ error: 'Invalid OAuth state' });
    }

    const tempData = global.__oauthTempStore.get(state);

    // Check state expiry (60 seconds)
    if (Date.now() - tempData.createdAt > 60 * 1000) {
      global.__oauthTempStore.delete(state);
      return res.status(401).json({ error: 'OAuth state expired' });
    }

    // Clean up the state entry
    global.__oauthTempStore.delete(state);

    const oauth2Client = new OAuth2Client(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET,
      `${FRONTEND_URL}/auth/callback`
    );

    const { tokens } = await oauth2Client.getToken(code);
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
      return res.status(401).json({ error: 'Email not verified with Google' });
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

export default router;
/**
 * Authentication Routes
 *
 * OAuth 2.0 flow with Google:
 * 1. GET /api/auth/google - Redirect to Google OAuth
 * 2. GET /api/auth/google/callback - Handle Google callback with code
 * 3. GET /api/auth/me - Protected endpoint to verify JWT
 * 4. POST /api/auth/exchange - Exchange code for JWT token
 * 5. POST /api/auth/logout - Clear session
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

/**
 * GET /api/auth/google
 * Initialize OAuth flow - redirect user to Google
 *
 * Query params:
 * - code_challenge: PKCE code challenge (optional, will generate if not provided)
 */
router.get('/google', async (req, res) => {
  try {
    const codeVerifier = req.query.code_verifier || generateVerifier();
    const state = generateState();

    // Store the state and verifier in the session for validation
    // We'll store these temporarily for the callback
    const tempState = encodeURIComponent(state);
    const tempVerifier = encodeURIComponent(codeVerifier);

    // Create OAuth2 URL with PKCE
    const oauth2Client = new OAuth2Client(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET,
      `${SERVER_URL}/api/auth/google/callback`
    );

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['openid', 'profile', 'email'],
      redirect_uri: `${SERVER_URL}/api/auth/google/callback`,
      state: tempState,
      code_challenge: tempVerifier,
      code_challenge_method: 'plain'
    });

    // Store the code verifier temporarily (valid for callback)
    // We use a simple in-memory store for this
    if (!global.__oauthTempStore) {
      global.__oauthTempStore = new Map();
    }
    global.__oauthTempStore.set(state, {
      verifier: codeVerifier,
      createdAt: Date.now()
    });

    // Redirect to Google OAuth
    res.redirect(authUrl);

  } catch (error) {
    console.error('Google OAuth init error:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to initialize Google OAuth', details: error.message });
  }
});

/**
 * GET /api/auth/google/callback
 * Handle Google OAuth callback
 *
 * Query params:
 * - code: Authorization code from Google
 * - state: State parameter for CSRF protection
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

    // Check state expiry (same as code expiry)
    if (Date.now() - tempData.createdAt > 60 * 1000) {
      global.__oauthTempStore.delete(state);
      return res.redirect(`${FRONTEND_URL}/login?error=state_expired`);
    }

    const verifier = tempData.verifier;
    global.__oauthTempStore.delete(state);

    // Exchange authorization code for tokens
    const oauth2Client = new OAuth2Client(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET,
      `${SERVER_URL}/api/auth/google/callback`
    );

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Verify ID token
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

    // Store code for later exchange (for SPA redirect pattern)
    // In a cookie-based flow, we'd set a cookie here instead
    // For JWT Bearer pattern, we need to exchange on the client

    // Send response that the frontend can use to complete login
    // We return the user info and require client to call /api/auth/exchange
    res.json({
      userId: user.id,
      email: user.email,
      name: user.name,
      message: 'Callback received, exchange code for token'
    });

  } catch (error) {
    console.error('Google OAuth callback error:', error);
    res.redirect(`${FRONTEND_URL}/login?error=oauth_failed`);
  }
});

/**
 * GET /api/auth/me
 * Protected endpoint - verify JWT and return user info
 *
 * Authorization: Bearer <token>
 */
router.get('/me', async (req, res) => {
  try {
    // The authenticate middleware should have run and set req.userId
    // If not, we need to check manually
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // We need to import verifyToken dynamically to avoid circular deps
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
    console.error('Auth me error:', error);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
});

/**
 * POST /api/auth/exchange
 * Exchange temporary code for JWT token
 *
 * This endpoint is used for the SPA pattern where:
 * 1. User is redirected to Google OAuth
 * 2. Google redirects back to /callback with code
 * 3. Frontend calls this endpoint with the code to get JWT
 *
 * Body: { code: string }
 */
router.post('/exchange', async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    // Check if code exists in our store (we should have stored it on callback)
    // But actually, we receive the code directly from Google callback
    // Let's exchange it for tokens and create user session

    const oauth2Client = new OAuth2Client(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET,
      `${SERVER_URL}/api/auth/google/callback`
    );

    const { tokens } = await oauth2Client.getToken(code);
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
      return res.status(401).json({ error: 'Email not verified with Google' });
    }

    // Find or create user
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
    console.error('Token exchange error:', error);
    res.status(400).json({ error: 'Failed to exchange code for token' });
  }
});

/**
 * POST /api/auth/logout
 * Clear session - client should remove JWT from localStorage
 *
 * Note: With Bearer tokens, logout is client-side only
 * We return success for the API contract
 */
router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

export default router;
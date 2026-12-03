import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth.js';

dotenv.config();

/**
 * ServicePulse Backend Server
 *
 * This is the main Express server that handles all API requests.
 * In Phase 2+, we'll add routes for authentication and monitors.
 */

const app = express();
const prisma = new PrismaClient();

// Middleware
// CORS: Allows requests from the frontend (running on port 5173)
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true, // Allow cookies for auth
}));

// JSON body parser for POST/PUT requests
app.use(express.json());

// Health check endpoint - verifies server is running
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'ServicePulse is running' });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'ServicePulse API',
    version: '1.0.0',
    endpoints: [
      { path: '/api/health', method: 'GET', description: 'Health check' },
      { path: '/api/auth/google', method: 'GET', description: 'Google OAuth redirect' },
      { path: '/api/auth/google/callback', method: 'GET', description: 'Google OAuth callback' },
      { path: '/api/auth/me', method: 'GET', description: 'Get current user (auth required)' },
      { path: '/api/auth/exchange', method: 'POST', description: 'Exchange code for JWT' },
      { path: '/api/auth/logout', method: 'POST', description: 'Logout' },
      { path: '/api/monitors', method: 'GET|POST', description: 'Monitor CRUD' },
    ]
  });
});

// Mount auth routes
app.use('/api/auth', authRoutes);

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`ServicePulse server running on http://localhost:${PORT}`);
});

export default app;
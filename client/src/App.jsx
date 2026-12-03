import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import Dashboard from './pages/Dashboard';
import Monitors from './pages/Monitors';
import MonitorDetails from './pages/MonitorDetails';
import Incidents from './pages/Incidents';
import PublicStatus from './pages/PublicStatus';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

/**
 * Main App component - defines all routes for the ServicePulse application
 * Each Route maps a URL path to a page component
 */
function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/monitors" element={
            <ProtectedRoute>
              <Monitors />
            </ProtectedRoute>
          } />
          <Route path="/monitors/:id" element={
            <ProtectedRoute>
              <MonitorDetails />
            </ProtectedRoute>
          } />
          <Route path="/incidents" element={
            <ProtectedRoute>
              <Incidents />
            </ProtectedRoute>
          } />
          <Route path="/status/:slug" element={<PublicStatus />} />
        </Routes>
      </div>
    </AuthProvider>
  );
}

export default App;
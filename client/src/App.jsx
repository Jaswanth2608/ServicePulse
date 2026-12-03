import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Monitors from './pages/Monitors';
import MonitorDetails from './pages/MonitorDetails';
import Incidents from './pages/Incidents';
import PublicStatus from './pages/PublicStatus';

/**
 * Main App component - defines all routes for the ServicePulse application
 * Each Route maps a URL path to a page component
 */
function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/monitors" element={<Monitors />} />
        <Route path="/monitors/:id" element={<MonitorDetails />} />
        <Route path="/incidents" element={<Incidents />} />
        <Route path="/status/:slug" element={<PublicStatus />} />
      </Routes>
    </div>
  );
}

export default App;
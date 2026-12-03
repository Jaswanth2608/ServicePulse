import React from 'react';
import { Link } from 'react-router-dom';

/**
 * LandingPage - First page users see when visiting the app
 * Professional SaaS-style hero section with brief value proposition
 */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header with navigation */}
      <header className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">ServicePulse</h1>
          <div className="flex items-center space-x-4">
            <Link to="/login" className="text-gray-600 hover:text-gray-900">Login</Link>
            <Link to="/dashboard" className="btn-primary">Get Started</Link>
          </div>
        </div>
      </header>

      {/* Hero section */}
      <main className="flex-grow flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-gray-50">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Real-time API Monitoring & Incident Management
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Monitor your services, detect incidents automatically, and notify your team when things go wrong.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/login" className="btn-primary flex-1 sm:flex-none">
              Sign in with Google
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
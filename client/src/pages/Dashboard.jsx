/** @jsxImportSource react */
import React from 'react';

/**
 * Dashboard - Main user page showing all monitors
 * In Phase 2+, this will show user's monitors with uptime stats
 */
export default function Dashboard() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard</h1>
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Your Monitors</h3>
          <p className="text-gray-600">
            This page will list your API monitors with their status, uptime percentage, and response times.
          </p>
        </div>
      </div>
    </div>
  );
}
/** @jsxImportSource react */
import React from 'react';

/**
 * Monitors - Page listing all monitors
 * In Phase 2+, this will show a table/list of monitors with add button
 */
export default function Monitors() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Monitors</h1>
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Your Monitors</h3>
          <button className="btn-primary mb-4">Add New Monitor</button>
          <p className="text-gray-600">
            This page will list your monitors. Use the form to add API endpoints to monitor.
          </p>
        </div>
      </div>
    </div>
  );
}
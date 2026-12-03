/** @jsxImportSource react */
import React from 'react';

/**
 * Incidents - Page showing all open and recent incidents
 */
export default function Incidents() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Incidents</h1>
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Incident History</h3>
          <p className="text-gray-600">
            This page will list all open and resolved incidents for your monitors.
          </p>
        </div>
      </div>
    </div>
  );
}
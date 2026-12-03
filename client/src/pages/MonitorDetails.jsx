/** @jsxImportSource react */
import React from 'react';

/**
 * MonitorDetails - Page showing details for a single monitor
 * Shows health check history and incident status
 */
export default function MonitorDetails() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Monitor Details</h1>
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Monitor Information</h3>
          <p className="text-gray-600">
            This page will show monitor details, health check history, and associated incidents.
          </p>
        </div>
      </div>
    </div>
  );
}
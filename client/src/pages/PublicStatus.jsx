/** @jsxImportSource react */
import React from 'react';

/**
 * PublicStatus - Public status page for sharing with customers
 * Shows uptime, status indicator, and history for a monitor
 */
export default function PublicStatus() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Status Page</h1>
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Service Status</h3>
          <p className="text-gray-600">
            This page will show public status information for your service.
          </p>
        </div>
      </div>
    </div>
  );
}
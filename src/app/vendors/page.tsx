'use client';

import { useState } from 'react';
import VendorList from '@/components/vendor/VendorList';
import { useVendors } from '@/hooks/useVendors';
import { useLocation } from '@/hooks/useLocation';

export default function VendorsPage() {
  const [radius, setRadius] = useState(2000); // 2km default
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const { vendors, loading, error, refetch } = useVendors({ radius });
  const { coordinates, getCurrentPosition, error: locationError } = useLocation();

  const radiusOptions = [
    { value: 1000, label: '1 km' },
    { value: 2000, label: '2 km' },
    { value: 5000, label: '5 km' },
    { value: 10000, label: '10 km' },
    { value: 50000, label: '50 km' }
  ];

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white">Food Vendors</h1>
              <p className="text-gray-400 mt-2">
                Discover authentic Gujarati street food experiences
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              {!coordinates && (
                <button
                  onClick={getCurrentPosition}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                >
                  Enable Location
                </button>
              )}
              
              {coordinates && (
                <div className="text-sm text-green-400 flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  Location enabled
                </div>
              )}
            </div>
          </div>
          
          {locationError && (
            <div className="mt-4 p-3 bg-red-900 border border-red-700 rounded text-red-200 text-sm">
              {locationError?.message || String(locationError)}
            </div>
          )}
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-4 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              {/* Radius Filter */}
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-400">Search Radius:</label>
                <select
                  value={radius}
                  onChange={(e) => setRadius(Number(e.target.value))}
                  className="bg-gray-700 border border-gray-600 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-orange-500"
                  disabled={!coordinates}
                >
                  {radiusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {!coordinates && (
                  <span className="text-xs text-gray-500">(Enable location to filter by distance)</span>
                )}
              </div>

              {/* Refresh Button */}
              <button
                onClick={refetch}
                disabled={loading}
                className="px-3 py-2 bg-gray-700 text-white text-sm rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                <svg 
                  className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>Refresh</span>
              </button>
            </div>

            {/* Layout Toggle */}
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-400">Layout:</span>
              <div className="flex bg-gray-700 rounded-lg p-1">
                <button
                  onClick={() => setLayout('grid')}
                  className={`px-3 py-1 text-sm rounded transition-colors ${
                    layout === 'grid'
                      ? 'bg-orange-500 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  Grid
                </button>
                <button
                  onClick={() => setLayout('list')}
                  className={`px-3 py-1 text-sm rounded transition-colors ${
                    layout === 'list'
                      ? 'bg-orange-500 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  List
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Vendor List */}
        <VendorList
          vendors={vendors}
          loading={loading}
          error={error}
          layout={layout}
        />
      </div>
    </div>
  );
}
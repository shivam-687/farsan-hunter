/**
 * Location Demo Component
 * Demonstrates the location services functionality
 */

'use client';

import React from 'react';
import { LocationProvider } from '@/contexts/LocationContext';
import LocationStatus from './LocationStatus';
import GeofenceChecker from './GeofenceChecker';

interface LocationDemoProps {
  className?: string;
}

export function LocationDemo({ className = '' }: LocationDemoProps) {
  return (
    <LocationProvider autoStart={true} watchPosition={true} defaultRadius={2}>
      <div className={`space-y-6 ${className}`}>
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Location Services Demo
          </h2>
          <p className="text-gray-600 text-sm mb-4">
            This demo shows the location services functionality including geolocation, 
            nearby places discovery, and geofencing for check-ins.
          </p>
        </div>

        {/* Location Status */}
        <LocationStatus 
          showNearbyPlaces={true}
          showGeofence={true}
          className="max-w-2xl"
        />

        {/* Example Geofence Checker */}
        <div className="max-w-2xl">
          <h3 className="text-lg font-medium text-gray-900 mb-3">
            Geofence Check Example
          </h3>
          <p className="text-sm text-gray-600 mb-3">
            This would check if you're within range of a specific place for check-in.
            (Using mock place ID for demo)
          </p>
          <GeofenceChecker
            placeId="demo-place-1"
            placeName="Demo Food Vendor"
            onGeofenceEnter={(result) => {
              console.log('Entered geofence:', result);
              // In real app, this would enable check-in UI
            }}
            onGeofenceExit={(result) => {
              console.log('Exited geofence:', result);
              // In real app, this would disable check-in UI
            }}
          />
        </div>

        {/* Usage Instructions */}
        <div className="max-w-2xl p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-900 mb-2">How to Use Location Services</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Allow location access when prompted by your browser</li>
            <li>• The app will automatically find nearby food vendors within 2km</li>
            <li>• When you're within 50m of a vendor, check-in becomes available</li>
            <li>• Use the "Start Watching" button to get real-time location updates</li>
            <li>• The system works offline and syncs when connection returns</li>
          </ul>
        </div>

        {/* Technical Details */}
        <div className="max-w-2xl p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2">Technical Implementation</h4>
          <ul className="text-sm text-gray-700 space-y-1">
            <li>• Uses browser Geolocation API with high accuracy</li>
            <li>• PostGIS spatial queries for efficient proximity search</li>
            <li>• Haversine formula for precise distance calculations</li>
            <li>• 50m geofence radius for check-in availability</li>
            <li>• Real-time location watching with callback system</li>
            <li>• Error handling for permission denied and timeout cases</li>
          </ul>
        </div>
      </div>
    </LocationProvider>
  );
}

export default LocationDemo;
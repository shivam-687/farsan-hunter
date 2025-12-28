/**
 * Geofence Checker Component
 * Checks if user is within geofence boundaries for check-ins
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useLocationContext } from '@/contexts/LocationContext';
import { GeofenceResult } from '@/lib/location';
import { locationUtils } from '@/lib/location';

interface GeofenceCheckerProps {
  placeId: string;
  placeName?: string;
  onGeofenceEnter?: (result: GeofenceResult) => void;
  onGeofenceExit?: (result: GeofenceResult) => void;
  className?: string;
}

export function GeofenceChecker({
  placeId,
  placeName,
  onGeofenceEnter,
  onGeofenceExit,
  className = ''
}: GeofenceCheckerProps) {
  const { coordinates, checkGeofence, isLoading } = useLocationContext();
  const [geofenceResult, setGeofenceResult] = useState<GeofenceResult | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wasWithinGeofence, setWasWithinGeofence] = useState(false);

  // Check geofence when location changes
  useEffect(() => {
    if (!coordinates || !placeId) return;

    const checkGeofenceStatus = async () => {
      setIsChecking(true);
      setError(null);

      try {
        const result = await checkGeofence(placeId);
        
        if (result) {
          setGeofenceResult(result);
          
          // Check for geofence enter/exit events
          if (result.isWithinBoundary && !wasWithinGeofence) {
            // Entered geofence
            setWasWithinGeofence(true);
            onGeofenceEnter?.(result);
          } else if (!result.isWithinBoundary && wasWithinGeofence) {
            // Exited geofence
            setWasWithinGeofence(false);
            onGeofenceExit?.(result);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to check geofence');
        setGeofenceResult(null);
      } finally {
        setIsChecking(false);
      }
    };

    checkGeofenceStatus();
  }, [coordinates, placeId, checkGeofence, wasWithinGeofence, onGeofenceEnter, onGeofenceExit]);

  // Manual refresh
  const handleRefresh = async () => {
    if (!coordinates) return;

    setIsChecking(true);
    setError(null);

    try {
      const result = await checkGeofence(placeId);
      setGeofenceResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check geofence');
    } finally {
      setIsChecking(false);
    }
  };

  if (!coordinates) {
    return (
      <div className={`p-3 bg-yellow-50 border border-yellow-200 rounded ${className}`}>
        <p className="text-yellow-800 text-sm">
          📍 Location required to check geofence status
        </p>
      </div>
    );
  }

  if (isLoading || isChecking) {
    return (
      <div className={`p-3 bg-blue-50 border border-blue-200 rounded ${className}`}>
        <p className="text-blue-800 text-sm">
          🔄 Checking geofence status...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`p-3 bg-red-50 border border-red-200 rounded ${className}`}>
        <p className="text-red-800 text-sm mb-2">❌ Error: {error}</p>
        <button
          onClick={handleRefresh}
          className="text-xs text-red-600 hover:text-red-800 underline"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!geofenceResult) {
    return (
      <div className={`p-3 bg-gray-50 border border-gray-200 rounded ${className}`}>
        <p className="text-gray-600 text-sm">
          ❓ Unable to check geofence for this location
        </p>
      </div>
    );
  }

  const { isWithinBoundary, distance, place } = geofenceResult;
  const displayName = placeName || place.name;

  return (
    <div className={`p-3 rounded border ${
      isWithinBoundary 
        ? 'bg-green-50 border-green-200' 
        : 'bg-orange-50 border-orange-200'
    } ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <h4 className={`font-medium text-sm ${
          isWithinBoundary ? 'text-green-800' : 'text-orange-800'
        }`}>
          {isWithinBoundary ? '✅' : '📍'} {displayName}
        </h4>
        <button
          onClick={handleRefresh}
          disabled={isChecking}
          className="text-xs text-gray-500 hover:text-gray-700 underline disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      <div className={`text-sm ${
        isWithinBoundary ? 'text-green-700' : 'text-orange-700'
      }`}>
        {isWithinBoundary ? (
          <>
            <p className="font-medium">✓ Check-in Available</p>
            <p>You're within range ({locationUtils.formatDistance(distance)})</p>
          </>
        ) : (
          <>
            <p className="font-medium">⚠️ Too Far for Check-in</p>
            <p>Distance: {locationUtils.formatDistance(distance)}</p>
            <p className="text-xs mt-1">
              Get within 50m to enable check-in
            </p>
          </>
        )}
      </div>

      {place.address && (
        <p className={`text-xs mt-2 ${
          isWithinBoundary ? 'text-green-600' : 'text-orange-600'
        }`}>
          📍 {place.address}
        </p>
      )}
    </div>
  );
}

export default GeofenceChecker;
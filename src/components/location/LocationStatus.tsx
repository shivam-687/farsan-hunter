/**
 * Location Status Component
 * Displays current location status and nearby places
 */

'use client';

import React from 'react';
import { useLocationContext } from '@/contexts/LocationContext';
import { locationUtils } from '@/lib/location';

interface LocationStatusProps {
  showNearbyPlaces?: boolean;
  showGeofence?: boolean;
  className?: string;
}

export function LocationStatus({ 
  showNearbyPlaces = true, 
  showGeofence = true,
  className = '' 
}: LocationStatusProps) {
  const {
    coordinates,
    isLoading,
    error,
    isWatching,
    permissionStatus,
    nearbyPlaces,
    nearbyPlacesLoading,
    placesWithinGeofence,
    geofenceLoading,
    getCurrentPosition,
    startWatching,
    stopWatching,
    refreshNearbyPlaces,
    clearError,
    isSupported,
  } = useLocationContext();

  // Handle get location button click
  const handleGetLocation = async () => {
    try {
      clearError();
      await getCurrentPosition();
    } catch (err) {
      console.error('Failed to get location:', err);
    }
  };

  // Handle start watching button click
  const handleStartWatching = () => {
    clearError();
    startWatching();
  };

  // Handle refresh nearby places
  const handleRefreshNearby = async () => {
    try {
      await refreshNearbyPlaces();
    } catch (err) {
      console.error('Failed to refresh nearby places:', err);
    }
  };

  if (!isSupported) {
    return (
      <div className={`p-4 bg-red-50 border border-red-200 rounded-lg ${className}`}>
        <h3 className="text-lg font-semibold text-red-800 mb-2">
          Location Not Supported
        </h3>
        <p className="text-red-600">
          Your browser doesn't support geolocation services.
        </p>
      </div>
    );
  }

  return (
    <div className={`p-4 bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Location Status
        </h3>
        <div className="flex gap-2">
          {!isWatching && (
            <button
              onClick={handleGetLocation}
              disabled={isLoading}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {isLoading ? 'Getting...' : 'Get Location'}
            </button>
          )}
          <button
            onClick={isWatching ? stopWatching : handleStartWatching}
            className={`px-3 py-1 text-sm rounded ${
              isWatching 
                ? 'bg-red-600 text-white hover:bg-red-700' 
                : 'bg-green-600 text-white hover:bg-green-700'
            }`}
          >
            {isWatching ? 'Stop Watching' : 'Start Watching'}
          </button>
        </div>
      </div>

      {/* Permission Status */}
      {permissionStatus && (
        <div className="mb-3">
          <span className="text-sm text-gray-600">Permission: </span>
          <span className={`text-sm font-medium ${
            permissionStatus === 'granted' ? 'text-green-600' :
            permissionStatus === 'denied' ? 'text-red-600' :
            'text-yellow-600'
          }`}>
            {permissionStatus}
          </span>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded">
          <p className="text-red-800 text-sm font-medium">Error: {error.message}</p>
          <button
            onClick={clearError}
            className="mt-1 text-xs text-red-600 hover:text-red-800 underline"
          >
            Clear Error
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded">
          <p className="text-blue-800 text-sm">
            {isWatching ? 'Watching for location changes...' : 'Getting your location...'}
          </p>
        </div>
      )}

      {/* Current Location */}
      {coordinates && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
          <h4 className="text-sm font-medium text-green-800 mb-1">Current Location</h4>
          <p className="text-sm text-green-700">
            Lat: {coordinates.latitude.toFixed(6)}, Lng: {coordinates.longitude.toFixed(6)}
          </p>
          {coordinates.accuracy && (
            <p className="text-xs text-green-600">
              Accuracy: ±{Math.round(coordinates.accuracy)}m
            </p>
          )}
          {coordinates.timestamp && (
            <p className="text-xs text-green-600">
              Updated: {new Date(coordinates.timestamp).toLocaleTimeString()}
            </p>
          )}
        </div>
      )}

      {/* Nearby Places */}
      {showNearbyPlaces && coordinates && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-gray-800">
              Nearby Places ({nearbyPlaces.length})
            </h4>
            <button
              onClick={handleRefreshNearby}
              disabled={nearbyPlacesLoading}
              className="text-xs text-blue-600 hover:text-blue-800 underline disabled:opacity-50"
            >
              {nearbyPlacesLoading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
          
          {nearbyPlacesLoading ? (
            <p className="text-sm text-gray-500">Loading nearby places...</p>
          ) : nearbyPlaces.length > 0 ? (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {nearbyPlaces.slice(0, 5).map((place) => {
                const distance = locationUtils.calculateDistance(
                  coordinates.latitude,
                  coordinates.longitude,
                  place.location.latitude,
                  place.location.longitude
                );
                
                return (
                  <div key={place.id} className="p-2 bg-gray-50 rounded text-sm">
                    <div className="font-medium text-gray-900">{place.name}</div>
                    <div className="text-gray-600">
                      {locationUtils.formatDistance(distance)}
                    </div>
                    {place.address && (
                      <div className="text-xs text-gray-500">{place.address}</div>
                    )}
                  </div>
                );
              })}
              {nearbyPlaces.length > 5 && (
                <p className="text-xs text-gray-500 text-center">
                  ... and {nearbyPlaces.length - 5} more
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No nearby places found</p>
          )}
        </div>
      )}

      {/* Geofence Status */}
      {showGeofence && coordinates && (
        <div>
          <h4 className="text-sm font-medium text-gray-800 mb-2">
            Check-in Available ({placesWithinGeofence.length})
          </h4>
          
          {geofenceLoading ? (
            <p className="text-sm text-gray-500">Checking geofences...</p>
          ) : placesWithinGeofence.length > 0 ? (
            <div className="space-y-2">
              {placesWithinGeofence.map((result) => (
                <div key={result.place.id} className="p-2 bg-green-50 border border-green-200 rounded text-sm">
                  <div className="font-medium text-green-800">{result.place.name}</div>
                  <div className="text-green-600">
                    ✓ Within check-in range ({locationUtils.formatDistance(result.distance)})
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No places available for check-in</p>
          )}
        </div>
      )}
    </div>
  );
}

export default LocationStatus;
/**
 * Location Context Provider
 * Manages location state across the entire application
 */

'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { LocationService, Coordinates, GeofenceResult, LocationError } from '@/lib/location';
import { Place } from '@/lib/database';

// Context state interface
interface LocationContextState {
  // Current location state
  coordinates: Coordinates | null;
  isLoading: boolean;
  error: LocationError | null;
  isWatching: boolean;
  permissionStatus: PermissionState | 'unsupported' | null;
  
  // Nearby places
  nearbyPlaces: Place[];
  nearbyPlacesLoading: boolean;
  
  // Geofence results
  placesWithinGeofence: GeofenceResult[];
  geofenceLoading: boolean;
  
  // Actions
  getCurrentPosition: () => Promise<Coordinates>;
  startWatching: () => void;
  stopWatching: () => void;
  refreshNearbyPlaces: (radius?: number) => Promise<void>;
  checkGeofence: (placeId: string) => Promise<GeofenceResult | null>;
  clearError: () => void;
  
  // Utilities
  isSupported: boolean;
}

// Create context
const LocationContext = createContext<LocationContextState | null>(null);

// Provider props
interface LocationProviderProps {
  children: React.ReactNode;
  autoStart?: boolean;
  watchPosition?: boolean;
  defaultRadius?: number;
}

// Location provider component
export function LocationProvider({ 
  children, 
  autoStart = false, 
  watchPosition = true,
  defaultRadius = 2 
}: LocationProviderProps) {
  // Location service instance
  const [locationService] = useState(() => LocationService.getInstance());
  
  // State
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<LocationError | null>(null);
  const [isWatching, setIsWatching] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<PermissionState | 'unsupported' | null>(null);
  
  // Nearby places state
  const [nearbyPlaces, setNearbyPlaces] = useState<Place[]>([]);
  const [nearbyPlacesLoading, setNearbyPlacesLoading] = useState(false);
  
  // Geofence state
  const [placesWithinGeofence, setPlacesWithinGeofence] = useState<GeofenceResult[]>([]);
  const [geofenceLoading, setGeofenceLoading] = useState(false);

  // Location update handler
  const handleLocationUpdate = React.useCallback((newCoordinates: Coordinates) => {
    setCoordinates(newCoordinates);
    setIsLoading(false);
    setError(null);
    
    // Auto-refresh nearby places when location changes
    refreshNearbyPlaces(defaultRadius).catch(console.error);
  }, [defaultRadius]);

  // Get current position
  const getCurrentPosition = React.useCallback(async (): Promise<Coordinates> => {
    setIsLoading(true);
    setError(null);

    try {
      const coords = await locationService.getCurrentPosition();
      setCoordinates(coords);
      setIsLoading(false);
      
      // Auto-refresh nearby places
      await refreshNearbyPlaces(defaultRadius);
      
      return coords;
    } catch (err) {
      const locationError = err instanceof LocationError 
        ? err 
        : new LocationError('Unknown location error', 0);
      
      setError(locationError);
      setIsLoading(false);
      throw locationError;
    }
  }, [locationService, defaultRadius]);

  // Start watching position
  const startWatching = React.useCallback(() => {
    if (isWatching) return;

    try {
      locationService.addLocationCallback(handleLocationUpdate);
      locationService.startWatchingPosition();
      setIsWatching(true);
      setIsLoading(true);
      setError(null);
    } catch (err) {
      const locationError = err instanceof LocationError 
        ? err 
        : new LocationError('Failed to start watching position', 0);
      
      setError(locationError);
      setIsLoading(false);
    }
  }, [locationService, handleLocationUpdate, isWatching]);

  // Stop watching position
  const stopWatching = React.useCallback(() => {
    if (!isWatching) return;

    locationService.removeLocationCallback(handleLocationUpdate);
    locationService.stopWatchingPosition();
    setIsWatching(false);
    setIsLoading(false);
  }, [locationService, handleLocationUpdate, isWatching]);

  // Refresh nearby places
  const refreshNearbyPlaces = React.useCallback(async (radius: number = defaultRadius): Promise<void> => {
    if (!coordinates) return;

    setNearbyPlacesLoading(true);
    
    try {
      const places = await locationService.getNearbyPlaces(coordinates, radius);
      setNearbyPlaces(places);
      
      // Also update geofence results
      setGeofenceLoading(true);
      const geofenceResults = await locationService.getPlacesWithinGeofence(coordinates);
      setPlacesWithinGeofence(geofenceResults);
      setGeofenceLoading(false);
      
    } catch (err) {
      console.error('Error refreshing nearby places:', err);
      setNearbyPlaces([]);
      setPlacesWithinGeofence([]);
    } finally {
      setNearbyPlacesLoading(false);
      setGeofenceLoading(false);
    }
  }, [locationService, coordinates, defaultRadius]);

  // Check geofence for specific place
  const checkGeofence = React.useCallback(async (placeId: string): Promise<GeofenceResult | null> => {
    if (!coordinates) {
      throw new LocationError('No location available for geofence check', 1);
    }

    try {
      return await locationService.checkGeofence(placeId, coordinates);
    } catch (err) {
      const locationError = err instanceof LocationError 
        ? err 
        : new LocationError('Failed to check geofence', 0);
      
      setError(locationError);
      throw locationError;
    }
  }, [locationService, coordinates]);

  // Clear error
  const clearError = React.useCallback(() => {
    setError(null);
  }, []);

  // Check permission status on mount
  useEffect(() => {
    const checkPermission = async () => {
      try {
        const { locationUtils } = await import('@/lib/location');
        const status = await locationUtils.getPermissionStatus();
        setPermissionStatus(status);
      } catch (err) {
        console.warn('Could not check location permission status:', err);
      }
    };

    checkPermission();
  }, []);

  // Auto-start location services
  useEffect(() => {
    if (autoStart && !isWatching && !coordinates) {
      if (watchPosition) {
        startWatching();
      } else {
        getCurrentPosition().catch(console.error);
      }
    }
  }, [autoStart, watchPosition, isWatching, coordinates, startWatching, getCurrentPosition]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isWatching) {
        locationService.removeLocationCallback(handleLocationUpdate);
        locationService.stopWatchingPosition();
      }
    };
  }, [locationService, handleLocationUpdate, isWatching]);

  // Context value
  const contextValue: LocationContextState = {
    // Location state
    coordinates,
    isLoading,
    error,
    isWatching,
    permissionStatus,
    
    // Nearby places
    nearbyPlaces,
    nearbyPlacesLoading,
    
    // Geofence
    placesWithinGeofence,
    geofenceLoading,
    
    // Actions
    getCurrentPosition,
    startWatching,
    stopWatching,
    refreshNearbyPlaces,
    checkGeofence,
    clearError,
    
    // Utilities
    isSupported: LocationService.isGeolocationSupported(),
  };

  return (
    <LocationContext.Provider value={contextValue}>
      {children}
    </LocationContext.Provider>
  );
}

// Hook to use location context
export function useLocationContext(): LocationContextState {
  const context = useContext(LocationContext);
  
  if (!context) {
    throw new Error('useLocationContext must be used within a LocationProvider');
  }
  
  return context;
}

// Export context for advanced usage
export { LocationContext };
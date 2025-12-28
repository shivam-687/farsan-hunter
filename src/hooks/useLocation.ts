/**
 * React hook for location services
 * Provides easy access to geolocation and proximity detection
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { LocationService, Coordinates, GeofenceResult, LocationError } from '@/lib/location';
import { Place } from '@/lib/database';

// Hook state interface
interface LocationState {
  coordinates: Coordinates | null;
  isLoading: boolean;
  error: LocationError | null;
  isWatching: boolean;
  permissionStatus: PermissionState | 'unsupported' | null;
}

// Hook options interface
interface UseLocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  watchPosition?: boolean;
  autoStart?: boolean;
}

// Hook return interface
interface UseLocationReturn extends LocationState {
  getCurrentPosition: () => Promise<Coordinates>;
  startWatching: () => void;
  stopWatching: () => void;
  getNearbyPlaces: (radius?: number) => Promise<Place[]>;
  checkGeofence: (placeId: string) => Promise<GeofenceResult | null>;
  getPlacesWithinGeofence: () => Promise<GeofenceResult[]>;
  clearError: () => void;
  isSupported: boolean;
}

// Default options
const DEFAULT_OPTIONS: UseLocationOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 300000,
  watchPosition: false,
  autoStart: false,
};

export function useLocation(options: UseLocationOptions = {}): UseLocationReturn {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const locationService = useRef<LocationService | null>(null);
  
  // Initialize location service
  if (!locationService.current) {
    locationService.current = LocationService.getInstance({
      enableHighAccuracy: opts.enableHighAccuracy,
      timeout: opts.timeout,
      maximumAge: opts.maximumAge,
    });
  }

  // State
  const [state, setState] = useState<LocationState>({
    coordinates: null,
    isLoading: false,
    error: null,
    isWatching: false,
    permissionStatus: null,
  });

  // Location update callback
  const handleLocationUpdate = useCallback((coordinates: Coordinates) => {
    setState(prev => ({
      ...prev,
      coordinates,
      isLoading: false,
      error: null,
    }));
  }, []);

  // Get current position
  const getCurrentPosition = useCallback(async (): Promise<Coordinates> => {
    if (!locationService.current) {
      throw new LocationError('Location service not initialized', 0);
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const coordinates = await locationService.current.getCurrentPosition();
      setState(prev => ({
        ...prev,
        coordinates,
        isLoading: false,
        error: null,
      }));
      return coordinates;
    } catch (error) {
      const locationError = error instanceof LocationError 
        ? error 
        : new LocationError('Unknown location error', 0);
      
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: locationError,
      }));
      throw locationError;
    }
  }, []);

  // Start watching position
  const startWatching = useCallback(() => {
    if (!locationService.current || state.isWatching) {
      return;
    }

    try {
      locationService.current.addLocationCallback(handleLocationUpdate);
      locationService.current.startWatchingPosition();
      
      setState(prev => ({
        ...prev,
        isWatching: true,
        isLoading: true,
        error: null,
      }));
    } catch (error) {
      const locationError = error instanceof LocationError 
        ? error 
        : new LocationError('Failed to start watching position', 0);
      
      setState(prev => ({
        ...prev,
        error: locationError,
        isLoading: false,
      }));
    }
  }, [handleLocationUpdate, state.isWatching]);

  // Stop watching position
  const stopWatching = useCallback(() => {
    if (!locationService.current || !state.isWatching) {
      return;
    }

    locationService.current.removeLocationCallback(handleLocationUpdate);
    locationService.current.stopWatchingPosition();
    
    setState(prev => ({
      ...prev,
      isWatching: false,
      isLoading: false,
    }));
  }, [handleLocationUpdate, state.isWatching]);

  // Get nearby places
  const getNearbyPlaces = useCallback(async (radius?: number): Promise<Place[]> => {
    if (!locationService.current) {
      throw new LocationError('Location service not initialized', 0);
    }

    try {
      return await locationService.current.getNearbyPlaces(state.coordinates || undefined, radius);
    } catch (error) {
      const locationError = error instanceof LocationError 
        ? error 
        : new LocationError('Failed to get nearby places', 0);
      
      setState(prev => ({ ...prev, error: locationError }));
      throw locationError;
    }
  }, [state.coordinates]);

  // Check geofence for a place
  const checkGeofence = useCallback(async (placeId: string): Promise<GeofenceResult | null> => {
    if (!locationService.current) {
      throw new LocationError('Location service not initialized', 0);
    }

    try {
      return await locationService.current.checkGeofence(placeId, state.coordinates || undefined);
    } catch (error) {
      const locationError = error instanceof LocationError 
        ? error 
        : new LocationError('Failed to check geofence', 0);
      
      setState(prev => ({ ...prev, error: locationError }));
      throw locationError;
    }
  }, [state.coordinates]);

  // Get places within geofence
  const getPlacesWithinGeofence = useCallback(async (): Promise<GeofenceResult[]> => {
    if (!locationService.current) {
      throw new LocationError('Location service not initialized', 0);
    }

    try {
      return await locationService.current.getPlacesWithinGeofence(state.coordinates || undefined);
    } catch (error) {
      const locationError = error instanceof LocationError 
        ? error 
        : new LocationError('Failed to get places within geofence', 0);
      
      setState(prev => ({ ...prev, error: locationError }));
      throw locationError;
    }
  }, [state.coordinates]);

  // Clear error
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // Check permission status
  useEffect(() => {
    const checkPermission = async () => {
      try {
        const status = await import('@/lib/location').then(module => 
          module.locationUtils.getPermissionStatus()
        );
        setState(prev => ({ ...prev, permissionStatus: status }));
      } catch (error) {
        console.warn('Could not check location permission status:', error);
      }
    };

    checkPermission();
  }, []);

  // Auto-start if requested
  useEffect(() => {
    if (opts.autoStart && !state.isWatching && !state.coordinates) {
      if (opts.watchPosition) {
        startWatching();
      } else {
        getCurrentPosition().catch(console.error);
      }
    }
  }, [opts.autoStart, opts.watchPosition, state.isWatching, state.coordinates, startWatching, getCurrentPosition]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (locationService.current && state.isWatching) {
        locationService.current.removeLocationCallback(handleLocationUpdate);
        locationService.current.stopWatchingPosition();
      }
    };
  }, [handleLocationUpdate, state.isWatching]);

  return {
    ...state,
    getCurrentPosition,
    startWatching,
    stopWatching,
    getNearbyPlaces,
    checkGeofence,
    getPlacesWithinGeofence,
    clearError,
    isSupported: LocationService.isGeolocationSupported(),
  };
}

// Hook for geofence checking with automatic updates
export function useGeofence(placeIds: string[], options: UseLocationOptions = {}) {
  const location = useLocation({ ...options, watchPosition: true });
  const [geofenceResults, setGeofenceResults] = useState<GeofenceResult[]>([]);
  const [isChecking, setIsChecking] = useState(false);

  // Check geofences when location or place IDs change
  useEffect(() => {
    if (!location.coordinates || placeIds.length === 0) {
      setGeofenceResults([]);
      return;
    }

    const checkGeofences = async () => {
      setIsChecking(true);
      try {
        const results: GeofenceResult[] = [];
        
        for (const placeId of placeIds) {
          const result = await location.checkGeofence(placeId);
          if (result) {
            results.push(result);
          }
        }
        
        setGeofenceResults(results);
      } catch (error) {
        console.error('Error checking geofences:', error);
        setGeofenceResults([]);
      } finally {
        setIsChecking(false);
      }
    };

    checkGeofences();
  }, [location.coordinates, placeIds, location.checkGeofence]);

  return {
    ...location,
    geofenceResults,
    isChecking,
    placesWithinGeofence: geofenceResults.filter(result => result.isWithinBoundary),
  };
}

export default useLocation;
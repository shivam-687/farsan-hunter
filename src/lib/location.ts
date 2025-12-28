/**
 * Location Services for The Farsan Hunter
 * Handles geolocation, proximity detection, and geofencing
 * Requirements: 2.1, 2.2, 3.1
 */

import { DatabaseService, Place } from './database';

// Location coordinates interface
export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: number;
}

// Geofencing result interface
export interface GeofenceResult {
  isWithinBoundary: boolean;
  distance: number; // Distance in meters
  place: Place;
}

// Location service configuration
export interface LocationConfig {
  enableHighAccuracy: boolean;
  timeout: number;
  maximumAge: number;
  defaultRadius: number; // Default search radius in km
  geofenceRadius: number; // Geofence boundary radius in meters
}

// Default configuration
const DEFAULT_CONFIG: LocationConfig = {
  enableHighAccuracy: true,
  timeout: 10000, // 10 seconds
  maximumAge: 300000, // 5 minutes
  defaultRadius: 2, // 2km default search radius
  geofenceRadius: 50, // 50 meters for check-in geofence
};

// Location service errors
export class LocationError extends Error {
  constructor(
    message: string,
    public code: number,
    public originalError?: GeolocationPositionError
  ) {
    super(message);
    this.name = 'LocationError';
  }
}

// Location service class
export class LocationService {
  private static instance: LocationService;
  private config: LocationConfig;
  private currentPosition: Coordinates | null = null;
  private watchId: number | null = null;
  private locationCallbacks: Set<(position: Coordinates) => void> = new Set();

  private constructor(config: Partial<LocationConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // Singleton pattern
  static getInstance(config?: Partial<LocationConfig>): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService(config);
    }
    return LocationService.instance;
  }

  // Check if geolocation is supported
  static isGeolocationSupported(): boolean {
    return 'geolocation' in navigator;
  }

  // Get current position (one-time)
  async getCurrentPosition(): Promise<Coordinates> {
    if (!LocationService.isGeolocationSupported()) {
      throw new LocationError('Geolocation is not supported by this browser', 0);
    }

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: Coordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          };
          this.currentPosition = coords;
          resolve(coords);
        },
        (error) => {
          const locationError = new LocationError(
            this.getErrorMessage(error.code),
            error.code,
            error
          );
          reject(locationError);
        },
        {
          enableHighAccuracy: this.config.enableHighAccuracy,
          timeout: this.config.timeout,
          maximumAge: this.config.maximumAge,
        }
      );
    });
  }

  // Start watching position changes
  startWatchingPosition(): void {
    if (!LocationService.isGeolocationSupported()) {
      throw new LocationError('Geolocation is not supported by this browser', 0);
    }

    if (this.watchId !== null) {
      // Already watching
      return;
    }

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const coords: Coordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        };
        this.currentPosition = coords;
        
        // Notify all callbacks
        this.locationCallbacks.forEach(callback => callback(coords));
      },
      (error) => {
        console.error('Location watch error:', this.getErrorMessage(error.code));
      },
      {
        enableHighAccuracy: this.config.enableHighAccuracy,
        timeout: this.config.timeout,
        maximumAge: this.config.maximumAge,
      }
    );
  }

  // Stop watching position changes
  stopWatchingPosition(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  // Add location update callback
  addLocationCallback(callback: (position: Coordinates) => void): void {
    this.locationCallbacks.add(callback);
  }

  // Remove location update callback
  removeLocationCallback(callback: (position: Coordinates) => void): void {
    this.locationCallbacks.delete(callback);
  }

  // Get cached current position
  getCachedPosition(): Coordinates | null {
    return this.currentPosition;
  }

  // Get nearby places using current or provided location
  async getNearbyPlaces(
    coordinates?: Coordinates,
    radius?: number
  ): Promise<Place[]> {
    const coords = coordinates || this.currentPosition;
    if (!coords) {
      throw new LocationError('No location available. Please enable location services.', 1);
    }

    const searchRadius = radius || this.config.defaultRadius;
    
    try {
      return await DatabaseService.getNearbyPlaces(
        coords.latitude,
        coords.longitude,
        searchRadius
      );
    } catch (error) {
      console.error('Error fetching nearby places:', error);
      throw new LocationError('Failed to fetch nearby places', 2);
    }
  }

  // Check if user is within geofence of a specific place
  async checkGeofence(
    placeId: string,
    userCoordinates?: Coordinates
  ): Promise<GeofenceResult | null> {
    const coords = userCoordinates || this.currentPosition;
    if (!coords) {
      throw new LocationError('No location available for geofence check', 1);
    }

    try {
      // Get the place details
      const place = await DatabaseService.getPlaceById(placeId);
      if (!place) {
        return null;
      }

      // Calculate distance to place
      const distance = this.calculateDistance(
        coords.latitude,
        coords.longitude,
        place.location.latitude,
        place.location.longitude
      );

      // Check if within geofence boundary
      const isWithinBoundary = distance <= this.config.geofenceRadius;

      return {
        isWithinBoundary,
        distance,
        place,
      };
    } catch (error) {
      console.error('Error checking geofence:', error);
      throw new LocationError('Failed to check geofence', 3);
    }
  }

  // Check geofences for multiple places
  async checkMultipleGeofences(
    placeIds: string[],
    userCoordinates?: Coordinates
  ): Promise<GeofenceResult[]> {
    const coords = userCoordinates || this.currentPosition;
    if (!coords) {
      throw new LocationError('No location available for geofence checks', 1);
    }

    const results: GeofenceResult[] = [];
    
    for (const placeId of placeIds) {
      try {
        const result = await this.checkGeofence(placeId, coords);
        if (result) {
          results.push(result);
        }
      } catch (error) {
        console.error(`Error checking geofence for place ${placeId}:`, error);
        // Continue with other places
      }
    }

    return results;
  }

  // Get places within geofence (check-in enabled places)
  async getPlacesWithinGeofence(
    userCoordinates?: Coordinates
  ): Promise<GeofenceResult[]> {
    const coords = userCoordinates || this.currentPosition;
    if (!coords) {
      throw new LocationError('No location available for geofence checks', 1);
    }

    try {
      // Get nearby places within a reasonable radius for geofence checking
      const nearbyPlaces = await this.getNearbyPlaces(coords, 0.5); // 500m radius
      
      const geofenceResults: GeofenceResult[] = [];
      
      for (const place of nearbyPlaces) {
        const distance = this.calculateDistance(
          coords.latitude,
          coords.longitude,
          place.location.latitude,
          place.location.longitude
        );

        const isWithinBoundary = distance <= this.config.geofenceRadius;
        
        geofenceResults.push({
          isWithinBoundary,
          distance,
          place,
        });
      }

      // Return only places within geofence, sorted by distance
      return geofenceResults
        .filter(result => result.isWithinBoundary)
        .sort((a, b) => a.distance - b.distance);
        
    } catch (error) {
      console.error('Error getting places within geofence:', error);
      throw new LocationError('Failed to get places within geofence', 4);
    }
  }

  // Calculate distance between two coordinates using Haversine formula
  calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371000; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  // Filter places by distance
  filterPlacesByDistance(
    places: Place[],
    userCoordinates: Coordinates,
    maxDistance: number
  ): Place[] {
    return places
      .map(place => ({
        place,
        distance: this.calculateDistance(
          userCoordinates.latitude,
          userCoordinates.longitude,
          place.location.latitude,
          place.location.longitude
        ),
      }))
      .filter(item => item.distance <= maxDistance * 1000) // Convert km to meters
      .sort((a, b) => a.distance - b.distance)
      .map(item => item.place);
  }

  // Get error message for geolocation error codes
  private getErrorMessage(code: number): string {
    switch (code) {
      case 1:
        return 'Location access denied by user';
      case 2:
        return 'Location information unavailable';
      case 3:
        return 'Location request timed out';
      default:
        return 'Unknown location error';
    }
  }

  // Update configuration
  updateConfig(newConfig: Partial<LocationConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  // Get current configuration
  getConfig(): LocationConfig {
    return { ...this.config };
  }

  // Clean up resources
  destroy(): void {
    this.stopWatchingPosition();
    this.locationCallbacks.clear();
    this.currentPosition = null;
  }
}

// Utility functions for external use
export const locationUtils = {
  // Calculate distance between two points
  calculateDistance: (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number => {
    return LocationService.getInstance().calculateDistance(lat1, lon1, lat2, lon2);
  },

  // Check if coordinates are valid
  isValidCoordinates: (coords: Partial<Coordinates>): coords is Coordinates => {
    return (
      typeof coords.latitude === 'number' &&
      typeof coords.longitude === 'number' &&
      coords.latitude >= -90 &&
      coords.latitude <= 90 &&
      coords.longitude >= -180 &&
      coords.longitude <= 180
    );
  },

  // Format distance for display
  formatDistance: (distanceInMeters: number): string => {
    if (distanceInMeters < 1000) {
      return `${Math.round(distanceInMeters)}m`;
    } else {
      return `${(distanceInMeters / 1000).toFixed(1)}km`;
    }
  },

  // Get location permission status (if supported)
  getPermissionStatus: async (): Promise<PermissionState | 'unsupported'> => {
    if ('permissions' in navigator) {
      try {
        const permission = await navigator.permissions.query({ name: 'geolocation' });
        return permission.state;
      } catch (error) {
        return 'unsupported';
      }
    }
    return 'unsupported';
  },
};

// Export default instance
export default LocationService.getInstance();
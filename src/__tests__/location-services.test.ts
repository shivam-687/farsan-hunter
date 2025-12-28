/**
 * Unit tests for location services
 * Tests geolocation API integration and geofencing logic
 */

import { LocationService, LocationError, locationUtils } from '@/lib/location';
import { DatabaseService } from '@/lib/database';

// Mock geolocation API
const mockGeolocation = {
  getCurrentPosition: jest.fn(),
  watchPosition: jest.fn(),
  clearWatch: jest.fn(),
};

// Mock database service
jest.mock('@/lib/database', () => ({
  DatabaseService: {
    getNearbyPlaces: jest.fn(),
    getPlaceById: jest.fn(),
  },
}));

// Setup geolocation mock
Object.defineProperty(global.navigator, 'geolocation', {
  value: mockGeolocation,
  writable: true,
});

describe('LocationService', () => {
  let locationService: LocationService;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Create fresh instance
    locationService = LocationService.getInstance();
    
    // Reset singleton for clean tests
    (LocationService as any).instance = null;
    locationService = LocationService.getInstance();
  });

  afterEach(() => {
    locationService.destroy();
  });

  describe('Geolocation Support', () => {
    test('should detect geolocation support', () => {
      expect(LocationService.isGeolocationSupported()).toBe(true);
    });

    test('should handle missing geolocation API', () => {
      // Mock navigator without geolocation
      const originalNavigator = global.navigator;
      (global as any).navigator = {};

      expect(LocationService.isGeolocationSupported()).toBe(false);

      // Restore navigator
      global.navigator = originalNavigator;
    });
  });

  describe('getCurrentPosition', () => {
    test('should get current position successfully', async () => {
      const mockPosition = {
        coords: {
          latitude: 23.0225,
          longitude: 72.5714,
          accuracy: 10,
        },
        timestamp: Date.now(),
      };

      mockGeolocation.getCurrentPosition.mockImplementation((success) => {
        success(mockPosition);
      });

      const position = await locationService.getCurrentPosition();

      expect(position).toEqual({
        latitude: 23.0225,
        longitude: 72.5714,
        accuracy: 10,
        timestamp: mockPosition.timestamp,
      });
    });

    test('should handle geolocation errors', async () => {
      const mockError = {
        code: 1,
        message: 'User denied geolocation',
      };

      mockGeolocation.getCurrentPosition.mockImplementation((success, error) => {
        error(mockError);
      });

      await expect(locationService.getCurrentPosition()).rejects.toThrow(LocationError);
    });

    test('should handle timeout errors', async () => {
      const mockError = {
        code: 3,
        message: 'Timeout',
      };

      mockGeolocation.getCurrentPosition.mockImplementation((success, error) => {
        error(mockError);
      });

      await expect(locationService.getCurrentPosition()).rejects.toThrow('Location request timed out');
    });
  });

  describe('Position Watching', () => {
    test('should start and stop watching position', () => {
      const mockWatchId = 123;
      mockGeolocation.watchPosition.mockReturnValue(mockWatchId);

      locationService.startWatchingPosition();
      expect(mockGeolocation.watchPosition).toHaveBeenCalled();

      locationService.stopWatchingPosition();
      expect(mockGeolocation.clearWatch).toHaveBeenCalledWith(mockWatchId);
    });

    test('should handle position updates', () => {
      const callback = jest.fn();
      locationService.addLocationCallback(callback);

      const mockPosition = {
        coords: {
          latitude: 23.0225,
          longitude: 72.5714,
          accuracy: 10,
        },
        timestamp: Date.now(),
      };

      // Simulate position update
      mockGeolocation.watchPosition.mockImplementation((success) => {
        success(mockPosition);
      });

      locationService.startWatchingPosition();

      expect(callback).toHaveBeenCalledWith({
        latitude: 23.0225,
        longitude: 72.5714,
        accuracy: 10,
        timestamp: mockPosition.timestamp,
      });
    });
  });

  describe('Distance Calculations', () => {
    test('should calculate distance correctly', () => {
      // Distance between Ahmedabad and Gandhinagar (approximately 23km)
      const ahmedabadLat = 23.0225;
      const ahmedabadLng = 72.5714;
      const gandhinagarLat = 23.2156;
      const gandhinagarLng = 72.6369;

      const distance = locationService.calculateDistance(
        ahmedabadLat,
        ahmedabadLng,
        gandhinagarLat,
        gandhinagarLng
      );

      // Should be approximately 23km (23000m)
      expect(distance).toBeGreaterThan(20000);
      expect(distance).toBeLessThan(30000);
    });

    test('should return zero for same coordinates', () => {
      const distance = locationService.calculateDistance(
        23.0225,
        72.5714,
        23.0225,
        72.5714
      );

      expect(distance).toBe(0);
    });
  });

  describe('Nearby Places', () => {
    test('should get nearby places', async () => {
      const mockPlaces = [
        {
          id: '1',
          name: 'Test Place 1',
          location: { latitude: 23.0225, longitude: 72.5714 },
          address: 'Test Address 1',
          specialties: ['dhokla'],
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
        },
      ];

      (DatabaseService.getNearbyPlaces as jest.Mock).mockResolvedValue(mockPlaces);

      const coordinates = { latitude: 23.0225, longitude: 72.5714 };
      const places = await locationService.getNearbyPlaces(coordinates, 2);

      expect(DatabaseService.getNearbyPlaces).toHaveBeenCalledWith(23.0225, 72.5714, 2);
      expect(places).toEqual(mockPlaces);
    });

    test('should handle database errors', async () => {
      (DatabaseService.getNearbyPlaces as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      const coordinates = { latitude: 23.0225, longitude: 72.5714 };

      await expect(locationService.getNearbyPlaces(coordinates, 2)).rejects.toThrow(LocationError);
    });
  });

  describe('Geofencing', () => {
    test('should check geofence correctly', async () => {
      const mockPlace = {
        id: '1',
        name: 'Test Place',
        location: { latitude: 23.0225, longitude: 72.5714 },
        address: 'Test Address',
        specialties: ['dhokla'],
        created_at: '2024-01-01',
        updated_at: '2024-01-01',
      };

      (DatabaseService.getPlaceById as jest.Mock).mockResolvedValue(mockPlace);

      // User coordinates very close to place (within 50m geofence)
      const userCoordinates = { latitude: 23.0226, longitude: 72.5715 };
      
      const result = await locationService.checkGeofence('1', userCoordinates);

      expect(result).toBeTruthy();
      expect(result!.isWithinBoundary).toBe(true);
      expect(result!.distance).toBeLessThan(50);
      expect(result!.place).toEqual(mockPlace);
    });

    test('should detect when outside geofence', async () => {
      const mockPlace = {
        id: '1',
        name: 'Test Place',
        location: { latitude: 23.0225, longitude: 72.5714 },
        address: 'Test Address',
        specialties: ['dhokla'],
        created_at: '2024-01-01',
        updated_at: '2024-01-01',
      };

      (DatabaseService.getPlaceById as jest.Mock).mockResolvedValue(mockPlace);

      // User coordinates far from place (outside 50m geofence)
      const userCoordinates = { latitude: 23.0300, longitude: 72.5800 };
      
      const result = await locationService.checkGeofence('1', userCoordinates);

      expect(result).toBeTruthy();
      expect(result!.isWithinBoundary).toBe(false);
      expect(result!.distance).toBeGreaterThan(50);
    });

    test('should return null for non-existent place', async () => {
      (DatabaseService.getPlaceById as jest.Mock).mockResolvedValue(null);

      const userCoordinates = { latitude: 23.0225, longitude: 72.5714 };
      const result = await locationService.checkGeofence('nonexistent', userCoordinates);

      expect(result).toBeNull();
    });
  });

  describe('Place Filtering', () => {
    test('should filter places by distance', () => {
      const places = [
        {
          id: '1',
          name: 'Close Place',
          location: { latitude: 23.0226, longitude: 72.5715 }, // ~100m away
          address: 'Close Address',
          specialties: ['dhokla'],
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
        },
        {
          id: '2',
          name: 'Far Place',
          location: { latitude: 23.0300, longitude: 72.5800 }, // ~1km away
          address: 'Far Address',
          specialties: ['fafda'],
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
        },
      ];

      const userCoordinates = { latitude: 23.0225, longitude: 72.5714 };
      const filtered = locationService.filterPlacesByDistance(places, userCoordinates, 0.5); // 500m radius

      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe('1');
    });

    test('should sort places by distance', () => {
      const places = [
        {
          id: '1',
          name: 'Far Place',
          location: { latitude: 23.0300, longitude: 72.5800 },
          address: 'Far Address',
          specialties: ['fafda'],
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
        },
        {
          id: '2',
          name: 'Close Place',
          location: { latitude: 23.0226, longitude: 72.5715 },
          address: 'Close Address',
          specialties: ['dhokla'],
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
        },
      ];

      const userCoordinates = { latitude: 23.0225, longitude: 72.5714 };
      const filtered = locationService.filterPlacesByDistance(places, userCoordinates, 2); // 2km radius

      expect(filtered).toHaveLength(2);
      expect(filtered[0].id).toBe('2'); // Closer place should be first
      expect(filtered[1].id).toBe('1');
    });
  });
});

describe('Location Utilities', () => {
  describe('Distance Calculation', () => {
    test('should calculate distance using utility function', () => {
      const distance = locationUtils.calculateDistance(23.0225, 72.5714, 23.2156, 72.6369);
      expect(distance).toBeGreaterThan(20000);
      expect(distance).toBeLessThan(30000);
    });
  });

  describe('Coordinate Validation', () => {
    test('should validate correct coordinates', () => {
      expect(locationUtils.isValidCoordinates({ latitude: 23.0225, longitude: 72.5714 })).toBe(true);
    });

    test('should reject invalid coordinates', () => {
      expect(locationUtils.isValidCoordinates({ latitude: 91, longitude: 72.5714 })).toBe(false);
      expect(locationUtils.isValidCoordinates({ latitude: 23.0225, longitude: 181 })).toBe(false);
      expect(locationUtils.isValidCoordinates({ latitude: 'invalid' as any, longitude: 72.5714 })).toBe(false);
    });
  });

  describe('Distance Formatting', () => {
    test('should format distances correctly', () => {
      expect(locationUtils.formatDistance(500)).toBe('500m');
      expect(locationUtils.formatDistance(1000)).toBe('1.0km');
      expect(locationUtils.formatDistance(1500)).toBe('1.5km');
      expect(locationUtils.formatDistance(2300)).toBe('2.3km');
    });
  });
});
'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useLocation } from './useLocation';

export interface Vendor {
  id: string;
  name: string;
  location: {
    lat: number;
    lng: number;
  };
  address: string;
  specialties: string[];
  operating_hours: Record<string, string>;
  cultural_context: string;
  distance?: number;
}

interface UseVendorsOptions {
  radius?: number; // in meters, default 2000 (2km)
  limit?: number;
}

export function useVendors(options: UseVendorsOptions = {}) {
  const { radius = 2000, limit = 50 } = options;
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { coordinates } = useLocation();

  const fetchVendors = async () => {
    try {
      setLoading(true);
      setError(null);

      let query = supabase()
        .from('places')
        .select('*');

      // If user location is available, filter by radius and sort by distance
      if (coordinates) {
        const { data, error: queryError } = await supabase().rpc('get_nearby_places', {
          lat: coordinates.latitude,
          lng: coordinates.longitude,
          radius_km: radius / 1000 // Convert meters to kilometers
        });

        if (queryError) {
          console.error('Error fetching nearby vendors:', queryError);
          setError('Failed to fetch nearby vendors');
          return;
        }

        const transformedVendors: Vendor[] = data?.slice(0, limit).map((place: any) => ({
          id: place.id,
          name: place.name,
          location: {
            lat: place.latitude,
            lng: place.longitude
          },
          address: place.address || '',
          specialties: place.specialties || [],
          operating_hours: place.operating_hours || {},
          cultural_context: place.cultural_context || '',
          distance: place.distance_km * 1000 // Convert back to meters
        })) || [];

        setVendors(transformedVendors);
      } else {
        // If no location, just get all vendors
        const { data, error: queryError } = await supabase().from('places').select('*').limit(limit);

        if (queryError) {
          console.error('Error fetching vendors:', queryError);
          setError('Failed to fetch vendors');
          return;
        }

        const transformedVendors: Vendor[] = data?.map((place: any) => {
          // Extract lat/lng from PostGIS geography point
          const coordinates = place.location ? 
            extractCoordinatesFromGeography(place.location) : 
            { lat: 0, lng: 0 };

          return {
            id: place.id,
            name: place.name,
            location: coordinates,
            address: place.address || '',
            specialties: place.specialties || [],
            operating_hours: place.operating_hours || {},
            cultural_context: place.cultural_context || ''
          };
        }) || [];

        setVendors(transformedVendors);
      }
    } catch (err) {
      console.error('Error in fetchVendors:', err);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Helper function to extract coordinates from PostGIS geography
  const extractCoordinatesFromGeography = (geography: any): { lat: number; lng: number } => {
    // This is a simplified extraction - in a real app you might need more robust parsing
    if (typeof geography === 'string') {
      const match = geography.match(/POINT\(([^)]+)\)/);
      if (match) {
        const [lng, lat] = match[1].split(' ').map(Number);
        return { lat, lng };
      }
    }
    return { lat: 0, lng: 0 };
  };

  useEffect(() => {
    fetchVendors();
  }, [coordinates, radius, limit]);

  const refetch = () => {
    fetchVendors();
  };

  return {
    vendors,
    loading,
    error,
    refetch
  };
}
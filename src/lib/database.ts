import { supabase, createServerClient, isSupabaseConfigured } from './supabase';
import { trackDatabaseQuery } from './performance-monitor';

// Types for our database operations
export interface Place {
  id: string;
  name: string;
  location: {
    latitude: number;
    longitude: number;
  };
  address?: string;
  specialties: string[];
  operating_hours?: Record<string, string>;
  cultural_context?: string;
  created_at: string;
  updated_at: string;
}

export interface UserStamp {
  id: string;
  user_id: string;
  place_id: string;
  dish_name: string;
  verification_image_url?: string;
  verified_at: string;
  stamp_type: string;
}

export interface PlaceEmbedding {
  id: string;
  place_id: string;
  content: string;
  embedding: number[];
  metadata?: any;
  created_at: string;
}

// Database operations with performance monitoring
export class DatabaseService {
  
  // Get nearby places using PostGIS
  static async getNearbyPlaces(
    latitude: number, 
    longitude: number, 
    radiusKm: number = 2
  ): Promise<Place[]> {
    if (!isSupabaseConfigured()) {
      console.warn('Supabase not configured - returning empty places array');
      return [];
    }

    return trackDatabaseQuery('get_nearby_places', async () => {
      const { data, error } = await supabase().rpc('get_nearby_places', {
        lat: latitude,
        lng: longitude,
        radius_km: radiusKm
      });

      if (error) {
        console.error('Error fetching nearby places:', error);
        throw error;
      }

      return data || [];
    });
  }

  // Search places using vector similarity
  static async searchPlacesByEmbedding(
    queryEmbedding: number[],
    limit: number = 10,
    threshold: number = 0.8
  ): Promise<PlaceEmbedding[]> {
    return trackDatabaseQuery('search_places_by_embedding', async () => {
      const { data, error } = await supabase().rpc('search_places_by_embedding', {
        query_embedding: queryEmbedding,
        match_threshold: threshold,
        match_count: limit
      });

      if (error) {
        console.error('Error searching places by embedding:', error);
        throw error;
      }

      return data || [];
    });
  }

  // Get user stamps
  static async getUserStamps(userId: string): Promise<UserStamp[]> {
    return trackDatabaseQuery('get_user_stamps', async () => {
      const { data, error } = await supabase()
        .from('user_stamps')
        .select('*')
        .eq('user_id', userId)
        .order('verified_at', { ascending: false });

      if (error) {
        console.error('Error fetching user stamps:', error);
        throw error;
      }

      return data || [];
    });
  }

  // Add a new stamp
  static async addUserStamp(stamp: Omit<UserStamp, 'id' | 'verified_at'>): Promise<UserStamp> {
    return trackDatabaseQuery('add_user_stamp', async () => {
      const { data, error } = await supabase()
        .from('user_stamps')
        .insert(stamp)
        .select()
        .single();

      if (error) {
        console.error('Error adding user stamp:', error);
        throw error;
      }

      return data;
    });
  }

  // Get place by ID
  static async getPlaceById(placeId: string): Promise<Place | null> {
    return trackDatabaseQuery('get_place_by_id', async () => {
      const { data, error } = await supabase()
        .from('places')
        .select('*')
        .eq('id', placeId)
        .single();

      if (error) {
        console.error('Error fetching place:', error);
        return null;
      }

      // Convert PostGIS point to lat/lng
      if (data && data.location) {
        const locationData = data.location as any;
        data.location = {
          latitude: locationData.coordinates[1],
          longitude: locationData.coordinates[0]
        };
      }

      return data as Place;
    });
  }

  // Get all places (for initial load)
  static async getAllPlaces(): Promise<Place[]> {
    return trackDatabaseQuery('get_all_places', async () => {
      const { data, error } = await supabase()
        .from('places')
        .select('*')
        .order('name');

      if (error) {
        console.error('Error fetching all places:', error);
        throw error;
      }

      // Convert PostGIS points to lat/lng
      return (data || []).map(place => ({
        ...place,
        location: place.location ? {
          latitude: (place.location as any).coordinates[1],
          longitude: (place.location as any).coordinates[0]
        } : { latitude: 0, longitude: 0 }
      })) as Place[];
    });
  }

  // Add embedding for a place
  static async addPlaceEmbedding(
    placeId: string,
    content: string,
    embedding: number[],
    metadata?: any
  ): Promise<PlaceEmbedding> {
    return trackDatabaseQuery('add_place_embedding', async () => {
      const serverClient = createServerClient();
      
      const { data, error } = await serverClient
        .from('place_embeddings')
        .insert({
          place_id: placeId,
          content,
          embedding,
          metadata
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding place embedding:', error);
        throw error;
      }

      return data;
    });
  }
}
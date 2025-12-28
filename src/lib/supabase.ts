import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseClient: SupabaseClient | null = null;
let serverClient: SupabaseClient | null = null;

// Check if Supabase is properly configured
export const isSupabaseConfigured = (): boolean => {
  return (
    !!process.env.NEXT_PUBLIC_SUPABASE_URL && 
    process.env.NEXT_PUBLIC_SUPABASE_URL !== 'your_supabase_url_here' &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== 'https://placeholder.supabase.co' &&
    !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && 
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'your_supabase_anon_key_here' &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'placeholder-key'
  );
};

// Lazy initialization of Supabase client
export const getSupabaseClient = (): SupabaseClient => {
  if (!supabaseClient) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';
    
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return supabaseClient;
};

// Export supabase client function
export const supabase = getSupabaseClient;

// Server-side client with service role key for admin operations
export const createServerClient = (): SupabaseClient => {
  if (!serverClient) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-key';
    
    serverClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return serverClient;
};

// Database types (will be generated from Supabase CLI later)
export interface Database {
  public: {
    Tables: {
      places: {
        Row: {
          id: string;
          name: string;
          location: unknown; // PostGIS geography type
          address: string | null;
          specialties: any | null; // JSONB
          operating_hours: any | null; // JSONB
          cultural_context: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          location: unknown;
          address?: string | null;
          specialties?: any | null;
          operating_hours?: any | null;
          cultural_context?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          location?: unknown;
          address?: string | null;
          specialties?: any | null;
          operating_hours?: any | null;
          cultural_context?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      place_embeddings: {
        Row: {
          id: string;
          place_id: string;
          content: string;
          embedding: number[]; // Vector type
          metadata: any | null; // JSONB
          created_at: string;
        };
        Insert: {
          id?: string;
          place_id: string;
          content: string;
          embedding: number[];
          metadata?: any | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          place_id?: string;
          content?: string;
          embedding?: number[];
          metadata?: any | null;
          created_at?: string;
        };
      };
      user_stamps: {
        Row: {
          id: string;
          user_id: string;
          place_id: string;
          dish_name: string;
          verification_image_url: string | null;
          verified_at: string;
          stamp_type: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          place_id: string;
          dish_name: string;
          verification_image_url?: string | null;
          verified_at?: string;
          stamp_type: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          place_id?: string;
          dish_name?: string;
          verification_image_url?: string | null;
          verified_at?: string;
          stamp_type?: string;
        };
      };
    };
  };
}
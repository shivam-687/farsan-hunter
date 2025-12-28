import { supabase, isSupabaseConfigured } from './supabase';

/**
 * Database validation and testing utilities
 */
export class DatabaseTest {
  
  // Test basic connection
  static async testConnection(): Promise<boolean> {
    if (!isSupabaseConfigured()) {
      console.log('⚠️ Supabase not configured - using placeholder values');
      return false;
    }

    try {
      const { data, error } = await supabase()
        .from('places')
        .select('count')
        .limit(1);
      
      if (error) {
        console.error('Database connection failed:', error);
        return false;
      }
      
      console.log('✅ Database connection successful');
      return true;
    } catch (error) {
      console.error('Database connection error:', error);
      return false;
    }
  }

  // Test PostGIS functionality
  static async testPostGIS(): Promise<boolean> {
    if (!isSupabaseConfigured()) {
      console.log('⚠️ Supabase not configured - skipping PostGIS test');
      return false;
    }

    try {
      // Test if we can query places with location data
      const { data, error } = await supabase().rpc('get_nearby_places', {
        lat: 23.0225,
        lng: 72.5850,
        radius_km: 5
      });

      if (error) {
        console.error('PostGIS test failed:', error);
        return false;
      }

      console.log(`✅ PostGIS working - Found ${data?.length || 0} nearby places`);
      return true;
    } catch (error) {
      console.error('PostGIS test error:', error);
      return false;
    }
  }

  // Test vector extension
  static async testVectorExtension(): Promise<boolean> {
    if (!isSupabaseConfigured()) {
      console.log('⚠️ Supabase not configured - skipping vector test');
      return false;
    }

    try {
      // Test if we can query embeddings table
      const { data, error } = await supabase()
        .from('place_embeddings')
        .select('id')
        .limit(1);

      if (error) {
        console.error('Vector extension test failed:', error);
        return false;
      }

      console.log('✅ Vector extension working');
      return true;
    } catch (error) {
      console.error('Vector extension test error:', error);
      return false;
    }
  }

  // Test all database functionality
  static async runAllTests(): Promise<boolean> {
    console.log('🧪 Running database tests...\n');
    
    const connectionTest = await this.testConnection();
    const postGISTest = await this.testPostGIS();
    const vectorTest = await this.testVectorExtension();
    
    const allPassed = connectionTest && postGISTest && vectorTest;
    
    console.log('\n📊 Test Results:');
    console.log(`Connection: ${connectionTest ? '✅' : '❌'}`);
    console.log(`PostGIS: ${postGISTest ? '✅' : '❌'}`);
    console.log(`Vector: ${vectorTest ? '✅' : '❌'}`);
    console.log(`Overall: ${allPassed ? '✅ All tests passed' : '❌ Some tests failed'}`);
    
    return allPassed;
  }

  // Get sample data for testing
  static async getSampleData() {
    if (!isSupabaseConfigured()) {
      console.log('⚠️ Supabase not configured - no sample data available');
      return [];
    }

    try {
      const { data: places, error: placesError } = await supabase()
        .from('places')
        .select('*')
        .limit(3);

      if (placesError) {
        console.error('Error fetching sample places:', placesError);
        return null;
      }

      console.log('📍 Sample Places:');
      places?.forEach((place, index) => {
        console.log(`${index + 1}. ${place.name} - ${place.address}`);
      });

      return places;
    } catch (error) {
      console.error('Error getting sample data:', error);
      return null;
    }
  }
}
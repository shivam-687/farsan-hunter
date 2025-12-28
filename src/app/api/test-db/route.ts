import { NextResponse } from 'next/server';
import { DatabaseTest } from '@/lib/database-test';
import { isSupabaseConfigured } from '@/lib/supabase';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        success: false,
        message: 'Supabase not configured - please set environment variables',
        samplePlaces: 0,
        configured: false,
        timestamp: new Date().toISOString()
      });
    }

    // Run all database tests
    const testsPass = await DatabaseTest.runAllTests();
    
    // Get sample data
    const sampleData = await DatabaseTest.getSampleData();
    
    return NextResponse.json({
      success: testsPass,
      message: testsPass ? 'All database tests passed' : 'Some database tests failed',
      samplePlaces: sampleData?.length || 0,
      configured: true,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Database test API error:', error);
    
    return NextResponse.json({
      success: false,
      message: 'Database test failed with error',
      error: error instanceof Error ? error.message : 'Unknown error',
      configured: isSupabaseConfigured(),
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}
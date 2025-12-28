#!/usr/bin/env node

/**
 * Database setup script for The Farsan Hunter
 * This script helps set up the Supabase database with required extensions and tables
 */

const fs = require('fs');
const path = require('path');

console.log('🍛 The Farsan Hunter - Database Setup Guide');
console.log('==========================================\n');

console.log('This script provides guidance for setting up your Supabase database.\n');

console.log('📋 Setup Steps:');
console.log('1. Create a new Supabase project at https://supabase.com');
console.log('2. Go to your project dashboard');
console.log('3. Navigate to SQL Editor');
console.log('4. Run the migration files in order:\n');

// List migration files
const migrationsDir = path.join(__dirname, '../supabase/migrations');
if (fs.existsSync(migrationsDir)) {
  const files = fs.readdirSync(migrationsDir).sort();
  files.forEach((file, index) => {
    console.log(`   ${index + 1}. ${file}`);
  });
} else {
  console.log('   Migration files not found. Please check the supabase/migrations directory.');
}

console.log('\n🔧 Required Extensions:');
console.log('- uuid-ossp (for UUID generation)');
console.log('- postgis (for geographic data)');
console.log('- vector (for AI embeddings)');

console.log('\n📊 Tables Created:');
console.log('- places (vendor locations with PostGIS geography)');
console.log('- place_embeddings (vector embeddings for AI search)');
console.log('- user_stamps (gamification data)');

console.log('\n🔐 Environment Variables:');
console.log('After setting up the database, update your .env.local file with:');
console.log('- NEXT_PUBLIC_SUPABASE_URL=your_supabase_url');
console.log('- NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key');
console.log('- SUPABASE_SERVICE_ROLE_KEY=your_service_role_key');

console.log('\n✅ Verification:');
console.log('After running the migrations, you should see:');
console.log('- 3 sample places in Ahmedabad/Gandhinagar');
console.log('- Proper indexes for performance');
console.log('- Row Level Security policies');

console.log('\n🚀 Next Steps:');
console.log('1. Update environment variables');
console.log('2. Test the connection with: npm run dev');
console.log('3. Check the browser console for any connection errors');

console.log('\n📖 For more help, see: https://supabase.com/docs/guides/database');
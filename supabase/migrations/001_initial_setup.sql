-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Create places table with PostGIS geography column
CREATE TABLE IF NOT EXISTS places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  address TEXT,
  specialties JSONB,
  operating_hours JSONB,
  cultural_context TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create spatial index for location-based queries
CREATE INDEX IF NOT EXISTS idx_places_location ON places USING GIST (location);

-- Create place_embeddings table with vector column
CREATE TABLE IF NOT EXISTS place_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id UUID REFERENCES places(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding VECTOR(1536), -- OpenAI embedding dimension
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create vector index for similarity search
CREATE INDEX IF NOT EXISTS idx_place_embeddings_vector 
ON place_embeddings USING ivfflat (embedding vector_cosine_ops) 
WITH (lists = 100);

-- Create user_stamps table for gamification
CREATE TABLE IF NOT EXISTS user_stamps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL, -- Clerk user ID
  place_id UUID REFERENCES places(id) ON DELETE CASCADE,
  dish_name TEXT NOT NULL,
  verification_image_url TEXT,
  verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  stamp_type TEXT NOT NULL
);

-- Create indexes for user_stamps
CREATE INDEX IF NOT EXISTS idx_user_stamps_user_id ON user_stamps(user_id);
CREATE INDEX IF NOT EXISTS idx_user_stamps_place_id ON user_stamps(place_id);
CREATE INDEX IF NOT EXISTS idx_user_stamps_verified_at ON user_stamps(verified_at);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for places table
CREATE TRIGGER update_places_updated_at 
  BEFORE UPDATE ON places 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing
INSERT INTO places (name, location, address, specialties, operating_hours, cultural_context) VALUES
(
  'Manek Chowk Food Market',
  ST_GeogFromText('POINT(72.5850 23.0225)'),
  'Manek Chowk, Ahmedabad, Gujarat 380001',
  '["dhokla", "khandvi", "fafda", "jalebi", "pav bhaji"]'::jsonb,
  '{"monday": "18:00-02:00", "tuesday": "18:00-02:00", "wednesday": "18:00-02:00", "thursday": "18:00-02:00", "friday": "18:00-02:00", "saturday": "18:00-02:00", "sunday": "18:00-02:00"}'::jsonb,
  'Famous night food market in the heart of Ahmedabad, known for authentic Gujarati street food and vibrant atmosphere.'
),
(
  'Law Garden Night Market',
  ST_GeogFromText('POINT(72.5714 23.0365)'),
  'Law Garden, Ahmedabad, Gujarat 380006',
  '["khaman", "dabeli", "bhel puri", "sev puri", "kulfi"]'::jsonb,
  '{"monday": "19:00-23:00", "tuesday": "19:00-23:00", "wednesday": "19:00-23:00", "thursday": "19:00-23:00", "friday": "19:00-23:00", "saturday": "19:00-23:00", "sunday": "19:00-23:00"}'::jsonb,
  'Popular evening food market near Law Garden, perfect for families and known for hygienic street food preparation.'
),
(
  'Swaminarayan Akshardham Food Court',
  ST_GeogFromText('POINT(72.6369 23.0726)'),
  'Akshardham, Gandhinagar, Gujarat 382421',
  ["thali", "gujarati_thali", "kathiyawadi_food", "rajasthani_thali"]'::jsonb,
  '{"monday": "09:00-18:00", "tuesday": "closed", "wednesday": "09:00-18:00", "thursday": "09:00-18:00", "friday": "09:00-18:00", "saturday": "09:00-18:00", "sunday": "09:00-18:00"}'::jsonb,
  'Traditional Gujarati thali experience in a spiritual setting, offering authentic regional cuisine with cultural significance.'
);

-- Create RLS (Row Level Security) policies
ALTER TABLE places ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stamps ENABLE ROW LEVEL SECURITY;

-- Allow public read access to places and embeddings
CREATE POLICY "Places are publicly readable" ON places FOR SELECT USING (true);
CREATE POLICY "Place embeddings are publicly readable" ON place_embeddings FOR SELECT USING (true);

-- Users can only access their own stamps
CREATE POLICY "Users can view own stamps" ON user_stamps FOR SELECT USING (auth.uid()::text = user_id);
CREATE POLICY "Users can insert own stamps" ON user_stamps FOR INSERT WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "Users can update own stamps" ON user_stamps FOR UPDATE USING (auth.uid()::text = user_id);
-- Function to get nearby places using PostGIS
CREATE OR REPLACE FUNCTION get_nearby_places(
  lat FLOAT,
  lng FLOAT,
  radius_km FLOAT DEFAULT 2.0
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  latitude FLOAT,
  longitude FLOAT,
  address TEXT,
  specialties JSONB,
  operating_hours JSONB,
  cultural_context TEXT,
  distance_km FLOAT,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
) 
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.name,
    ST_Y(ST_Transform(p.location::geometry, 4326)) as latitude,
    ST_X(ST_Transform(p.location::geometry, 4326)) as longitude,
    p.address,
    p.specialties,
    p.operating_hours,
    p.cultural_context,
    ST_Distance(
      p.location,
      ST_GeogFromText('POINT(' || lng || ' ' || lat || ')')
    ) / 1000.0 as distance_km,
    p.created_at,
    p.updated_at
  FROM places p
  WHERE ST_DWithin(
    p.location,
    ST_GeogFromText('POINT(' || lng || ' ' || lat || ')'),
    radius_km * 1000
  )
  ORDER BY distance_km ASC;
END;
$$;

-- Function to search places by embedding similarity
CREATE OR REPLACE FUNCTION search_places_by_embedding(
  query_embedding VECTOR(1536),
  match_threshold FLOAT DEFAULT 0.8,
  match_count INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  place_id UUID,
  content TEXT,
  embedding VECTOR(1536),
  metadata JSONB,
  similarity FLOAT,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pe.id,
    pe.place_id,
    pe.content,
    pe.embedding,
    pe.metadata,
    1 - (pe.embedding <=> query_embedding) as similarity,
    pe.created_at
  FROM place_embeddings pe
  WHERE 1 - (pe.embedding <=> query_embedding) > match_threshold
  ORDER BY pe.embedding <=> query_embedding ASC
  LIMIT match_count;
END;
$$;

-- Function to get user statistics
CREATE OR REPLACE FUNCTION get_user_statistics(user_id_param TEXT)
RETURNS TABLE (
  total_stamps BIGINT,
  unique_places BIGINT,
  favorite_dish TEXT,
  total_dishes BIGINT,
  recent_activity TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_stamps,
    COUNT(DISTINCT place_id) as unique_places,
    (
      SELECT dish_name 
      FROM user_stamps us2 
      WHERE us2.user_id = user_id_param 
      GROUP BY dish_name 
      ORDER BY COUNT(*) DESC 
      LIMIT 1
    ) as favorite_dish,
    COUNT(DISTINCT dish_name) as total_dishes,
    MAX(verified_at) as recent_activity
  FROM user_stamps us
  WHERE us.user_id = user_id_param;
END;
$$;

-- Function to get leaderboard data
CREATE OR REPLACE FUNCTION get_leaderboard(limit_count INT DEFAULT 10)
RETURNS TABLE (
  user_id TEXT,
  total_stamps BIGINT,
  unique_places BIGINT,
  rank_position BIGINT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    us.user_id,
    COUNT(*) as total_stamps,
    COUNT(DISTINCT us.place_id) as unique_places,
    ROW_NUMBER() OVER (ORDER BY COUNT(*) DESC, COUNT(DISTINCT us.place_id) DESC) as rank_position
  FROM user_stamps us
  GROUP BY us.user_id
  ORDER BY total_stamps DESC, unique_places DESC
  LIMIT limit_count;
END;
$$;

-- Function to check if user is within geofence of a place
CREATE OR REPLACE FUNCTION is_user_in_geofence(
  user_lat FLOAT,
  user_lng FLOAT,
  place_id_param UUID,
  geofence_radius_m FLOAT DEFAULT 100.0
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  place_location GEOGRAPHY;
  user_location GEOGRAPHY;
  distance_m FLOAT;
BEGIN
  -- Get place location
  SELECT location INTO place_location
  FROM places 
  WHERE id = place_id_param;
  
  IF place_location IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Create user location
  user_location := ST_GeogFromText('POINT(' || user_lng || ' ' || user_lat || ')');
  
  -- Calculate distance
  distance_m := ST_Distance(place_location, user_location);
  
  -- Return true if within geofence
  RETURN distance_m <= geofence_radius_m;
END;
$$;
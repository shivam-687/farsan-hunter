-- Migration for gamification and social features
-- Add achievements and friends functionality

-- Create achievements table
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  category TEXT NOT NULL, -- 'milestone', 'variety', 'quality', 'social', 'special'
  criteria JSONB NOT NULL, -- Conditions to unlock the achievement
  points INTEGER DEFAULT 0,
  rarity TEXT DEFAULT 'common', -- 'common', 'rare', 'epic', 'legendary'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user_achievements table
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL, -- Clerk user ID
  achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  progress JSONB, -- Track progress towards achievement
  UNIQUE(user_id, achievement_id)
);

-- Create user_friends table for social features
CREATE TABLE IF NOT EXISTS user_friends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL, -- Clerk user ID
  friend_id TEXT NOT NULL, -- Friend's Clerk user ID
  status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'blocked'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, friend_id),
  CHECK (user_id != friend_id)
);

-- Create user_profiles table for enhanced social features
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY, -- Clerk user ID
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  favorite_cuisine TEXT,
  privacy_level TEXT DEFAULT 'public', -- 'public', 'friends', 'private'
  total_points INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add additional columns to user_stamps for enhanced gamification
ALTER TABLE user_stamps ADD COLUMN IF NOT EXISTS vendor_name TEXT;
ALTER TABLE user_stamps ADD COLUMN IF NOT EXISTS verification_image_key TEXT;
ALTER TABLE user_stamps ADD COLUMN IF NOT EXISTS confidence FLOAT DEFAULT 0.0;
ALTER TABLE user_stamps ADD COLUMN IF NOT EXISTS ai_reasoning TEXT;
ALTER TABLE user_stamps ADD COLUMN IF NOT EXISTS points_earned INTEGER DEFAULT 10;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_achievement_id ON user_achievements(achievement_id);
CREATE INDEX IF NOT EXISTS idx_user_friends_user_id ON user_friends(user_id);
CREATE INDEX IF NOT EXISTS idx_user_friends_friend_id ON user_friends(friend_id);
CREATE INDEX IF NOT EXISTS idx_user_friends_status ON user_friends(status);
CREATE INDEX IF NOT EXISTS idx_user_profiles_level ON user_profiles(level);
CREATE INDEX IF NOT EXISTS idx_user_profiles_total_points ON user_profiles(total_points);

-- Insert default achievements
INSERT INTO achievements (name, description, icon, category, criteria, points, rarity) VALUES
('First Bite', 'Complete your first food verification', '🍽️', 'milestone', '{"stamps_required": 1}', 50, 'common'),
('Food Explorer', 'Verify 5 different food experiences', '🗺️', 'milestone', '{"stamps_required": 5}', 100, 'common'),
('Street Food Enthusiast', 'Verify 10 different food experiences', '🏪', 'milestone', '{"stamps_required": 10}', 200, 'rare'),
('Farsan Hunter', 'Verify 25 different food experiences', '🏆', 'milestone', '{"stamps_required": 25}', 500, 'epic'),
('Legendary Foodie', 'Verify 50 different food experiences', '👑', 'milestone', '{"stamps_required": 50}', 1000, 'legendary'),

('Vendor Hopper', 'Visit 5 different vendors', '🏪', 'variety', '{"unique_vendors": 5}', 150, 'common'),
('Taste Explorer', 'Try 10 different dishes', '🍛', 'variety', '{"unique_dishes": 10}', 200, 'rare'),
('Cuisine Master', 'Try 20 different dishes', '👨‍🍳', 'variety', '{"unique_dishes": 20}', 400, 'epic'),

('Photo Pro', 'Maintain 90%+ verification confidence across 5+ stamps', '📸', 'quality', '{"min_confidence": 90, "min_stamps": 5}', 300, 'rare'),
('Perfect Shots', 'Achieve 95%+ verification confidence across 10+ stamps', '🎯', 'quality', '{"min_confidence": 95, "min_stamps": 10}', 600, 'epic'),

('Social Butterfly', 'Add 5 friends to your network', '🦋', 'social', '{"friends_count": 5}', 100, 'common'),
('Community Leader', 'Reach top 10 on global leaderboard', '🌟', 'social', '{"leaderboard_rank": 10}', 500, 'epic'),

('Night Owl', 'Verify food after 10 PM', '🦉', 'special', '{"time_after": "22:00"}', 75, 'common'),
('Early Bird', 'Verify food before 8 AM', '🐦', 'special', '{"time_before": "08:00"}', 75, 'common'),
('Weekend Warrior', 'Verify 5 foods on weekends', '⚔️', 'special', '{"weekend_stamps": 5}', 150, 'rare')
ON CONFLICT (name) DO NOTHING;

-- Create RLS policies
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Achievements are publicly readable
CREATE POLICY "Achievements are publicly readable" ON achievements FOR SELECT USING (true);

-- Users can view their own achievements and public achievements of others
CREATE POLICY "Users can view own achievements" ON user_achievements FOR SELECT USING (auth.uid()::text = user_id);
CREATE POLICY "Users can insert own achievements" ON user_achievements FOR INSERT WITH CHECK (auth.uid()::text = user_id);

-- Friends policies
CREATE POLICY "Users can view own friends" ON user_friends FOR SELECT USING (auth.uid()::text = user_id OR auth.uid()::text = friend_id);
CREATE POLICY "Users can manage own friend requests" ON user_friends FOR INSERT WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "Users can update friend status" ON user_friends FOR UPDATE USING (auth.uid()::text = user_id OR auth.uid()::text = friend_id);

-- Profile policies
CREATE POLICY "Public profiles are readable" ON user_profiles FOR SELECT USING (privacy_level = 'public' OR auth.uid()::text = user_id);
CREATE POLICY "Users can manage own profile" ON user_profiles FOR INSERT WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "Users can update own profile" ON user_profiles FOR UPDATE USING (auth.uid()::text = user_id);

-- Function to calculate user level based on points
CREATE OR REPLACE FUNCTION calculate_user_level(total_points INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
AS $
BEGIN
  -- Level calculation: Level = floor(sqrt(points / 100)) + 1
  -- Level 1: 0-99 points, Level 2: 100-399 points, Level 3: 400-899 points, etc.
  RETURN FLOOR(SQRT(total_points / 100.0)) + 1;
END;
$;

-- Function to update user profile points and level
CREATE OR REPLACE FUNCTION update_user_points(user_id_param TEXT, points_to_add INTEGER)
RETURNS VOID
LANGUAGE plpgsql
AS $
DECLARE
  new_total_points INTEGER;
  new_level INTEGER;
BEGIN
  -- Insert or update user profile
  INSERT INTO user_profiles (user_id, total_points, level)
  VALUES (user_id_param, points_to_add, calculate_user_level(points_to_add))
  ON CONFLICT (user_id) DO UPDATE SET
    total_points = user_profiles.total_points + points_to_add,
    level = calculate_user_level(user_profiles.total_points + points_to_add),
    updated_at = NOW();
END;
$;

-- Function to check and award achievements
CREATE OR REPLACE FUNCTION check_and_award_achievements(user_id_param TEXT)
RETURNS TABLE (
  achievement_name TEXT,
  achievement_description TEXT,
  achievement_icon TEXT,
  points_awarded INTEGER
)
LANGUAGE plpgsql
AS $
DECLARE
  user_stats RECORD;
  achievement RECORD;
  current_hour INTEGER;
  current_day INTEGER;
BEGIN
  -- Get user statistics
  SELECT 
    COUNT(*) as total_stamps,
    COUNT(DISTINCT vendor_name) as unique_vendors,
    COUNT(DISTINCT dish_name) as unique_dishes,
    AVG(confidence) as avg_confidence,
    COUNT(DISTINCT CASE WHEN EXTRACT(DOW FROM verified_at) IN (0, 6) THEN id END) as weekend_stamps
  INTO user_stats
  FROM user_stamps 
  WHERE user_id = user_id_param;

  -- Get current time info for time-based achievements
  SELECT EXTRACT(HOUR FROM NOW()) INTO current_hour;
  SELECT EXTRACT(DOW FROM NOW()) INTO current_day;

  -- Check each achievement
  FOR achievement IN SELECT * FROM achievements LOOP
    -- Skip if user already has this achievement
    IF EXISTS (SELECT 1 FROM user_achievements WHERE user_id = user_id_param AND achievement_id = achievement.id) THEN
      CONTINUE;
    END IF;

    -- Check milestone achievements
    IF achievement.category = 'milestone' AND 
       user_stats.total_stamps >= (achievement.criteria->>'stamps_required')::INTEGER THEN
      
      INSERT INTO user_achievements (user_id, achievement_id) VALUES (user_id_param, achievement.id);
      PERFORM update_user_points(user_id_param, achievement.points);
      
      RETURN QUERY SELECT achievement.name, achievement.description, achievement.icon, achievement.points;
    END IF;

    -- Check variety achievements
    IF achievement.category = 'variety' THEN
      IF achievement.criteria ? 'unique_vendors' AND 
         user_stats.unique_vendors >= (achievement.criteria->>'unique_vendors')::INTEGER THEN
        
        INSERT INTO user_achievements (user_id, achievement_id) VALUES (user_id_param, achievement.id);
        PERFORM update_user_points(user_id_param, achievement.points);
        
        RETURN QUERY SELECT achievement.name, achievement.description, achievement.icon, achievement.points;
      END IF;

      IF achievement.criteria ? 'unique_dishes' AND 
         user_stats.unique_dishes >= (achievement.criteria->>'unique_dishes')::INTEGER THEN
        
        INSERT INTO user_achievements (user_id, achievement_id) VALUES (user_id_param, achievement.id);
        PERFORM update_user_points(user_id_param, achievement.points);
        
        RETURN QUERY SELECT achievement.name, achievement.description, achievement.icon, achievement.points;
      END IF;
    END IF;

    -- Check quality achievements
    IF achievement.category = 'quality' AND 
       user_stats.total_stamps >= (achievement.criteria->>'min_stamps')::INTEGER AND
       user_stats.avg_confidence >= (achievement.criteria->>'min_confidence')::INTEGER THEN
      
      INSERT INTO user_achievements (user_id, achievement_id) VALUES (user_id_param, achievement.id);
      PERFORM update_user_points(user_id_param, achievement.points);
      
      RETURN QUERY SELECT achievement.name, achievement.description, achievement.icon, achievement.points;
    END IF;

    -- Check special time-based achievements
    IF achievement.category = 'special' THEN
      IF achievement.criteria ? 'weekend_stamps' AND 
         user_stats.weekend_stamps >= (achievement.criteria->>'weekend_stamps')::INTEGER THEN
        
        INSERT INTO user_achievements (user_id, achievement_id) VALUES (user_id_param, achievement.id);
        PERFORM update_user_points(user_id_param, achievement.points);
        
        RETURN QUERY SELECT achievement.name, achievement.description, achievement.icon, achievement.points;
      END IF;
    END IF;
  END LOOP;
END;
$;

-- Function to get friends leaderboard
CREATE OR REPLACE FUNCTION get_friends_leaderboard(user_id_param TEXT, limit_count INT DEFAULT 10)
RETURNS TABLE (
  user_id TEXT,
  display_name TEXT,
  total_stamps BIGINT,
  unique_vendors BIGINT,
  total_points INTEGER,
  level INTEGER,
  rank_position BIGINT
)
LANGUAGE plpgsql
AS $
BEGIN
  RETURN QUERY
  WITH friend_ids AS (
    SELECT friend_id as id FROM user_friends 
    WHERE user_friends.user_id = user_id_param AND status = 'accepted'
    UNION
    SELECT user_friends.user_id as id FROM user_friends 
    WHERE friend_id = user_id_param AND status = 'accepted'
    UNION
    SELECT user_id_param as id -- Include the user themselves
  ),
  friend_stats AS (
    SELECT 
      us.user_id,
      COUNT(*) as total_stamps,
      COUNT(DISTINCT us.vendor_name) as unique_vendors
    FROM user_stamps us
    WHERE us.user_id IN (SELECT id FROM friend_ids)
    GROUP BY us.user_id
  )
  SELECT 
    fs.user_id,
    COALESCE(up.display_name, 'User ' || RIGHT(fs.user_id, 6)) as display_name,
    fs.total_stamps,
    fs.unique_vendors,
    COALESCE(up.total_points, 0) as total_points,
    COALESCE(up.level, 1) as level,
    ROW_NUMBER() OVER (ORDER BY fs.total_stamps DESC, fs.unique_vendors DESC) as rank_position
  FROM friend_stats fs
  LEFT JOIN user_profiles up ON fs.user_id = up.user_id
  ORDER BY fs.total_stamps DESC, fs.unique_vendors DESC
  LIMIT limit_count;
END;
$;

-- Trigger to update user profile when stamps are added
CREATE OR REPLACE FUNCTION update_profile_on_stamp()
RETURNS TRIGGER AS $
BEGIN
  -- Award points for the new stamp
  PERFORM update_user_points(NEW.user_id, COALESCE(NEW.points_earned, 10));
  
  -- Check for new achievements
  PERFORM check_and_award_achievements(NEW.user_id);
  
  RETURN NEW;
END;
$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_profile_on_stamp
  AFTER INSERT ON user_stamps
  FOR EACH ROW
  EXECUTE FUNCTION update_profile_on_stamp();

-- Update trigger for user_profiles
CREATE TRIGGER update_user_profiles_updated_at 
  BEFORE UPDATE ON user_profiles 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();
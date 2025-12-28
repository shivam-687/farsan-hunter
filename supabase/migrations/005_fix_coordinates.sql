-- Fix coordinates for sample places in India
-- The coordinates were correct, but let's ensure they're properly formatted

-- Update Manek Chowk Food Market (Ahmedabad)
UPDATE places 
SET location = ST_GeogFromText('POINT(72.5850 23.0225)')
WHERE name = 'Manek Chowk Food Market';

-- Update Law Garden Night Market (Ahmedabad)  
UPDATE places
SET location = ST_GeogFromText('POINT(72.5714 23.0365)')
WHERE name = 'Law Garden Night Market';

-- Update Swaminarayan Akshardham Food Court (Gandhinagar)
UPDATE places
SET location = ST_GeogFromText('POINT(72.6369 23.0726)')
WHERE name = 'Swaminarayan Akshardham Food Court';

-- Add some more sample places in different Indian cities for testing
INSERT INTO places (name, location, address, specialties, operating_hours, cultural_context) VALUES
(
  'Chandni Chowk Street Food',
  ST_GeogFromText('POINT(77.2300 28.6562)'),
  'Chandni Chowk, Delhi 110006',
  '["chole bhature", "paranthas", "jalebi", "lassi", "chaat"]'::jsonb,
  '{"monday": "08:00-22:00", "tuesday": "08:00-22:00", "wednesday": "08:00-22:00", "thursday": "08:00-22:00", "friday": "08:00-22:00", "saturday": "08:00-22:00", "sunday": "08:00-22:00"}'::jsonb,
  'Historic food street in Old Delhi, famous for traditional North Indian street food and centuries-old recipes.'
),
(
  'Mohammed Ali Road Food Street',
  ST_GeogFromText('POINT(72.8311 18.9647)'),
  'Mohammed Ali Road, Mumbai, Maharashtra 400003',
  '["biryani", "kebabs", "haleem", "malpua", "sheer khurma"]'::jsonb,
  '{"monday": "19:00-02:00", "tuesday": "19:00-02:00", "wednesday": "19:00-02:00", "thursday": "19:00-02:00", "friday": "19:00-02:00", "saturday": "19:00-02:00", "sunday": "19:00-02:00"}'::jsonb,
  'Famous Muslim food street in Mumbai, especially popular during Ramadan for authentic Mughlai cuisine.'
),
(
  'VV Puram Food Street',
  ST_GeogFromText('POINT(77.5773 12.9279)'),
  'VV Puram, Bangalore, Karnataka 560004',
  '["dosa", "idli", "vada", "filter coffee", "masala puri"]'::jsonb,
  '{"monday": "06:00-22:00", "tuesday": "06:00-22:00", "wednesday": "06:00-22:00", "thursday": "06:00-22:00", "friday": "06:00-22:00", "saturday": "06:00-22:00", "sunday": "06:00-22:00"}'::jsonb,
  'Popular South Indian food street in Bangalore, known for authentic Karnataka breakfast and snacks.'
);
-- Add category and tags to bets if not exists
ALTER TABLE bets ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE bets ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'community_vote';

-- Create events table for sports/scheduled events
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id TEXT UNIQUE,
  league TEXT NOT NULL, -- 'NBA', 'NFL', 'NHL', 'MLB', 'UFC', 'Esports', etc
  event_type TEXT DEFAULT 'sports', -- 'sports', 'awards', 'earnings', etc
  title TEXT NOT NULL,
  home_team TEXT,
  away_team TEXT,
  home_score INT,
  away_score INT,
  start_time TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'scheduled', -- 'scheduled', 'live', 'finished', 'postponed', 'cancelled'
  live_state JSONB, -- {period: 'Q3', clock: '5:23', possession: 'home'}
  location TEXT,
  venue TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_events_league ON events(league);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_start_time ON events(start_time);

-- Link bets to events
ALTER TABLE bets ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES events(id);
CREATE INDEX IF NOT EXISTS idx_bets_event ON bets(event_id);

-- Create reposts table
CREATE TABLE IF NOT EXISTS reposts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, bet_id)
);

CREATE INDEX idx_reposts_user ON reposts(user_id);
CREATE INDEX idx_reposts_bet ON reposts(bet_id);
CREATE INDEX idx_reposts_created ON reposts(created_at DESC);

-- Add location fields to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS location_opt_in BOOLEAN DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS country TEXT;

-- Add bet location (where bet was created)
ALTER TABLE bets ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8);
ALTER TABLE bets ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8);
ALTER TABLE bets ADD COLUMN IF NOT EXISTS location_name TEXT;

-- Create function to calculate trending score
CREATE OR REPLACE FUNCTION calculate_trending_score(
  bet_row bets,
  joins_count INT,
  comments_count INT,
  shares_count INT,
  votes_count INT,
  likes_count INT
) RETURNS DECIMAL AS $$
DECLARE
  base_score DECIMAL;
  recency_boost DECIMAL;
  velocity_factor DECIMAL;
  age_hours DECIMAL;
BEGIN
  -- Base score: joins*3 + comments*2 + shares*4 + votes*2 + likes*1
  base_score := (joins_count * 3) + (comments_count * 2) + (shares_count * 4) + (votes_count * 2) + (likes_count * 1);
  
  -- Recency boost (newer content boosted)
  age_hours := EXTRACT(EPOCH FROM (NOW() - bet_row.created_at)) / 3600;
  recency_boost := CASE
    WHEN age_hours < 1 THEN 2.0
    WHEN age_hours < 6 THEN 1.5
    WHEN age_hours < 24 THEN 1.2
    WHEN age_hours < 72 THEN 1.0
    ELSE 0.8
  END;
  
  -- Velocity factor (fast growth)
  velocity_factor := CASE
    WHEN age_hours > 0 THEN (base_score / GREATEST(age_hours, 0.5))
    ELSE base_score
  END;
  
  RETURN base_score * recency_boost * (1 + (velocity_factor / 100));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Add indexes for feed queries
CREATE INDEX IF NOT EXISTS idx_bets_status_created ON bets(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bets_category ON bets(category);
CREATE INDEX IF NOT EXISTS idx_bets_creator_created ON bets(creator_id, created_at DESC);

-- Update bet categories for existing bets
UPDATE bets SET category = 'general' WHERE category IS NULL;
UPDATE bets SET source_type = 'community_vote' WHERE source_type IS NULL;

COMMENT ON TABLE events IS 'Sports and scheduled events for live betting';
COMMENT ON TABLE reposts IS 'User reposts of bets for social sharing';
COMMENT ON COLUMN bets.source_type IS 'Resolution method: community_vote, official_stats, or both';

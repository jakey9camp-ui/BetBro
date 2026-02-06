-- Create seasons table
CREATE TABLE seasons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  season_number INTEGER NOT NULL UNIQUE,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create trophy events table
CREATE TABLE trophy_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  bet_id UUID REFERENCES bets(id) ON DELETE SET NULL,
  season_id UUID NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('roller', 'sharp')),
  trophies_earned INTEGER NOT NULL DEFAULT 0,
  bet_amount DECIMAL(10,2),
  odds_percentage DECIMAL(5,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add trophy fields to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS broameter_score INTEGER DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS season_trophies INTEGER DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lifetime_trophies INTEGER DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS rank TEXT DEFAULT 'Bronze';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_season_id UUID REFERENCES seasons(id);

-- Indexes
CREATE INDEX idx_trophy_events_user ON trophy_events(user_id);
CREATE INDEX idx_trophy_events_season ON trophy_events(season_id);
CREATE INDEX idx_trophy_events_bet ON trophy_events(bet_id);
CREATE INDEX idx_seasons_active ON seasons(is_active);

-- RLS Policies
ALTER TABLE seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE trophy_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view seasons" ON seasons
  FOR SELECT USING (true);

CREATE POLICY "Anyone can view trophy events" ON trophy_events
  FOR SELECT USING (true);

CREATE POLICY "Users can create own trophy events" ON trophy_events
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Function to calculate rank based on season trophies
CREATE OR REPLACE FUNCTION calculate_rank(trophies INTEGER)
RETURNS TEXT AS $$
BEGIN
  IF trophies >= 1000 THEN RETURN 'Wizard';
  ELSIF trophies >= 750 THEN RETURN 'Diamond';
  ELSIF trophies >= 500 THEN RETURN 'Platinum';
  ELSIF trophies >= 300 THEN RETURN 'Gold';
  ELSIF trophies >= 150 THEN RETURN 'Silver';
  ELSE RETURN 'Bronze';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update user trophies
CREATE OR REPLACE FUNCTION update_user_trophies()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET 
    season_trophies = season_trophies + NEW.trophies_earned,
    lifetime_trophies = lifetime_trophies + NEW.trophies_earned,
    rank = calculate_rank(season_trophies + NEW.trophies_earned)
  WHERE id = NEW.user_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_trophies_trigger
AFTER INSERT ON trophy_events
FOR EACH ROW EXECUTE FUNCTION update_user_trophies();

-- Insert initial season (3 months from now)
INSERT INTO seasons (season_number, start_date, end_date, is_active)
VALUES (
  1,
  NOW(),
  NOW() + INTERVAL '3 months',
  true
);

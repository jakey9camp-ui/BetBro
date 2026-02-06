-- Update existing profiles to have default trophy values
UPDATE profiles
SET 
  broameter_score = COALESCE(broameter_score, 0),
  season_trophies = COALESCE(season_trophies, 0),
  lifetime_trophies = COALESCE(lifetime_trophies, 0),
  rank = COALESCE(rank, 'Bronze')
WHERE broameter_score IS NULL OR season_trophies IS NULL OR lifetime_trophies IS NULL OR rank IS NULL;

-- Rename bro_meter column to broameter_score if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'bro_meter'
  ) THEN
    -- Copy data from old column to new if new doesn't have data
    UPDATE profiles SET broameter_score = bro_meter WHERE broameter_score = 0 AND bro_meter > 0;
    -- Drop old column
    ALTER TABLE profiles DROP COLUMN bro_meter;
  END IF;
END $$;

-- Rename trophy_total to lifetime_trophies if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'trophy_total'
  ) THEN
    -- Copy data from old column to new if new doesn't have data
    UPDATE profiles SET lifetime_trophies = trophy_total WHERE lifetime_trophies = 0 AND trophy_total > 0;
    UPDATE profiles SET season_trophies = trophy_total WHERE season_trophies = 0 AND trophy_total > 0;
    -- Drop old column
    ALTER TABLE profiles DROP COLUMN trophy_total;
  END IF;
END $$;

-- Drop league_rank if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'league_rank'
  ) THEN
    ALTER TABLE profiles DROP COLUMN league_rank;
  END IF;
END $$;

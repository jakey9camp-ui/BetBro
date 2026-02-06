-- Add creator media and notes columns to bets table
ALTER TABLE bets
ADD COLUMN IF NOT EXISTS creator_media_url TEXT,
ADD COLUMN IF NOT EXISTS creator_notes TEXT,
ADD COLUMN IF NOT EXISTS actual_end_time TIMESTAMPTZ;

-- Add comment
COMMENT ON COLUMN bets.creator_media_url IS 'Media URL uploaded by creator when ending bet';
COMMENT ON COLUMN bets.creator_notes IS 'Notes added by creator when ending bet';
COMMENT ON COLUMN bets.actual_end_time IS 'Actual time when bet was ended (may be before scheduled end_time)';

-- Add bet style and duration fields to bets table
ALTER TABLE bets ADD COLUMN IF NOT EXISTS bet_style TEXT CHECK (bet_style IN ('FLASH', 'PLAY'));
ALTER TABLE bets ADD COLUMN IF NOT EXISTS bet_duration_seconds INTEGER;

-- Update existing bets to have bet_style based on duration
UPDATE bets 
SET bet_style = CASE 
  WHEN EXTRACT(EPOCH FROM (end_time - start_time)) < 3600 THEN 'FLASH'
  ELSE 'PLAY'
END
WHERE bet_style IS NULL;

UPDATE bets
SET bet_duration_seconds = EXTRACT(EPOCH FROM (end_time - start_time))
WHERE bet_duration_seconds IS NULL;

-- Create punishments table
CREATE TABLE IF NOT EXISTS punishments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  punishment_text TEXT NOT NULL,
  applies_to TEXT NOT NULL CHECK (applies_to IN ('loser', 'winner', 'all')),
  due_time TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed', 'failed', 'rejected')),
  fairness_vote_started_at TIMESTAMPTZ,
  fairness_vote_ended_at TIMESTAMPTZ,
  completion_vote_started_at TIMESTAMPTZ,
  completion_vote_ended_at TIMESTAMPTZ,
  marked_completed_at TIMESTAMPTZ,
  marked_completed_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create punishment fairness votes table
CREATE TABLE IF NOT EXISTS punishment_fairness_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  punishment_id UUID NOT NULL REFERENCES punishments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  vote TEXT NOT NULL CHECK (vote IN ('fair', 'not_fair')),
  voted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(punishment_id, user_id)
);

-- Create punishment completion votes table
CREATE TABLE IF NOT EXISTS punishment_completion_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  punishment_id UUID NOT NULL REFERENCES punishments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  vote TEXT NOT NULL CHECK (vote IN ('completed', 'not_completed')),
  voted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(punishment_id, user_id)
);

-- Create bet tags table for user tagging
CREATE TABLE IF NOT EXISTS bet_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  tagged_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(bet_id, tagged_user_id)
);

-- Create bribes table if not exists
CREATE TABLE IF NOT EXISTS bribes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  briber_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_option_id TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paid', 'refunded')),
  tagged_users_only BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add tagged_users_only column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'bribes' AND column_name = 'tagged_users_only'
  ) THEN
    ALTER TABLE bribes ADD COLUMN tagged_users_only BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_punishments_bet_id ON punishments(bet_id);
CREATE INDEX IF NOT EXISTS idx_punishments_status ON punishments(status);
CREATE INDEX IF NOT EXISTS idx_punishment_fairness_votes_punishment_id ON punishment_fairness_votes(punishment_id);
CREATE INDEX IF NOT EXISTS idx_punishment_completion_votes_punishment_id ON punishment_completion_votes(punishment_id);
CREATE INDEX IF NOT EXISTS idx_bet_tags_bet_id ON bet_tags(bet_id);
CREATE INDEX IF NOT EXISTS idx_bet_tags_tagged_user_id ON bet_tags(tagged_user_id);
CREATE INDEX IF NOT EXISTS idx_bribes_bet_id ON bribes(bet_id);
CREATE INDEX IF NOT EXISTS idx_bets_bet_style ON bets(bet_style);

-- RLS Policies for punishments
ALTER TABLE punishments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view punishments" ON punishments;
CREATE POLICY "Anyone can view punishments" ON punishments
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Bet creator can create punishments" ON punishments;
CREATE POLICY "Bet creator can create punishments" ON punishments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM bets WHERE bets.id = bet_id AND bets.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Bet creator and losers can update punishments" ON punishments;
CREATE POLICY "Bet creator and losers can update punishments" ON punishments
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM bets WHERE bets.id = bet_id AND bets.creator_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM bet_participations bp
      JOIN bets b ON b.id = bp.bet_id
      WHERE bp.bet_id = bet_id 
      AND bp.user_id = auth.uid()
      AND bp.side_chosen != b.winning_option_id
    )
  );

-- RLS Policies for punishment votes
ALTER TABLE punishment_fairness_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE punishment_completion_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view fairness votes" ON punishment_fairness_votes;
CREATE POLICY "Anyone can view fairness votes" ON punishment_fairness_votes
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Bet participants can vote on fairness" ON punishment_fairness_votes;
CREATE POLICY "Bet participants can vote on fairness" ON punishment_fairness_votes
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM punishments p
      JOIN bet_participations bp ON bp.bet_id = p.bet_id
      WHERE p.id = punishment_id AND bp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Anyone can view completion votes" ON punishment_completion_votes;
CREATE POLICY "Anyone can view completion votes" ON punishment_completion_votes
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Bet participants can vote on completion" ON punishment_completion_votes;
CREATE POLICY "Bet participants can vote on completion" ON punishment_completion_votes
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM punishments p
      JOIN bet_participations bp ON bp.bet_id = p.bet_id
      WHERE p.id = punishment_id AND bp.user_id = auth.uid()
    )
  );

-- RLS Policies for bet tags
ALTER TABLE bet_tags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view bet tags" ON bet_tags;
CREATE POLICY "Anyone can view bet tags" ON bet_tags
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Bet creator can tag users" ON bet_tags;
CREATE POLICY "Bet creator can tag users" ON bet_tags
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM bets WHERE bets.id = bet_id AND bets.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete own tags" ON bet_tags;
CREATE POLICY "Users can delete own tags" ON bet_tags
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM bets WHERE bets.id = bet_id AND bets.creator_id = auth.uid()
    )
  );

-- RLS Policies for bribes
ALTER TABLE bribes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view bribes" ON bribes;
CREATE POLICY "Anyone can view bribes" ON bribes
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can create bribes" ON bribes;
CREATE POLICY "Users can create bribes" ON bribes
  FOR INSERT WITH CHECK (briber_id = auth.uid());

DROP POLICY IF EXISTS "Briber can update own bribes" ON bribes;
CREATE POLICY "Briber can update own bribes" ON bribes
  FOR UPDATE USING (briber_id = auth.uid());

-- Function to calculate bet style based on duration
CREATE OR REPLACE FUNCTION calculate_bet_style(start_at TIMESTAMPTZ, end_at TIMESTAMPTZ)
RETURNS TEXT AS $$
DECLARE
  duration_seconds INTEGER;
BEGIN
  duration_seconds := EXTRACT(EPOCH FROM (end_at - start_at));
  IF duration_seconds < 3600 THEN
    RETURN 'FLASH';
  ELSE
    RETURN 'PLAY';
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Trigger to auto-calculate bet style on insert/update
CREATE OR REPLACE FUNCTION set_bet_style()
RETURNS TRIGGER AS $$
BEGIN
  NEW.bet_duration_seconds := EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time));
  NEW.bet_style := calculate_bet_style(NEW.start_time, NEW.end_time);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_bet_style ON bets;
CREATE TRIGGER trigger_set_bet_style
  BEFORE INSERT OR UPDATE OF start_time, end_time ON bets
  FOR EACH ROW
  EXECUTE FUNCTION set_bet_style();

-- Function to check if user is tagged in bet
CREATE OR REPLACE FUNCTION is_user_tagged_in_bet(p_bet_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM bet_tags 
    WHERE bet_id = p_bet_id AND tagged_user_id = p_user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get punishment for bet
CREATE OR REPLACE FUNCTION get_bet_punishment(p_bet_id UUID)
RETURNS TABLE (
  id UUID,
  punishment_text TEXT,
  applies_to TEXT,
  due_time TIMESTAMPTZ,
  status TEXT,
  fairness_vote_started_at TIMESTAMPTZ,
  fairness_vote_ended_at TIMESTAMPTZ,
  completion_vote_started_at TIMESTAMPTZ,
  completion_vote_ended_at TIMESTAMPTZ,
  fair_votes BIGINT,
  not_fair_votes BIGINT,
  completed_votes BIGINT,
  not_completed_votes BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.punishment_text,
    p.applies_to,
    p.due_time,
    p.status,
    p.fairness_vote_started_at,
    p.fairness_vote_ended_at,
    p.completion_vote_started_at,
    p.completion_vote_ended_at,
    (SELECT COUNT(*) FROM punishment_fairness_votes WHERE punishment_id = p.id AND vote = 'fair'),
    (SELECT COUNT(*) FROM punishment_fairness_votes WHERE punishment_id = p.id AND vote = 'not_fair'),
    (SELECT COUNT(*) FROM punishment_completion_votes WHERE punishment_id = p.id AND vote = 'completed'),
    (SELECT COUNT(*) FROM punishment_completion_votes WHERE punishment_id = p.id AND vote = 'not_completed')
  FROM punishments p
  WHERE p.bet_id = p_bet_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
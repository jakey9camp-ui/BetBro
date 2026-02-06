-- Create broameter_changes table to track all score changes
CREATE TABLE IF NOT EXISTS broameter_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref_type TEXT NOT NULL CHECK (ref_type IN ('BET', 'BRIBE', 'PUNISHMENT', 'RATING', 'LOAN', 'VOTE')),
  ref_id UUID,
  score_before INTEGER NOT NULL,
  score_after INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_broameter_changes_user_id ON broameter_changes(user_id);
CREATE INDEX IF NOT EXISTS idx_broameter_changes_ref_type ON broameter_changes(ref_type);
CREATE INDEX IF NOT EXISTS idx_broameter_changes_created_at ON broameter_changes(created_at);

-- RLS for broameter_changes
ALTER TABLE broameter_changes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view broameter changes" ON broameter_changes;
CREATE POLICY "Anyone can view broameter changes" ON broameter_changes
  FOR SELECT USING (true);

-- Centralized function to apply Broameter delta
CREATE OR REPLACE FUNCTION apply_broameter_delta(
  p_user_id UUID,
  p_delta INTEGER,
  p_reason TEXT,
  p_ref_type TEXT,
  p_ref_id UUID DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_current_score INTEGER;
  v_new_score INTEGER;
BEGIN
  -- Get current score
  SELECT broameter_score INTO v_current_score
  FROM profiles
  WHERE id = p_user_id;

  -- Calculate new score (min 0, max 1000)
  v_new_score := GREATEST(0, LEAST(1000, v_current_score + p_delta));

  -- Update profile
  UPDATE profiles
  SET broameter_score = v_new_score,
      updated_at = NOW()
  WHERE id = p_user_id;

  -- Log the change
  INSERT INTO broameter_changes (user_id, delta, reason, ref_type, ref_id, score_before, score_after)
  VALUES (p_user_id, p_delta, p_reason, p_ref_type, p_ref_id, v_current_score, v_new_score);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to apply Broameter changes for bet completion
CREATE OR REPLACE FUNCTION apply_bet_completion_broameter(p_bet_id UUID)
RETURNS void AS $$
DECLARE
  v_participant RECORD;
  v_creator_id UUID;
BEGIN
  -- Get creator
  SELECT creator_id INTO v_creator_id FROM bets WHERE id = p_bet_id;

  -- +1 for all participants
  FOR v_participant IN 
    SELECT DISTINCT user_id FROM bet_participations WHERE bet_id = p_bet_id
  LOOP
    PERFORM apply_broameter_delta(
      v_participant.user_id,
      1,
      'bet_completed',
      'BET',
      p_bet_id
    );
  END LOOP;

  -- +4 for creator (in addition to +1 if they participated)
  PERFORM apply_broameter_delta(
    v_creator_id,
    4,
    'bet_creator_bonus',
    'BET',
    p_bet_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to apply Broameter changes for bet failure/refund
CREATE OR REPLACE FUNCTION apply_bet_failure_broameter(p_bet_id UUID)
RETURNS void AS $$
DECLARE
  v_participant RECORD;
BEGIN
  -- -1 for all participants
  FOR v_participant IN 
    SELECT DISTINCT user_id FROM bet_participations WHERE bet_id = p_bet_id
  LOOP
    PERFORM apply_broameter_delta(
      v_participant.user_id,
      -1,
      'bet_failed_refund',
      'BET',
      p_bet_id
    );
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to apply Broameter changes for late vote
CREATE OR REPLACE FUNCTION apply_late_vote_penalty(p_user_id UUID, p_bet_id UUID)
RETURNS void AS $$
BEGIN
  PERFORM apply_broameter_delta(
    p_user_id,
    -1,
    'late_vote',
    'VOTE',
    p_bet_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to apply Broameter changes for punishment completion
CREATE OR REPLACE FUNCTION apply_punishment_completion_broameter(
  p_punishment_id UUID,
  p_completed BOOLEAN
)
RETURNS void AS $$
DECLARE
  v_bet_id UUID;
  v_applies_to TEXT;
  v_loser RECORD;
  v_winner RECORD;
  v_winning_option_id TEXT;
BEGIN
  -- Get punishment details
  SELECT bet_id, applies_to INTO v_bet_id, v_applies_to
  FROM punishments
  WHERE id = p_punishment_id;

  -- Get winning option
  SELECT winning_option_id INTO v_winning_option_id
  FROM bets
  WHERE id = v_bet_id;

  IF p_completed THEN
    -- +12 for completing punishment
    IF v_applies_to = 'loser' THEN
      FOR v_loser IN 
        SELECT DISTINCT user_id 
        FROM bet_participations 
        WHERE bet_id = v_bet_id AND side_chosen != v_winning_option_id
      LOOP
        PERFORM apply_broameter_delta(
          v_loser.user_id,
          12,
          'punishment_completed',
          'PUNISHMENT',
          p_punishment_id
        );
      END LOOP;
    ELSIF v_applies_to = 'winner' THEN
      FOR v_winner IN 
        SELECT DISTINCT user_id 
        FROM bet_participations 
        WHERE bet_id = v_bet_id AND side_chosen = v_winning_option_id
      LOOP
        PERFORM apply_broameter_delta(
          v_winner.user_id,
          12,
          'punishment_completed',
          'PUNISHMENT',
          p_punishment_id
        );
      END LOOP;
    ELSE -- 'all'
      FOR v_loser IN 
        SELECT DISTINCT user_id FROM bet_participations WHERE bet_id = v_bet_id
      LOOP
        PERFORM apply_broameter_delta(
          v_loser.user_id,
          12,
          'punishment_completed',
          'PUNISHMENT',
          p_punishment_id
        );
      END LOOP;
    END IF;
  ELSE
    -- -12 for failing punishment
    IF v_applies_to = 'loser' THEN
      FOR v_loser IN 
        SELECT DISTINCT user_id 
        FROM bet_participations 
        WHERE bet_id = v_bet_id AND side_chosen != v_winning_option_id
      LOOP
        PERFORM apply_broameter_delta(
          v_loser.user_id,
          -12,
          'punishment_failed',
          'PUNISHMENT',
          p_punishment_id
        );
      END LOOP;
    ELSIF v_applies_to = 'winner' THEN
      FOR v_winner IN 
        SELECT DISTINCT user_id 
        FROM bet_participations 
        WHERE bet_id = v_bet_id AND side_chosen = v_winning_option_id
      LOOP
        PERFORM apply_broameter_delta(
          v_winner.user_id,
          -12,
          'punishment_failed',
          'PUNISHMENT',
          p_punishment_id
        );
      END LOOP;
    ELSE -- 'all'
      FOR v_loser IN 
        SELECT DISTINCT user_id FROM bet_participations WHERE bet_id = v_bet_id
      LOOP
        PERFORM apply_broameter_delta(
          v_loser.user_id,
          -12,
          'punishment_failed',
          'PUNISHMENT',
          p_punishment_id
        );
      END LOOP;
    END IF;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- Update existing data to map old statuses to new ones
UPDATE bets SET status = 'ended_pending_vote' WHERE status = 'locked';
UPDATE bets SET status = 'closed_success' WHERE status = 'resolved';

-- Add voting window fields
ALTER TABLE bets
ADD COLUMN IF NOT EXISTS vote_close_time TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS resolution_type TEXT,
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;

-- Add comment
COMMENT ON COLUMN bets.vote_close_time IS '1 hour after bet ends - voting deadline';
COMMENT ON COLUMN bets.resolution_type IS 'consensus, dispute, or timeout';

-- Update notification trigger to use new status
DROP TRIGGER IF EXISTS bet_end_notification_trigger ON bets;

CREATE OR REPLACE FUNCTION notify_participants_on_bet_end()
RETURNS TRIGGER AS $$
BEGIN
  -- Trigger when status changes to 'ended_pending_vote'
  IF NEW.status = 'ended_pending_vote' AND (OLD.status IS NULL OR OLD.status != 'ended_pending_vote') THEN
    -- Insert notifications for all participants (including creator if they participated)
    INSERT INTO notifications (user_id, type, title, message, related_bet_id, created_at)
    SELECT DISTINCT
      bp.user_id,
      'bet_ended',
      'Bet Ended — Vote Required',
      'The bet "' || NEW.title || '" has ended. You have 1 hour to cast your vote on the outcome.',
      NEW.id,
      NOW()
    FROM bet_participations bp
    WHERE bp.bet_id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bet_end_notification_trigger
  AFTER UPDATE ON bets
  FOR EACH ROW
  EXECUTE FUNCTION notify_participants_on_bet_end();

-- Create function to check if all participants have voted
CREATE OR REPLACE FUNCTION check_all_voted(bet_id_param UUID)
RETURNS BOOLEAN AS $$
DECLARE
  participant_count INT;
  vote_count INT;
BEGIN
  -- Count participants
  SELECT COUNT(DISTINCT user_id) INTO participant_count
  FROM bet_participations
  WHERE bet_id = bet_id_param;
  
  -- Count votes
  SELECT COUNT(DISTINCT user_id) INTO vote_count
  FROM votes
  WHERE bet_id = bet_id_param;
  
  RETURN participant_count = vote_count AND participant_count > 0;
END;
$$ LANGUAGE plpgsql;

-- Create index for faster vote counting
CREATE INDEX IF NOT EXISTS idx_votes_bet_user ON votes(bet_id, user_id);
CREATE INDEX IF NOT EXISTS idx_bets_status_vote_close ON bets(status, vote_close_time);

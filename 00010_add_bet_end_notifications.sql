-- Create function to notify participants when bet ends
CREATE OR REPLACE FUNCTION notify_participants_on_bet_end()
RETURNS TRIGGER AS $$
BEGIN
  -- Only trigger when status changes to 'locked'
  IF NEW.status = 'locked' AND OLD.status != 'locked' THEN
    -- Insert notifications for all participants
    INSERT INTO notifications (user_id, type, title, message, related_bet_id, created_at)
    SELECT 
      bp.user_id,
      'bet_ended',
      'Bet Ended - Vote Now!',
      'The bet "' || NEW.title || '" has ended. Cast your vote on the outcome and optionally submit evidence.',
      NEW.id,
      NOW()
    FROM bet_participations bp
    WHERE bp.bet_id = NEW.id
    AND bp.user_id != NEW.creator_id; -- Don't notify creator
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS bet_end_notification_trigger ON bets;
CREATE TRIGGER bet_end_notification_trigger
  AFTER UPDATE ON bets
  FOR EACH ROW
  EXECUTE FUNCTION notify_participants_on_bet_end();

-- Add index for faster notification queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread 
  ON notifications(user_id, is_read, created_at DESC);

-- Add index for bet participations lookup
CREATE INDEX IF NOT EXISTS idx_bet_participations_bet_user 
  ON bet_participations(bet_id, user_id);

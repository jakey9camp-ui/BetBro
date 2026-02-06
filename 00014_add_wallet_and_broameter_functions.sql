-- Function to add/subtract from wallet
CREATE OR REPLACE FUNCTION add_to_wallet(user_id_param UUID, amount_param NUMERIC)
RETURNS VOID AS $$
BEGIN
  UPDATE wallets
  SET brobucks_balance = brobucks_balance + amount_param
  WHERE user_id = user_id_param;
  
  -- Create wallet if doesn't exist
  IF NOT FOUND THEN
    INSERT INTO wallets (user_id, brobucks_balance)
    VALUES (user_id_param, amount_param);
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update broameter score (with 0-1000 bounds)
CREATE OR REPLACE FUNCTION update_broameter(user_id_param UUID, change_param INT)
RETURNS VOID AS $$
BEGIN
  UPDATE profiles
  SET broameter_score = GREATEST(0, LEAST(1000, broameter_score + change_param))
  WHERE id = user_id_param;
END;
$$ LANGUAGE plpgsql;

-- Add winning_option_id to bets table
ALTER TABLE bets
ADD COLUMN IF NOT EXISTS winning_option_id TEXT;

COMMENT ON COLUMN bets.winning_option_id IS 'The option ID that won (for consensus resolution)';

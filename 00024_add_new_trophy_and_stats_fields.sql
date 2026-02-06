-- Add new trophy and stats fields to profiles table
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS roller_trophies INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS sharp_trophies INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS win_loss_rate DECIMAL(4,3) DEFAULT 0.000,
ADD COLUMN IF NOT EXISTS total_money_moved DECIMAL(12,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS numeric_rank INTEGER DEFAULT 0;

-- Add comments for documentation
COMMENT ON COLUMN profiles.roller_trophies IS 'Risk-based trophies earned from betting larger amounts';
COMMENT ON COLUMN profiles.sharp_trophies IS 'Odds-based trophies earned from winning harder bets';
COMMENT ON COLUMN profiles.win_loss_rate IS 'Win/Loss rate from 0.0 to 1.0';
COMMENT ON COLUMN profiles.total_money_moved IS 'Total money moved through account for transparency';
COMMENT ON COLUMN profiles.numeric_rank IS 'Numeric ranking position (e.g., #128)';

-- Update existing profiles to have default values
UPDATE profiles
SET 
  roller_trophies = 0,
  sharp_trophies = 0,
  win_loss_rate = 0.000,
  total_money_moved = 0.00,
  numeric_rank = 0
WHERE roller_trophies IS NULL;
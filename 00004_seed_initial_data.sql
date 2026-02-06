-- Insert default interests
INSERT INTO interests (name) VALUES
  ('Sports'),
  ('Gaming'),
  ('Entertainment'),
  ('Politics'),
  ('Technology'),
  ('Finance'),
  ('Food'),
  ('Travel'),
  ('Fitness'),
  ('Music')
ON CONFLICT (name) DO NOTHING;

-- Insert default achievements
INSERT INTO achievements (name, description, icon, trophy_value) VALUES
  ('First Bet', 'Created your first bet', '🎯', 10),
  ('First Win', 'Won your first bet', '🏆', 15),
  ('Winning Streak', 'Won 5 bets in a row', '🔥', 25),
  ('Trusted Bro', 'Reached Bro Meter 750', '⭐', 30),
  ('Social Butterfly', 'Followed 50 users', '🦋', 20),
  ('Evidence Master', 'Submitted evidence 10 times', '📸', 20),
  ('Vote Champion', 'Voted on 100 bets', '🗳️', 25),
  ('Big Spender', 'Staked 10,000 BroBucks total', '💰', 35),
  ('Clan Leader', 'Joined a clan', '🛡️', 15),
  ('Legend', 'Reached Wizard league', '🧙', 50)
ON CONFLICT (name) DO NOTHING;
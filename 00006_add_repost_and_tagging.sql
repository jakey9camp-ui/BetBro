-- Add repost tracking
CREATE TABLE bet_reposts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reposted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(bet_id, user_id)
);

-- Add bet tags (for @mentions)
CREATE TABLE bet_tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  tagged_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tagged_by_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  hidden_by_user BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(bet_id, tagged_user_id)
);

-- Indexes
CREATE INDEX idx_bet_reposts_user ON bet_reposts(user_id);
CREATE INDEX idx_bet_reposts_bet ON bet_reposts(bet_id);
CREATE INDEX idx_bet_tags_tagged_user ON bet_tags(tagged_user_id);
CREATE INDEX idx_bet_tags_bet ON bet_tags(bet_id);

-- RLS Policies
ALTER TABLE bet_reposts ENABLE ROW LEVEL SECURITY;
ALTER TABLE bet_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view reposts" ON bet_reposts
  FOR SELECT USING (true);

CREATE POLICY "Users can manage own reposts" ON bet_reposts
  FOR ALL TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view tags" ON bet_tags
  FOR SELECT USING (true);

CREATE POLICY "Users can create tags" ON bet_tags
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = tagged_by_user_id);

CREATE POLICY "Tagged users can hide tags" ON bet_tags
  FOR UPDATE TO authenticated USING (auth.uid() = tagged_user_id)
  WITH CHECK (auth.uid() = tagged_user_id);

-- Add repost count to bets
ALTER TABLE bets ADD COLUMN repost_count INTEGER DEFAULT 0;

-- Function to update repost count
CREATE OR REPLACE FUNCTION update_bet_repost_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE bets SET repost_count = repost_count + 1 WHERE id = NEW.bet_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE bets SET repost_count = repost_count - 1 WHERE id = OLD.bet_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_repost_count_trigger
AFTER INSERT OR DELETE ON bet_reposts
FOR EACH ROW EXECUTE FUNCTION update_bet_repost_count();

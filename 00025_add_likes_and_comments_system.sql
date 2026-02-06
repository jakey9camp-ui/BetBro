-- Add like_count and comment_count to bets table
ALTER TABLE bets 
ADD COLUMN IF NOT EXISTS like_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS comment_count INTEGER DEFAULT 0;

-- Create bet_likes table
CREATE TABLE IF NOT EXISTS bet_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, bet_id)
);

CREATE INDEX IF NOT EXISTS idx_bet_likes_bet_id ON bet_likes(bet_id);
CREATE INDEX IF NOT EXISTS idx_bet_likes_user_id ON bet_likes(user_id);

-- Create bet_comments table
CREATE TABLE IF NOT EXISTS bet_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bet_comments_bet_id ON bet_comments(bet_id);
CREATE INDEX IF NOT EXISTS idx_bet_comments_user_id ON bet_comments(user_id);

-- RLS Policies for bet_likes
ALTER TABLE bet_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view likes" ON bet_likes;
CREATE POLICY "Anyone can view likes"
  ON bet_likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can like bets" ON bet_likes;
CREATE POLICY "Users can like bets"
  ON bet_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can unlike their own likes" ON bet_likes;
CREATE POLICY "Users can unlike their own likes"
  ON bet_likes FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for bet_comments
ALTER TABLE bet_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view comments" ON bet_comments;
CREATE POLICY "Anyone can view comments"
  ON bet_comments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can comment" ON bet_comments;
CREATE POLICY "Authenticated users can comment"
  ON bet_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own comments" ON bet_comments;
CREATE POLICY "Users can delete their own comments"
  ON bet_comments FOR DELETE
  USING (auth.uid() = user_id);

-- Function to update like count
CREATE OR REPLACE FUNCTION update_bet_like_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE bets SET like_count = like_count + 1 WHERE id = NEW.bet_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE bets SET like_count = GREATEST(0, like_count - 1) WHERE id = OLD.bet_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_bet_like_count ON bet_likes;
CREATE TRIGGER trigger_update_bet_like_count
AFTER INSERT OR DELETE ON bet_likes
FOR EACH ROW EXECUTE FUNCTION update_bet_like_count();

-- Function to update comment count
CREATE OR REPLACE FUNCTION update_bet_comment_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE bets SET comment_count = comment_count + 1 WHERE id = NEW.bet_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE bets SET comment_count = GREATEST(0, comment_count - 1) WHERE id = OLD.bet_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_bet_comment_count ON bet_comments;
CREATE TRIGGER trigger_update_bet_comment_count
AFTER INSERT OR DELETE ON bet_comments
FOR EACH ROW EXECUTE FUNCTION update_bet_comment_count();
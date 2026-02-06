-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clans ENABLE ROW LEVEL SECURITY;
ALTER TABLE bets ENABLE ROW LEVEL SECURITY;
ALTER TABLE bet_participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE bet_interactions ENABLE ROW LEVEL SECURITY;

-- Helper function to check admin
CREATE OR REPLACE FUNCTION is_admin(uid uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = uid AND p.role = 'admin'::user_role
  );
$$;

-- Profiles policies
CREATE POLICY "Anyone can view public profiles" ON profiles
  FOR SELECT USING (is_public = true OR auth.uid() = id OR is_admin(auth.uid()));

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id)
  WITH CHECK (role IS NOT DISTINCT FROM (SELECT role FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Admins have full access to profiles" ON profiles
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Clans policies
CREATE POLICY "Anyone can view clans" ON clans FOR SELECT USING (true);
CREATE POLICY "Admins can manage clans" ON clans FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Bets policies
CREATE POLICY "Anyone can view public bets" ON bets
  FOR SELECT USING (
    visibility = 'public' OR
    creator_id = auth.uid() OR
    (visibility = 'followers' AND EXISTS (
      SELECT 1 FROM follows WHERE follower_id = auth.uid() AND following_id = creator_id
    ))
  );

CREATE POLICY "Authenticated users can create bets" ON bets
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update own bets" ON bets
  FOR UPDATE TO authenticated USING (auth.uid() = creator_id);

CREATE POLICY "Creators can delete own bets" ON bets
  FOR DELETE TO authenticated USING (auth.uid() = creator_id);

-- Bet participations policies
CREATE POLICY "Users can view participations for visible bets" ON bet_participations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM bets WHERE id = bet_id AND (
      visibility = 'public' OR
      creator_id = auth.uid() OR
      (visibility = 'followers' AND EXISTS (
        SELECT 1 FROM follows WHERE follower_id = auth.uid() AND following_id = creator_id
      ))
    ))
  );

CREATE POLICY "Authenticated users can join bets" ON bet_participations
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Wallets policies
CREATE POLICY "Users can view own wallet" ON wallets
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all wallets" ON wallets
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

-- Transactions policies
CREATE POLICY "Users can view own transactions" ON transactions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all transactions" ON transactions
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

-- Votes policies
CREATE POLICY "Users can view votes for visible bets" ON votes
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM bets WHERE id = bet_id AND (
      visibility = 'public' OR
      creator_id = auth.uid()
    ))
  );

CREATE POLICY "Authenticated users can vote" ON votes
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Evidence policies
CREATE POLICY "Users can view evidence for visible bets" ON evidence
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM bets WHERE id = bet_id AND (
      visibility = 'public' OR
      creator_id = auth.uid()
    ))
  );

CREATE POLICY "Authenticated users can submit evidence" ON evidence
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = uploader_id);

-- Achievements policies
CREATE POLICY "Anyone can view achievements" ON achievements FOR SELECT USING (true);
CREATE POLICY "Admins can manage achievements" ON achievements FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- User achievements policies
CREATE POLICY "Anyone can view user achievements" ON user_achievements FOR SELECT USING (true);
CREATE POLICY "System can insert user achievements" ON user_achievements FOR INSERT WITH CHECK (true);

-- Follows policies
CREATE POLICY "Anyone can view follows" ON follows FOR SELECT USING (true);
CREATE POLICY "Authenticated users can follow" ON follows
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users can unfollow" ON follows
  FOR DELETE TO authenticated USING (auth.uid() = follower_id);

-- Messages policies
CREATE POLICY "Users can view own messages" ON messages
  FOR SELECT TO authenticated USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Authenticated users can send messages" ON messages
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update own received messages" ON messages
  FOR UPDATE TO authenticated USING (auth.uid() = receiver_id);

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications" ON notifications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Interests policies
CREATE POLICY "Anyone can view interests" ON interests FOR SELECT USING (true);
CREATE POLICY "Admins can manage interests" ON interests FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- User interests policies
CREATE POLICY "Anyone can view user interests" ON user_interests FOR SELECT USING (true);
CREATE POLICY "Users can manage own interests" ON user_interests
  FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Bet interactions policies
CREATE POLICY "Anyone can view interactions for public bets" ON bet_interactions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM bets WHERE id = bet_id AND visibility = 'public')
  );

CREATE POLICY "Authenticated users can interact with bets" ON bet_interactions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own interactions" ON bet_interactions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
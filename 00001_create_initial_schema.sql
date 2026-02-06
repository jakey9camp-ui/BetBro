-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create ENUM types
CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE bet_type AS ENUM ('flash', 'play', 'challenge');
CREATE TYPE bet_visibility AS ENUM ('public', 'followers', 'private');
CREATE TYPE bet_status AS ENUM ('draft', 'live', 'locked', 'resolved', 'canceled', 'disputed');
CREATE TYPE verification_mode AS ENUM ('vote', 'ai', 'vote_then_ai');
CREATE TYPE transaction_type AS ENUM ('deposit', 'withdraw', 'stake', 'payout', 'refund', 'bribe', 'bribe_refund', 'starter_bonus');
CREATE TYPE league_rank AS ENUM ('bronze', 'silver', 'gold', 'platinum', 'diamond', 'wizard');

-- Profiles table (synced with auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  banner_url TEXT,
  bro_meter INTEGER DEFAULT 500 CHECK (bro_meter >= 0 AND bro_meter <= 1000),
  trophy_total INTEGER DEFAULT 0,
  streak INTEGER DEFAULT 0,
  league_rank league_rank DEFAULT 'bronze',
  is_verified BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT true,
  allow_dms BOOLEAN DEFAULT true,
  clan_id UUID,
  role user_role DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Clans table
CREATE TABLE clans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  colors JSONB,
  mascot TEXT,
  trophy_total INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add foreign key for clan_id after clans table is created
ALTER TABLE profiles ADD CONSTRAINT fk_clan FOREIGN KEY (clan_id) REFERENCES clans(id) ON DELETE SET NULL;

-- Bets table
CREATE TABLE bets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type bet_type NOT NULL,
  visibility bet_visibility DEFAULT 'public',
  status bet_status DEFAULT 'draft',
  title TEXT NOT NULL,
  description TEXT,
  options JSONB NOT NULL, -- Array of bet options [{id, label}, ...]
  start_time TIMESTAMPTZ DEFAULT NOW(),
  end_time TIMESTAMPTZ NOT NULL,
  region TEXT,
  tags TEXT[],
  evidence_required BOOLEAN DEFAULT false,
  verification_mode verification_mode DEFAULT 'vote',
  video_url TEXT,
  thumbnail_url TEXT,
  total_pot NUMERIC DEFAULT 0,
  participant_count INTEGER DEFAULT 0,
  winning_option_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bet participations table
CREATE TABLE bet_participations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  side_chosen TEXT NOT NULL, -- option id
  amount NUMERIC NOT NULL CHECK (amount > 0),
  payout NUMERIC DEFAULT 0,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(bet_id, user_id)
);

-- Wallets table
CREATE TABLE wallets (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  bro_bucks_balance NUMERIC DEFAULT 500,
  cash_balance NUMERIC DEFAULT 0,
  total_money_moved NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions table
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  bet_id UUID REFERENCES bets(id) ON DELETE SET NULL,
  type transaction_type NOT NULL,
  amount NUMERIC NOT NULL,
  balance_after NUMERIC NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Votes table
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  vote_option_id TEXT NOT NULL,
  is_late BOOLEAN DEFAULT false,
  voted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(bet_id, user_id)
);

-- Evidence table
CREATE TABLE evidence (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  uploader_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  media_urls TEXT[] NOT NULL,
  metadata JSONB,
  ai_result JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Achievements table
CREATE TABLE achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  icon TEXT,
  trophy_value INTEGER DEFAULT 10,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User achievements table
CREATE TABLE user_achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

-- Follows table
CREATE TABLE follows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  follower_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(follower_id, following_id),
  CHECK (follower_id != following_id)
);

-- Messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Interests table
CREATE TABLE interests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL
);

-- User interests table
CREATE TABLE user_interests (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  interest_id UUID NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, interest_id)
);

-- Bet interactions table (likes, comments, reposts)
CREATE TABLE bet_interactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bet_id UUID NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('like', 'comment', 'repost', 'share')),
  content TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_bets_creator ON bets(creator_id);
CREATE INDEX idx_bets_status ON bets(status);
CREATE INDEX idx_bets_end_time ON bets(end_time);
CREATE INDEX idx_bet_participations_bet ON bet_participations(bet_id);
CREATE INDEX idx_bet_participations_user ON bet_participations(user_id);
CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_votes_bet ON votes(bet_id);
CREATE INDEX idx_evidence_bet ON evidence(bet_id);
CREATE INDEX idx_follows_follower ON follows(follower_id);
CREATE INDEX idx_follows_following ON follows(following_id);
CREATE INDEX idx_messages_sender ON messages(sender_id);
CREATE INDEX idx_messages_receiver ON messages(receiver_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_bet_interactions_bet ON bet_interactions(bet_id);
CREATE INDEX idx_bet_interactions_user ON bet_interactions(user_id);

-- Function to handle new user registration
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  user_count int;
  new_username text;
BEGIN
  SELECT COUNT(*) INTO user_count FROM profiles;
  
  -- Extract username from email (format: username@miaoda.com)
  new_username := split_part(NEW.email, '@', 1);
  
  -- Insert profile
  INSERT INTO public.profiles (id, username, role)
  VALUES (
    NEW.id,
    new_username,
    CASE WHEN user_count = 0 THEN 'admin'::user_role ELSE 'user'::user_role END
  );
  
  -- Create wallet with starter bonus
  INSERT INTO public.wallets (user_id, bro_bucks_balance)
  VALUES (NEW.id, 500);
  
  -- Record starter bonus transaction
  INSERT INTO public.transactions (user_id, type, amount, balance_after)
  VALUES (NEW.id, 'starter_bonus', 500, 500);
  
  RETURN NEW;
END;
$$;

-- Trigger for new user
DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL)
  EXECUTE FUNCTION handle_new_user();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_bets_updated_at BEFORE UPDATE ON bets FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON wallets FOR EACH ROW EXECUTE FUNCTION update_updated_at();
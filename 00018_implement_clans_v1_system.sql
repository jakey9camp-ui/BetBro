-- Enhance clans table
ALTER TABLE clans DROP COLUMN IF EXISTS members CASCADE;
ALTER TABLE clans ADD COLUMN IF NOT EXISTS tag TEXT UNIQUE NOT NULL;
ALTER TABLE clans ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE clans ADD COLUMN IF NOT EXISTS privacy TEXT DEFAULT 'public' CHECK (privacy IN ('public', 'private'));
ALTER TABLE clans ADD COLUMN IF NOT EXISTS owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE clans ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE;
ALTER TABLE clans ADD COLUMN IF NOT EXISTS icon_url TEXT;
ALTER TABLE clans ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE clans ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Create unique index on tag (case-insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS idx_clans_tag_lower ON clans(LOWER(tag));

-- Create clan_members table
CREATE TABLE IF NOT EXISTS clan_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clan_id UUID NOT NULL REFERENCES clans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(clan_id, user_id)
);

CREATE INDEX idx_clan_members_clan ON clan_members(clan_id);
CREATE INDEX idx_clan_members_user ON clan_members(user_id);
CREATE INDEX idx_clan_members_role ON clan_members(role);

-- Create clan_join_requests table
CREATE TABLE IF NOT EXISTS clan_join_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clan_id UUID NOT NULL REFERENCES clans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(clan_id, user_id, status)
);

CREATE INDEX idx_clan_requests_clan ON clan_join_requests(clan_id);
CREATE INDEX idx_clan_requests_user ON clan_join_requests(user_id);
CREATE INDEX idx_clan_requests_status ON clan_join_requests(status);

-- Create clan_messages table
CREATE TABLE IF NOT EXISTS clan_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clan_id UUID NOT NULL REFERENCES clans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'text' CHECK (type IN ('text', 'bet_share', 'image', 'system')),
  content TEXT NOT NULL,
  bet_id UUID REFERENCES bets(id) ON DELETE SET NULL,
  media_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_clan_messages_clan ON clan_messages(clan_id, created_at DESC);
CREATE INDEX idx_clan_messages_user ON clan_messages(user_id);

-- Create clan_message_reads table for unread tracking
CREATE TABLE IF NOT EXISTS clan_message_reads (
  clan_id UUID NOT NULL REFERENCES clans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  last_read_message_id UUID REFERENCES clan_messages(id) ON DELETE SET NULL,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (clan_id, user_id)
);

-- Add clan_id to profiles if not exists
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS clan_id UUID REFERENCES clans(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_clan ON profiles(clan_id);

-- Function to generate unique invite code
CREATE OR REPLACE FUNCTION generate_clan_invite_code() RETURNS TEXT AS $$
DECLARE
  code TEXT;
  exists BOOLEAN;
BEGIN
  LOOP
    code := 'CLAN-' || UPPER(substring(md5(random()::text) from 1 for 8));
    SELECT EXISTS(SELECT 1 FROM clans WHERE invite_code = code) INTO exists;
    EXIT WHEN NOT exists;
  END LOOP;
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Function to get unread message count for a clan
CREATE OR REPLACE FUNCTION get_clan_unread_count(p_clan_id UUID, p_user_id UUID) 
RETURNS INTEGER AS $$
DECLARE
  last_read_id UUID;
  unread_count INTEGER;
BEGIN
  -- Get last read message ID
  SELECT last_read_message_id INTO last_read_id
  FROM clan_message_reads
  WHERE clan_id = p_clan_id AND user_id = p_user_id;
  
  -- If no read record, count all messages
  IF last_read_id IS NULL THEN
    SELECT COUNT(*) INTO unread_count
    FROM clan_messages
    WHERE clan_id = p_clan_id 
      AND user_id != p_user_id
      AND deleted_at IS NULL;
  ELSE
    -- Count messages after last read
    SELECT COUNT(*) INTO unread_count
    FROM clan_messages
    WHERE clan_id = p_clan_id 
      AND user_id != p_user_id
      AND created_at > (SELECT created_at FROM clan_messages WHERE id = last_read_id)
      AND deleted_at IS NULL;
  END IF;
  
  RETURN COALESCE(unread_count, 0);
END;
$$ LANGUAGE plpgsql;

-- RPC to create clan with owner
CREATE OR REPLACE FUNCTION create_clan_with_owner(
  p_name TEXT,
  p_tag TEXT,
  p_description TEXT,
  p_privacy TEXT,
  p_owner_id UUID
) RETURNS UUID AS $$
DECLARE
  v_clan_id UUID;
  v_invite_code TEXT;
BEGIN
  -- Generate invite code
  v_invite_code := generate_clan_invite_code();
  
  -- Create clan
  INSERT INTO clans (name, tag, description, privacy, owner_id, invite_code)
  VALUES (p_name, UPPER(p_tag), p_description, p_privacy, p_owner_id, v_invite_code)
  RETURNING id INTO v_clan_id;
  
  -- Add owner as member
  INSERT INTO clan_members (clan_id, user_id, role)
  VALUES (v_clan_id, p_owner_id, 'owner');
  
  -- Update profile
  UPDATE profiles SET clan_id = v_clan_id WHERE id = p_owner_id;
  
  -- Initialize read tracking
  INSERT INTO clan_message_reads (clan_id, user_id)
  VALUES (v_clan_id, p_owner_id);
  
  RETURN v_clan_id;
END;
$$ LANGUAGE plpgsql;

-- RPC to join clan
CREATE OR REPLACE FUNCTION join_clan(
  p_clan_id UUID,
  p_user_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_privacy TEXT;
BEGIN
  -- Check if already a member
  IF EXISTS(SELECT 1 FROM clan_members WHERE clan_id = p_clan_id AND user_id = p_user_id) THEN
    RETURN FALSE;
  END IF;
  
  -- Get clan privacy
  SELECT privacy INTO v_privacy FROM clans WHERE id = p_clan_id;
  
  -- Only allow instant join for public clans
  IF v_privacy != 'public' THEN
    RETURN FALSE;
  END IF;
  
  -- Add member
  INSERT INTO clan_members (clan_id, user_id, role)
  VALUES (p_clan_id, p_user_id, 'member');
  
  -- Update profile
  UPDATE profiles SET clan_id = p_clan_id WHERE id = p_user_id;
  
  -- Initialize read tracking
  INSERT INTO clan_message_reads (clan_id, user_id)
  VALUES (p_clan_id, p_user_id);
  
  -- Send system message
  INSERT INTO clan_messages (clan_id, user_id, type, content)
  VALUES (p_clan_id, p_user_id, 'system', 'joined the clan');
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- RPC to leave clan
CREATE OR REPLACE FUNCTION leave_clan(
  p_clan_id UUID,
  p_user_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_role TEXT;
  v_member_count INTEGER;
  v_result JSONB;
BEGIN
  -- Get user role
  SELECT role INTO v_role FROM clan_members WHERE clan_id = p_clan_id AND user_id = p_user_id;
  
  IF v_role IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not a member');
  END IF;
  
  -- Count members
  SELECT COUNT(*) INTO v_member_count FROM clan_members WHERE clan_id = p_clan_id;
  
  -- If owner and not last member, prevent leaving
  IF v_role = 'owner' AND v_member_count > 1 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transfer ownership before leaving');
  END IF;
  
  -- If last member, delete clan
  IF v_member_count = 1 THEN
    DELETE FROM clans WHERE id = p_clan_id;
    RETURN jsonb_build_object('success', true, 'clan_deleted', true);
  END IF;
  
  -- Remove member
  DELETE FROM clan_members WHERE clan_id = p_clan_id AND user_id = p_user_id;
  
  -- Update profile
  UPDATE profiles SET clan_id = NULL WHERE id = p_user_id;
  
  -- Remove read tracking
  DELETE FROM clan_message_reads WHERE clan_id = p_clan_id AND user_id = p_user_id;
  
  -- Send system message
  INSERT INTO clan_messages (clan_id, user_id, type, content)
  VALUES (p_clan_id, p_user_id, 'system', 'left the clan');
  
  RETURN jsonb_build_object('success', true, 'clan_deleted', false);
END;
$$ LANGUAGE plpgsql;

-- RPC to transfer ownership
CREATE OR REPLACE FUNCTION transfer_clan_ownership(
  p_clan_id UUID,
  p_current_owner_id UUID,
  p_new_owner_id UUID
) RETURNS BOOLEAN AS $$
BEGIN
  -- Verify current owner
  IF NOT EXISTS(SELECT 1 FROM clan_members WHERE clan_id = p_clan_id AND user_id = p_current_owner_id AND role = 'owner') THEN
    RETURN FALSE;
  END IF;
  
  -- Verify new owner is a member
  IF NOT EXISTS(SELECT 1 FROM clan_members WHERE clan_id = p_clan_id AND user_id = p_new_owner_id) THEN
    RETURN FALSE;
  END IF;
  
  -- Update clan owner
  UPDATE clans SET owner_id = p_new_owner_id WHERE id = p_clan_id;
  
  -- Update roles
  UPDATE clan_members SET role = 'member' WHERE clan_id = p_clan_id AND user_id = p_current_owner_id;
  UPDATE clan_members SET role = 'owner' WHERE clan_id = p_clan_id AND user_id = p_new_owner_id;
  
  -- Send system message
  INSERT INTO clan_messages (clan_id, user_id, type, content)
  VALUES (p_clan_id, p_new_owner_id, 'system', 'is now the clan owner');
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- RPC to kick member
CREATE OR REPLACE FUNCTION kick_clan_member(
  p_clan_id UUID,
  p_kicker_id UUID,
  p_kicked_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_kicker_role TEXT;
  v_kicked_role TEXT;
BEGIN
  -- Get roles
  SELECT role INTO v_kicker_role FROM clan_members WHERE clan_id = p_clan_id AND user_id = p_kicker_id;
  SELECT role INTO v_kicked_role FROM clan_members WHERE clan_id = p_clan_id AND user_id = p_kicked_id;
  
  -- Only admin or owner can kick
  IF v_kicker_role NOT IN ('admin', 'owner') THEN
    RETURN FALSE;
  END IF;
  
  -- Cannot kick owner
  IF v_kicked_role = 'owner' THEN
    RETURN FALSE;
  END IF;
  
  -- Remove member
  DELETE FROM clan_members WHERE clan_id = p_clan_id AND user_id = p_kicked_id;
  
  -- Update profile
  UPDATE profiles SET clan_id = NULL WHERE id = p_kicked_id;
  
  -- Remove read tracking
  DELETE FROM clan_message_reads WHERE clan_id = p_clan_id AND user_id = p_kicked_id;
  
  -- Send system message
  INSERT INTO clan_messages (clan_id, user_id, type, content)
  VALUES (p_clan_id, p_kicked_id, 'system', 'was removed from the clan');
  
  -- Send notification to kicked user
  INSERT INTO notifications (user_id, type, title, message, data)
  VALUES (p_kicked_id, 'clan_kicked', 'Removed from Clan', 'You were removed from the clan.', jsonb_build_object('clanId', p_clan_id));
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE clans IS 'Clans (friend groups) with chat and leaderboards';
COMMENT ON TABLE clan_members IS 'Clan membership with roles (owner/admin/member)';
COMMENT ON TABLE clan_join_requests IS 'Join requests for private clans';
COMMENT ON TABLE clan_messages IS 'Clan chat messages with bet sharing support';
COMMENT ON TABLE clan_message_reads IS 'Tracks last read message per user per clan';

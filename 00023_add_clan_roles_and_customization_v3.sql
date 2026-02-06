-- Add customization fields to clans table
ALTER TABLE clans ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE clans ADD COLUMN IF NOT EXISTS primary_color TEXT DEFAULT '#FF3BBE';
ALTER TABLE clans ADD COLUMN IF NOT EXISTS secondary_color TEXT DEFAULT '#2BFF88';
ALTER TABLE clans ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE clans ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE clans ADD COLUMN IF NOT EXISTS is_private BOOLEAN DEFAULT false;

-- First, update existing 'owner' roles to 'admin'
UPDATE clan_members SET role = 'admin' WHERE role = 'owner';

-- Now update the constraint to support 'counselor'
ALTER TABLE clan_members DROP CONSTRAINT IF EXISTS clan_members_role_check;
ALTER TABLE clan_members ADD CONSTRAINT clan_members_role_check 
  CHECK (role IN ('admin', 'counselor', 'member'));

-- Add validation constraints
ALTER TABLE clans DROP CONSTRAINT IF EXISTS clans_name_length;
ALTER TABLE clans ADD CONSTRAINT clans_name_length CHECK (char_length(name) >= 3 AND char_length(name) <= 24);

ALTER TABLE clans DROP CONSTRAINT IF EXISTS clans_bio_length;
ALTER TABLE clans ADD CONSTRAINT clans_bio_length CHECK (bio IS NULL OR char_length(bio) <= 240);

ALTER TABLE clans DROP CONSTRAINT IF EXISTS clans_primary_color_format;
ALTER TABLE clans ADD CONSTRAINT clans_primary_color_format CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$');

ALTER TABLE clans DROP CONSTRAINT IF EXISTS clans_secondary_color_format;
ALTER TABLE clans ADD CONSTRAINT clans_secondary_color_format CHECK (secondary_color ~ '^#[0-9A-Fa-f]{6}$');

-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS transfer_clan_admin(UUID, UUID, UUID);
DROP FUNCTION IF EXISTS handle_admin_leave(UUID, UUID);
DROP FUNCTION IF EXISTS manage_counselor(UUID, UUID, UUID, TEXT);
DROP FUNCTION IF EXISTS kick_clan_member(UUID, UUID, UUID);

-- Create function to handle admin transfer
CREATE FUNCTION transfer_clan_admin(
  p_clan_id UUID,
  p_current_admin_id UUID,
  p_new_admin_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_current_role TEXT;
  v_target_member_exists BOOLEAN;
BEGIN
  -- Check if current user is admin
  SELECT role INTO v_current_role
  FROM clan_members
  WHERE clan_id = p_clan_id AND user_id = p_current_admin_id;
  
  IF v_current_role != 'admin' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Only admin can transfer admin role');
  END IF;
  
  -- Check if target user is a member
  SELECT EXISTS(
    SELECT 1 FROM clan_members
    WHERE clan_id = p_clan_id AND user_id = p_new_admin_id
  ) INTO v_target_member_exists;
  
  IF NOT v_target_member_exists THEN
    RETURN jsonb_build_object('success', false, 'error', 'Target user is not a clan member');
  END IF;
  
  -- Transfer admin role
  UPDATE clan_members
  SET role = 'member'
  WHERE clan_id = p_clan_id AND user_id = p_current_admin_id;
  
  UPDATE clan_members
  SET role = 'admin'
  WHERE clan_id = p_clan_id AND user_id = p_new_admin_id;
  
  -- Update clan owner
  UPDATE clans
  SET owner_id = p_new_admin_id, created_by_user_id = p_new_admin_id
  WHERE id = p_clan_id;
  
  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to handle admin leaving (auto-promote)
CREATE FUNCTION handle_admin_leave(
  p_clan_id UUID,
  p_admin_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_new_admin_id UUID;
  v_role TEXT;
BEGIN
  -- Check if user is admin
  SELECT role INTO v_role
  FROM clan_members
  WHERE clan_id = p_clan_id AND user_id = p_admin_id;
  
  IF v_role != 'admin' THEN
    -- Not admin, just remove
    DELETE FROM clan_members
    WHERE clan_id = p_clan_id AND user_id = p_admin_id;
    RETURN jsonb_build_object('success', true, 'promoted', false);
  END IF;
  
  -- Find new admin: oldest counselor, or oldest member
  SELECT user_id INTO v_new_admin_id
  FROM clan_members
  WHERE clan_id = p_clan_id AND user_id != p_admin_id
  ORDER BY 
    CASE role 
      WHEN 'counselor' THEN 1
      ELSE 2
    END,
    joined_at ASC
  LIMIT 1;
  
  IF v_new_admin_id IS NULL THEN
    -- No other members, delete clan
    DELETE FROM clans WHERE id = p_clan_id;
    RETURN jsonb_build_object('success', true, 'clan_deleted', true);
  END IF;
  
  -- Remove admin
  DELETE FROM clan_members
  WHERE clan_id = p_clan_id AND user_id = p_admin_id;
  
  -- Promote new admin
  UPDATE clan_members
  SET role = 'admin'
  WHERE clan_id = p_clan_id AND user_id = v_new_admin_id;
  
  UPDATE clans
  SET owner_id = v_new_admin_id
  WHERE id = p_clan_id;
  
  RETURN jsonb_build_object('success', true, 'promoted', true, 'new_admin_id', v_new_admin_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to appoint/remove counselor
CREATE FUNCTION manage_counselor(
  p_clan_id UUID,
  p_admin_id UUID,
  p_target_user_id UUID,
  p_action TEXT
) RETURNS JSONB AS $$
DECLARE
  v_admin_role TEXT;
  v_target_role TEXT;
BEGIN
  -- Check if user is admin
  SELECT role INTO v_admin_role
  FROM clan_members
  WHERE clan_id = p_clan_id AND user_id = p_admin_id;
  
  IF v_admin_role != 'admin' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Only admin can manage counselors');
  END IF;
  
  -- Get target user role
  SELECT role INTO v_target_role
  FROM clan_members
  WHERE clan_id = p_clan_id AND user_id = p_target_user_id;
  
  IF v_target_role IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'User is not a clan member');
  END IF;
  
  IF p_action = 'appoint' THEN
    IF v_target_role = 'admin' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Cannot change admin role');
    END IF;
    
    UPDATE clan_members
    SET role = 'counselor'
    WHERE clan_id = p_clan_id AND user_id = p_target_user_id;
    
    RETURN jsonb_build_object('success', true, 'action', 'appointed');
  ELSIF p_action = 'remove' THEN
    IF v_target_role != 'counselor' THEN
      RETURN jsonb_build_object('success', false, 'error', 'User is not a counselor');
    END IF;
    
    UPDATE clan_members
    SET role = 'member'
    WHERE clan_id = p_clan_id AND user_id = p_target_user_id;
    
    RETURN jsonb_build_object('success', true, 'action', 'removed');
  ELSE
    RETURN jsonb_build_object('success', false, 'error', 'Invalid action');
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to kick member
CREATE FUNCTION kick_clan_member(
  p_clan_id UUID,
  p_admin_id UUID,
  p_target_user_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_admin_role TEXT;
  v_target_role TEXT;
BEGIN
  -- Check if user is admin
  SELECT role INTO v_admin_role
  FROM clan_members
  WHERE clan_id = p_clan_id AND user_id = p_admin_id;
  
  IF v_admin_role != 'admin' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Only admin can kick members');
  END IF;
  
  -- Get target user role
  SELECT role INTO v_target_role
  FROM clan_members
  WHERE clan_id = p_clan_id AND user_id = p_target_user_id;
  
  IF v_target_role IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'User is not a clan member');
  END IF;
  
  IF v_target_role = 'admin' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Cannot kick admin');
  END IF;
  
  -- Remove member
  DELETE FROM clan_members
  WHERE clan_id = p_clan_id AND user_id = p_target_user_id;
  
  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update RLS policies for clan customization
DROP POLICY IF EXISTS "Users can update their own clans" ON clans;
DROP POLICY IF EXISTS "Admins can update clan customization" ON clans;
CREATE POLICY "Admins can update clan customization"
  ON clans FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM clan_members
      WHERE clan_members.clan_id = clans.id
      AND clan_members.user_id = auth.uid()
      AND clan_members.role = 'admin'
    )
  );

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION transfer_clan_admin TO authenticated;
GRANT EXECUTE ON FUNCTION handle_admin_leave TO authenticated;
GRANT EXECUTE ON FUNCTION manage_counselor TO authenticated;
GRANT EXECUTE ON FUNCTION kick_clan_member TO authenticated;
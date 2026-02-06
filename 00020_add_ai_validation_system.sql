-- Add AI validation fields to bets table
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_enabled BOOLEAN DEFAULT FALSE;
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_type TEXT CHECK (validation_type IN ('sports', 'weather', 'other'));
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_event_id UUID;
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_metric TEXT;
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_threshold NUMERIC;
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_time_window JSONB;
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_resolver_primary TEXT;
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_resolver_fallback TEXT;
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_resolution_method TEXT CHECK (validation_resolution_method IN ('auto', 'manual_fallback'));
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_status TEXT DEFAULT 'pending' CHECK (validation_status IN ('pending', 'validated', 'failed'));
ALTER TABLE bets ADD COLUMN IF NOT EXISTS validation_confidence NUMERIC;

-- Create validation_events table for storing matched events
CREATE TABLE IF NOT EXISTS validation_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  validation_type TEXT NOT NULL CHECK (validation_type IN ('sports', 'weather', 'other')),
  event_name TEXT NOT NULL,
  event_data JSONB NOT NULL,
  league TEXT,
  teams JSONB,
  venue TEXT,
  location TEXT,
  scheduled_time TIMESTAMPTZ,
  external_id TEXT,
  source TEXT NOT NULL,
  confidence_score NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create validation_resolvers table for storing resolver sources
CREATE TABLE IF NOT EXISTS validation_resolvers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  validation_event_id UUID REFERENCES validation_events(id) ON DELETE CASCADE,
  source_name TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('api', 'web', 'manual')),
  description TEXT,
  reliability_rating TEXT CHECK (reliability_rating IN ('high', 'medium', 'low')),
  data_method TEXT,
  endpoint_url TEXT,
  config JSONB,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create validation_logs table for tracking validation attempts
CREATE TABLE IF NOT EXISTS validation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bet_id UUID REFERENCES bets(id) ON DELETE CASCADE,
  validation_event_id UUID REFERENCES validation_events(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'failure', 'warning')),
  message TEXT,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_validation_events_type ON validation_events(validation_type);
CREATE INDEX IF NOT EXISTS idx_validation_events_external_id ON validation_events(external_id);
CREATE INDEX IF NOT EXISTS idx_validation_events_scheduled_time ON validation_events(scheduled_time);
CREATE INDEX IF NOT EXISTS idx_validation_resolvers_event_id ON validation_resolvers(validation_event_id);
CREATE INDEX IF NOT EXISTS idx_validation_logs_bet_id ON validation_logs(bet_id);
CREATE INDEX IF NOT EXISTS idx_bets_validation_enabled ON bets(validation_enabled) WHERE validation_enabled = TRUE;

-- Add RLS policies for validation tables
ALTER TABLE validation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE validation_resolvers ENABLE ROW LEVEL SECURITY;
ALTER TABLE validation_logs ENABLE ROW LEVEL SECURITY;

-- Everyone can read validation events and resolvers
CREATE POLICY "validation_events_select_all" ON validation_events FOR SELECT USING (true);
CREATE POLICY "validation_resolvers_select_all" ON validation_resolvers FOR SELECT USING (true);

-- Only authenticated users can create validation events
CREATE POLICY "validation_events_insert_auth" ON validation_events FOR INSERT TO authenticated WITH CHECK (true);

-- Only authenticated users can create validation resolvers
CREATE POLICY "validation_resolvers_insert_auth" ON validation_resolvers FOR INSERT TO authenticated WITH CHECK (true);

-- Users can view their own validation logs
CREATE POLICY "validation_logs_select_own" ON validation_logs FOR SELECT USING (
  bet_id IN (SELECT id FROM bets WHERE creator_id = auth.uid())
);

-- System can insert validation logs
CREATE POLICY "validation_logs_insert_system" ON validation_logs FOR INSERT WITH CHECK (true);

-- Create function to check for duplicate validation events
CREATE OR REPLACE FUNCTION check_duplicate_validation_event(
  p_external_id TEXT,
  p_source TEXT,
  p_scheduled_time TIMESTAMPTZ
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM validation_events
    WHERE external_id = p_external_id
      AND source = p_source
      AND scheduled_time = p_scheduled_time
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get validation event with resolvers
CREATE OR REPLACE FUNCTION get_validation_event_with_resolvers(p_event_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'event', row_to_json(ve.*),
    'resolvers', COALESCE(
      (SELECT jsonb_agg(row_to_json(vr.*))
       FROM validation_resolvers vr
       WHERE vr.validation_event_id = ve.id),
      '[]'::jsonb
    )
  ) INTO v_result
  FROM validation_events ve
  WHERE ve.id = p_event_id;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- Resolver configurations table
CREATE TABLE IF NOT EXISTS resolver_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL, -- 'sports', 'weather', etc.
  source TEXT NOT NULL, -- 'sportradar', 'stats_perform', 'nws', 'open_meteo'
  league TEXT, -- For sports: 'NBA', 'NFL', 'NHL', etc.
  config JSONB NOT NULL, -- API endpoints, keys structure, mapping rules
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_resolver_configs_category ON resolver_configs(category);
CREATE INDEX idx_resolver_configs_league ON resolver_configs(league);

-- Auto bet candidates table (pipeline tracking)
CREATE TABLE IF NOT EXISTS auto_bet_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status TEXT DEFAULT 'candidate' CHECK (status IN ('candidate', 'draft', 'validated', 'auto_live', 'closed', 'resolved', 'refunded', 'rejected')),
  category TEXT NOT NULL, -- 'sports', 'weather'
  source TEXT NOT NULL, -- 'sportradar', 'nws', etc.
  external_id TEXT, -- Game ID, event ID from source
  event_data JSONB NOT NULL, -- Raw event data from source
  draft_bet JSONB, -- Generated bet draft
  rejection_reason TEXT, -- Why it was rejected
  resolver_config_id UUID REFERENCES resolver_configs(id),
  bet_id UUID REFERENCES bets(id) ON DELETE SET NULL, -- Created bet if posted
  scheduled_start TIMESTAMPTZ, -- When event starts
  scheduled_close TIMESTAMPTZ, -- When betting closes
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_auto_candidates_status ON auto_bet_candidates(status);
CREATE INDEX idx_auto_candidates_category ON auto_bet_candidates(category);
CREATE INDEX idx_auto_candidates_external_id ON auto_bet_candidates(external_id);
CREATE INDEX idx_auto_candidates_scheduled_start ON auto_bet_candidates(scheduled_start);

-- Auto bet logs table (debugging)
CREATE TABLE IF NOT EXISTS auto_bet_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID REFERENCES auto_bet_candidates(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- 'fetch', 'validate', 'post', 'resolve', 'error'
  status TEXT NOT NULL, -- 'success', 'failure', 'warning'
  message TEXT,
  details JSONB, -- API response, error details, etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_auto_logs_candidate ON auto_bet_logs(candidate_id);
CREATE INDEX idx_auto_logs_action ON auto_bet_logs(action);
CREATE INDEX idx_auto_logs_created ON auto_bet_logs(created_at DESC);

-- Auto posting limits table (anti-spam)
CREATE TABLE IF NOT EXISTS auto_posting_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT NOT NULL,
  count INTEGER DEFAULT 0,
  max_limit INTEGER DEFAULT 30,
  UNIQUE(date, category)
);

CREATE INDEX idx_auto_limits_date ON auto_posting_limits(date);

-- Add resolution_type to bets if not exists
ALTER TABLE bets ADD COLUMN IF NOT EXISTS resolution_type TEXT DEFAULT 'community_vote' CHECK (resolution_type IN ('community_vote', 'official_stats', 'community_vote_fallback'));
ALTER TABLE bets ADD COLUMN IF NOT EXISTS external_event_id TEXT; -- Link to sports game ID, weather event ID
ALTER TABLE bets ADD COLUMN IF NOT EXISTS resolver_config_id UUID REFERENCES resolver_configs(id);

CREATE INDEX IF NOT EXISTS idx_bets_resolution_type ON bets(resolution_type);
CREATE INDEX IF NOT EXISTS idx_bets_external_event_id ON bets(external_event_id);

-- Function to check daily posting limit
CREATE OR REPLACE FUNCTION check_auto_posting_limit(p_category TEXT, p_max_limit INTEGER DEFAULT 30)
RETURNS BOOLEAN AS $$
DECLARE
  current_count INTEGER;
BEGIN
  -- Get or create today's count
  INSERT INTO auto_posting_limits (date, category, count, max_limit)
  VALUES (CURRENT_DATE, p_category, 0, p_max_limit)
  ON CONFLICT (date, category) DO NOTHING;
  
  -- Get current count
  SELECT count INTO current_count
  FROM auto_posting_limits
  WHERE date = CURRENT_DATE AND category = p_category;
  
  RETURN current_count < p_max_limit;
END;
$$ LANGUAGE plpgsql;

-- Function to increment posting count
CREATE OR REPLACE FUNCTION increment_auto_posting_count(p_category TEXT)
RETURNS VOID AS $$
BEGIN
  INSERT INTO auto_posting_limits (date, category, count)
  VALUES (CURRENT_DATE, p_category, 1)
  ON CONFLICT (date, category) 
  DO UPDATE SET count = auto_posting_limits.count + 1;
END;
$$ LANGUAGE plpgsql;

-- Function to check for duplicate events
CREATE OR REPLACE FUNCTION check_duplicate_auto_bet(
  p_external_id TEXT,
  p_source TEXT,
  p_scheduled_start TIMESTAMPTZ
)
RETURNS BOOLEAN AS $$
DECLARE
  exists_count INTEGER;
BEGIN
  -- Check if event already exists in candidates or bets
  SELECT COUNT(*) INTO exists_count
  FROM auto_bet_candidates
  WHERE external_id = p_external_id
    AND source = p_source
    AND status NOT IN ('rejected', 'refunded')
    AND scheduled_start = p_scheduled_start;
  
  RETURN exists_count > 0;
END;
$$ LANGUAGE plpgsql;

-- Insert default resolver configs
INSERT INTO resolver_configs (category, source, league, config, is_active) VALUES
-- Sports resolvers
('sports', 'sportradar', 'NBA', jsonb_build_object(
  'api_base', 'https://api.sportradar.com/nba/trial/v8/en',
  'endpoints', jsonb_build_object(
    'schedule', '/games/{season}/schedule.json',
    'game_summary', '/games/{game_id}/summary.json'
  ),
  'resolve_condition', 'status=closed',
  'result_mapping', jsonb_build_object(
    'winner', 'home_points > away_points ? home_team : away_team'
  )
), true),

('sports', 'sportradar', 'NFL', jsonb_build_object(
  'api_base', 'https://api.sportradar.com/nfl/official/trial/v7/en',
  'endpoints', jsonb_build_object(
    'schedule', '/games/{season}/schedule.json',
    'game_summary', '/games/{game_id}/summary.json'
  ),
  'resolve_condition', 'status=closed',
  'result_mapping', jsonb_build_object(
    'winner', 'home_points > away_points ? home_team : away_team'
  )
), true),

('sports', 'sportradar', 'NHL', jsonb_build_object(
  'api_base', 'https://api.sportradar.com/nhl/trial/v7/en',
  'endpoints', jsonb_build_object(
    'schedule', '/games/{season}/schedule.json',
    'game_summary', '/games/{game_id}/summary.json'
  ),
  'resolve_condition', 'status=closed',
  'result_mapping', jsonb_build_object(
    'winner', 'home_points > away_points ? home_team : away_team'
  )
), true),

('sports', 'sportradar', 'MLB', jsonb_build_object(
  'api_base', 'https://api.sportradar.com/mlb/trial/v7/en',
  'endpoints', jsonb_build_object(
    'schedule', '/games/{season}/schedule.json',
    'game_summary', '/games/{game_id}/summary.json'
  ),
  'resolve_condition', 'status=closed',
  'result_mapping', jsonb_build_object(
    'winner', 'home_points > away_points ? home_team : away_team'
  )
), true),

-- Weather resolvers
('weather', 'nws', NULL, jsonb_build_object(
  'api_base', 'https://api.weather.gov',
  'endpoints', jsonb_build_object(
    'forecast', '/points/{lat},{lon}/forecast',
    'observations', '/stations/{station}/observations/latest'
  ),
  'resolve_condition', 'observation_time within window',
  'result_mapping', jsonb_build_object(
    'temperature', 'properties.temperature.value',
    'precipitation', 'properties.precipitationLastHour.value'
  )
), true),

('weather', 'open_meteo', NULL, jsonb_build_object(
  'api_base', 'https://api.open-meteo.com/v1',
  'endpoints', jsonb_build_object(
    'forecast', '/forecast?latitude={lat}&longitude={lon}&hourly=temperature_2m,precipitation',
    'historical', '/archive?latitude={lat}&longitude={lon}&start_date={date}&end_date={date}'
  ),
  'resolve_condition', 'data exists for timestamp',
  'result_mapping', jsonb_build_object(
    'temperature', 'hourly.temperature_2m[index]',
    'precipitation', 'hourly.precipitation[index]'
  )
), true)

ON CONFLICT DO NOTHING;

COMMENT ON TABLE resolver_configs IS 'Configuration for external data sources (sports APIs, weather APIs)';
COMMENT ON TABLE auto_bet_candidates IS 'Pipeline for auto-generated bets from scheduled events';
COMMENT ON TABLE auto_bet_logs IS 'Debug logs for auto-posting system';
COMMENT ON TABLE auto_posting_limits IS 'Daily limits to prevent spam';

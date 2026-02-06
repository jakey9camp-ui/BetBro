-- Event candidates table (raw events from data sources)
CREATE TABLE IF NOT EXISTS event_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL, -- 'news_rss', 'google_trends', 'sports_api', 'calendar', 'social'
  source_id TEXT, -- external ID from source
  title TEXT NOT NULL,
  description TEXT,
  url TEXT,
  category TEXT, -- 'sports', 'entertainment', 'tech', 'politics', 'business'
  entities JSONB, -- {teams: [], players: [], companies: [], places: []}
  event_time TIMESTAMPTZ,
  ingested_at TIMESTAMPTZ DEFAULT NOW(),
  market_worthiness_score INT, -- 0-100
  scoring_details JSONB, -- {popularity: X, clarity: X, resolvable: X, etc}
  status TEXT DEFAULT 'pending', -- 'pending', 'scored', 'approved', 'rejected', 'duplicate'
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_event_candidates_status ON event_candidates(status);
CREATE INDEX idx_event_candidates_score ON event_candidates(market_worthiness_score DESC);
CREATE INDEX idx_event_candidates_source ON event_candidates(source);

-- Market drafts table (AI-generated bet structures)
CREATE TABLE IF NOT EXISTS market_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_candidate_id UUID REFERENCES event_candidates(id),
  question TEXT NOT NULL,
  outcomes JSONB NOT NULL, -- [{id: 'yes', label: 'YES'}, {id: 'no', label: 'NO'}]
  close_time TIMESTAMPTZ NOT NULL,
  resolution_time TIMESTAMPTZ NOT NULL,
  resolution_source TEXT NOT NULL, -- URL or description
  resolution_rules TEXT NOT NULL, -- Clear criteria
  category TEXT NOT NULL,
  tags TEXT[],
  ai_confidence DECIMAL(3,2), -- 0.00 to 1.00
  ai_model TEXT, -- 'gpt-4', 'claude-3', etc
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'draft', -- 'draft', 'in_review', 'approved', 'rejected', 'published'
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  published_bet_id UUID REFERENCES bets(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_market_drafts_status ON market_drafts(status);
CREATE INDEX idx_market_drafts_event ON market_drafts(event_candidate_id);

-- Live sports games tracking
CREATE TABLE IF NOT EXISTS live_sports_games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport TEXT NOT NULL, -- 'nba', 'nhl', 'nfl'
  external_game_id TEXT NOT NULL UNIQUE,
  home_team TEXT NOT NULL,
  away_team TEXT NOT NULL,
  scheduled_time TIMESTAMPTZ NOT NULL,
  game_status TEXT, -- 'scheduled', 'live', 'final', 'postponed'
  current_period TEXT, -- 'Q1', 'Q2', 'Period 1', etc
  clock TEXT,
  home_score INT DEFAULT 0,
  away_score INT DEFAULT 0,
  game_state JSONB, -- Full game state data
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  markets_generated BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_live_sports_status ON live_sports_games(game_status);
CREATE INDEX idx_live_sports_time ON live_sports_games(scheduled_time);

-- Safety filters and blocked topics
CREATE TABLE IF NOT EXISTS safety_filters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filter_type TEXT NOT NULL, -- 'blocked_topic', 'blocked_entity', 'blocked_keyword'
  value TEXT NOT NULL,
  reason TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO safety_filters (filter_type, value, reason) VALUES
  ('blocked_topic', 'self-harm', 'User safety'),
  ('blocked_topic', 'minors', 'Child protection'),
  ('blocked_topic', 'illegal_activity', 'Legal compliance'),
  ('blocked_topic', 'violence', 'User safety'),
  ('blocked_topic', 'hate_speech', 'Community standards'),
  ('blocked_keyword', 'suicide', 'User safety'),
  ('blocked_keyword', 'murder', 'User safety'),
  ('blocked_keyword', 'child', 'Child protection')
ON CONFLICT DO NOTHING;

-- AI market generation settings
CREATE TABLE IF NOT EXISTS ai_market_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO ai_market_settings (setting_key, setting_value, description) VALUES
  ('min_worthiness_score', '70', 'Minimum score (0-100) for event to become market'),
  ('auto_publish_enabled', 'false', 'Auto-publish without human review'),
  ('sports_enabled', 'true', 'Enable sports market generation'),
  ('news_enabled', 'true', 'Enable news market generation'),
  ('max_markets_per_day', '50', 'Maximum AI markets published per day'),
  ('llm_provider', '"openai"', 'LLM provider for market generation'),
  ('betbro_official_user_id', 'null', 'UUID of BetBro official account (set after account creation)')
ON CONFLICT (setting_key) DO NOTHING;

COMMENT ON TABLE event_candidates IS 'Raw events from data sources awaiting scoring';
COMMENT ON TABLE market_drafts IS 'AI-generated bet structures awaiting review/publishing';
COMMENT ON TABLE live_sports_games IS 'Live sports game tracking for real-time markets';

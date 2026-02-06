-- Add daily schedule endpoints for Sportradar (if missing)
UPDATE resolver_configs
SET config = jsonb_set(
  config,
  '{endpoints,schedule_daily}',
  '"/games/{year}/{month}/{date}/schedule.json"',
  true
)
WHERE category = 'sports' AND source = 'sportradar';

-- Sportsdata.io resolvers (NBA/NFL/NHL)
INSERT INTO resolver_configs (category, source, league, config, is_active) VALUES
('sports', 'sportsdata', 'NBA', jsonb_build_object(
  'api_base', 'https://api.sportsdata.io/v3/nba/scores/json',
  'endpoints', jsonb_build_object(
    'games_by_date', '/GamesByDate/{date}',
    'game_summary', '/Game/{game_id}'
  )
), true),
('sports', 'sportsdata', 'NFL', jsonb_build_object(
  'api_base', 'https://api.sportsdata.io/v3/nfl/scores/json',
  'endpoints', jsonb_build_object(
    'games_by_date', '/GamesByDate/{date}',
    'game_summary', '/Game/{game_id}'
  )
), true),
('sports', 'sportsdata', 'NHL', jsonb_build_object(
  'api_base', 'https://api.sportsdata.io/v3/nhl/scores/json',
  'endpoints', jsonb_build_object(
    'games_by_date', '/GamesByDate/{date}',
    'game_summary', '/Game/{game_id}'
  )
), true)
ON CONFLICT DO NOTHING;

-- TheSportsDB resolvers (NBA/NFL/NHL)
INSERT INTO resolver_configs (category, source, league, config, is_active) VALUES
('sports', 'thesportsdb', 'NBA', jsonb_build_object(
  'api_base', 'https://www.thesportsdb.com/api/v1/json/{api_key}',
  'sport_name', 'Basketball',
  'league_name', 'NBA',
  'endpoints', jsonb_build_object(
    'events_day', '/eventsday.php?d={date}&s={sport}&l={league}',
    'game_summary', '/lookupevent.php?id={game_id}'
  )
), true),
('sports', 'thesportsdb', 'NFL', jsonb_build_object(
  'api_base', 'https://www.thesportsdb.com/api/v1/json/{api_key}',
  'sport_name', 'American Football',
  'league_name', 'NFL',
  'endpoints', jsonb_build_object(
    'events_day', '/eventsday.php?d={date}&s={sport}&l={league}',
    'game_summary', '/lookupevent.php?id={game_id}'
  )
), true),
('sports', 'thesportsdb', 'NHL', jsonb_build_object(
  'api_base', 'https://www.thesportsdb.com/api/v1/json/{api_key}',
  'sport_name', 'Ice Hockey',
  'league_name', 'NHL',
  'endpoints', jsonb_build_object(
    'events_day', '/eventsday.php?d={date}&s={sport}&l={league}',
    'game_summary', '/lookupevent.php?id={game_id}'
  )
), true)
ON CONFLICT DO NOTHING;

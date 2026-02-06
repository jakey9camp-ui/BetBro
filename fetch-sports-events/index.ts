import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PROVIDER_PRIORITY = ['sportradar', 'sportsdata', 'thesportsdb'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { league, date } = await req.json();

    // Get resolver configs for this league in preferred order
    const { data: resolverConfigs, error: configError } = await supabaseClient
      .from('resolver_configs')
      .select('*')
      .eq('category', 'sports')
      .eq('league', league)
      .eq('is_active', true);

    if (configError || !resolverConfigs || resolverConfigs.length === 0) {
      throw new Error(`No resolver configs found for league: ${league}`);
    }

    const orderedConfigs = resolverConfigs.sort((a, b) => {
      const aIdx = PROVIDER_PRIORITY.indexOf(a.source);
      const bIdx = PROVIDER_PRIORITY.indexOf(b.source);
      return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
    });

    let games: any[] = [];
    let resolverConfig: any | null = null;

    for (const config of orderedConfigs) {
      try {
        const fetched = await fetchGamesForSource(config, league, date);
        if (fetched && fetched.length > 0) {
          games = fetched;
          resolverConfig = config;
          break;
        }
      } catch (error) {
        console.error(`Fetch failed for ${config.source} (${league}):`, error);
        await supabaseClient.from('auto_bet_logs').insert({
          action: 'fetch',
          status: 'failure',
          message: `Fetch failed for ${config.source} ${league}`,
          details: { error: error.message },
        });
      }
    }

    if (!resolverConfig) {
      return new Response(
        JSON.stringify({ error: `No games available for ${league} from configured sources` }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const candidates = [];

    for (const game of games) {
      const scheduledTime = getScheduledTime(game, resolverConfig.source);
      if (!scheduledTime) continue;

      const now = new Date();
      if (scheduledTime <= now) {
        continue;
      }

      const externalId = getExternalId(game, resolverConfig.source);
      const { data: isDuplicate } = await supabaseClient.rpc('check_duplicate_auto_bet', {
        p_external_id: externalId,
        p_source: resolverConfig.source,
        p_scheduled_start: scheduledTime.toISOString(),
      });

      if (isDuplicate) {
        continue;
      }

      const { data: canPost } = await supabaseClient.rpc('check_auto_posting_limit', {
        p_category: 'sports',
        p_max_limit: 30,
      });

      if (!canPost) {
        console.log('Daily limit reached for sports auto-posts');
        break;
      }

      const candidate = {
        status: 'candidate',
        category: 'sports',
        source: resolverConfig.source,
        external_id: externalId,
        event_data: game,
        resolver_config_id: resolverConfig.id,
        scheduled_start: scheduledTime.toISOString(),
        scheduled_close: scheduledTime.toISOString(),
      };

      const { data: created, error: createError } = await supabaseClient
        .from('auto_bet_candidates')
        .insert(candidate)
        .select()
        .single();

      if (createError) {
        console.error('Failed to create candidate:', createError);
        continue;
      }

      candidates.push(created);

      await supabaseClient.from('auto_bet_logs').insert({
        candidate_id: created.id,
        action: 'fetch',
        status: 'success',
        message: `Fetched game: ${getTeamName(game, 'home')} vs ${getTeamName(game, 'away')}`,
        details: { game_id: externalId, scheduled: scheduledTime },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        candidates_created: candidates.length,
        total_games: games.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in fetch-sports-events:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function getScheduledTime(game: any, source: string): Date | null {
  if (source === 'sportradar') {
    return game.scheduled ? new Date(game.scheduled) : null;
  }
  if (source === 'sportsdata') {
    const dt = game.DateTimeUTC || game.DateTime || game.Day;
    return dt ? new Date(dt) : null;
  }
  if (source === 'thesportsdb') {
    const dt = game.dateEvent || game.strTimestamp || game.strTime;
    return dt ? new Date(dt) : null;
  }
  return null;
}

function getExternalId(game: any, source: string): string {
  if (source === 'sportradar') return game.id;
  if (source === 'sportsdata') return String(game.GameID || game.GlobalGameID || game.id);
  if (source === 'thesportsdb') return String(game.idEvent || game.id);
  return String(game.id || crypto.randomUUID());
}

function getTeamName(game: any, side: 'home' | 'away'): string {
  if (game.home?.name || game.away?.name) {
    return side === 'home' ? game.home?.name : game.away?.name;
  }
  if (game.home_team || game.away_team) {
    return side === 'home' ? game.home_team : game.away_team;
  }
  if (game.HomeTeam || game.AwayTeam) {
    return side === 'home' ? game.HomeTeam : game.AwayTeam;
  }
  if (game.strHomeTeam || game.strAwayTeam) {
    return side === 'home' ? game.strHomeTeam : game.strAwayTeam;
  }
  return side === 'home' ? 'Home' : 'Away';
}

async function fetchGamesForSource(config: any, league: string, date?: string): Promise<any[]> {
  if (config.source === 'sportradar') {
    const apiKey = Deno.env.get('SPORTRADAR_API_KEY');
    if (!apiKey) throw new Error('SPORTRADAR_API_KEY not configured');

    const cfg = config.config;
    const now = new Date();
    const dateObj = date ? new Date(date) : now;
    const year = dateObj.getUTCFullYear();
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getUTCDate()).padStart(2, '0');
    const season = year.toString();

    const scheduleDaily = cfg.endpoints?.schedule_daily;
    const scheduleSeason = cfg.endpoints?.schedule;
    const endpoint = date && scheduleDaily
      ? scheduleDaily
          .replace('{year}', String(year))
          .replace('{month}', month)
          .replace('{date}', day)
      : scheduleSeason?.replace('{season}', season);

    if (!endpoint) throw new Error('Sportradar schedule endpoint not configured');

    const apiUrl = `${cfg.api_base}${endpoint}?api_key=${apiKey}`;
    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error(`Sportradar API error: ${response.status}`);
    const data = await response.json();
    return data.games || data.sport_events || [];
  }

  if (config.source === 'sportsdata') {
    const apiKey = Deno.env.get('SPORTSDATA_API_KEY');
    if (!apiKey) throw new Error('SPORTSDATA_API_KEY not configured');
    const cfg = config.config;
    const dateObj = date ? new Date(date) : new Date();
    const dateStr = dateObj.toISOString().slice(0, 10);
    const endpoint = cfg.endpoints?.games_by_date?.replace('{date}', dateStr);
    if (!endpoint) throw new Error('Sportsdata games_by_date endpoint not configured');
    const apiUrl = `${cfg.api_base}${endpoint}?key=${apiKey}`;
    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error(`Sportsdata API error: ${response.status}`);
    const data = await response.json();
    return Array.isArray(data) ? data : data.games || [];
  }

  if (config.source === 'thesportsdb') {
    const apiKey = Deno.env.get('THESPORTSDB_API_KEY') || '123';
    const cfg = config.config;
    const dateObj = date ? new Date(date) : new Date();
    const dateStr = dateObj.toISOString().slice(0, 10);
    const endpoint = cfg.endpoints?.events_day
      ?.replace('{date}', dateStr)
      ?.replace('{sport}', cfg.sport_name || '')
      ?.replace('{league}', cfg.league_name || '');
    if (!endpoint) throw new Error('TheSportsDB events_day endpoint not configured');
    const apiUrl = `${cfg.api_base.replace('{api_key}', apiKey)}${endpoint}`;
    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error(`TheSportsDB API error: ${response.status}`);
    const data = await response.json();
    return data.events || [];
  }

  throw new Error(`Unsupported source: ${config.source}`);
}

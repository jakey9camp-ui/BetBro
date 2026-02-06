import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: bets, error: betsError } = await supabaseClient
      .from('bets')
      .select('*, resolver_config:resolver_configs(*)')
      .eq('resolution_type', 'official_stats')
      .eq('status', 'locked')
      .not('external_event_id', 'is', null)
      .limit(50);

    if (betsError) {
      throw new Error(`Failed to fetch bets: ${betsError.message}`);
    }

    const results = {
      resolved: 0,
      fallback: 0,
      errors: [],
    } as any;

    for (const bet of bets || []) {
      try {
        const stats = await fetchOfficialStats(bet);

        if (!stats || !stats.final) {
          continue;
        }

        const winner = determineWinner(bet, stats);

        if (!winner) {
          await supabaseClient
            .from('bets')
            .update({
              resolution_type: 'community_vote_fallback',
              updated_at: new Date().toISOString(),
            })
            .eq('id', bet.id);

          results.fallback++;
          continue;
        }

        const { error: resolveError } = await supabaseClient
          .from('bets')
          .update({
            status: 'resolved',
            winning_option_id: winner.id,
            resolved_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', bet.id);

        if (resolveError) {
          throw new Error(`Failed to resolve bet: ${resolveError.message}`);
        }

        await supabaseClient
          .from('auto_bet_candidates')
          .update({
            status: 'resolved',
            updated_at: new Date().toISOString(),
          })
          .eq('bet_id', bet.id);

        await distributePayout(supabaseClient, bet.id, winner.id);
        await updateBroMeters(supabaseClient, bet.id, winner.id);

        results.resolved++;
      } catch (error) {
        console.error(`Error resolving bet ${bet.id}:`, error);
        results.errors.push({ bet_id: bet.id, error: error.message });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in resolve-auto-bets:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function fetchOfficialStats(bet: any): Promise<any> {
  const resolverConfig = bet.resolver_config;
  if (!resolverConfig) {
    throw new Error('No resolver config found');
  }

  const config = resolverConfig.config;

  if (resolverConfig.category === 'sports') {
    if (resolverConfig.source === 'sportradar') {
      const apiKey = Deno.env.get('SPORTRADAR_API_KEY');
      if (!apiKey) throw new Error('SPORTRADAR_API_KEY not configured');

      const summaryEndpoint = config.endpoints.game_summary.replace('{game_id}', bet.external_event_id);
      const apiUrl = `${config.api_base}${summaryEndpoint}?api_key=${apiKey}`;

      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error(`Sportradar API error: ${response.status}`);
      const data = await response.json();

      const isFinal = data.status === 'closed' || data.status === 'complete';
      return {
        final: isFinal,
        home_score: data.home?.points || data.home_points || 0,
        away_score: data.away?.points || data.away_points || 0,
        home_team: data.home?.name || data.home_team,
        away_team: data.away?.name || data.away_team,
      };
    }

    if (resolverConfig.source === 'sportsdata') {
      const apiKey = Deno.env.get('SPORTSDATA_API_KEY');
      if (!apiKey) throw new Error('SPORTSDATA_API_KEY not configured');

      const summaryEndpoint = config.endpoints.game_summary.replace('{game_id}', bet.external_event_id);
      const apiUrl = `${config.api_base}${summaryEndpoint}?key=${apiKey}`;

      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error(`Sportsdata API error: ${response.status}`);
      const data = await response.json();

      const isFinal = data.Status === 'Final' || data.Status === 'Closed';
      return {
        final: isFinal,
        home_score: data.HomeTeamScore || 0,
        away_score: data.AwayTeamScore || 0,
        home_team: data.HomeTeam,
        away_team: data.AwayTeam,
      };
    }

    if (resolverConfig.source === 'thesportsdb') {
      const apiKey = Deno.env.get('THESPORTSDB_API_KEY') || '123';
      const summaryEndpoint = config.endpoints.game_summary.replace('{game_id}', bet.external_event_id);
      const apiUrl = `${config.api_base.replace('{api_key}', apiKey)}${summaryEndpoint}`;

      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error(`TheSportsDB API error: ${response.status}`);
      const data = await response.json();
      const event = data.events?.[0];

      const isFinal = event?.strStatus === 'Match Finished' || event?.intHomeScore !== null;
      return {
        final: Boolean(isFinal),
        home_score: Number(event?.intHomeScore || 0),
        away_score: Number(event?.intAwayScore || 0),
        home_team: event?.strHomeTeam,
        away_team: event?.strAwayTeam,
      };
    }
  }

  if (resolverConfig.category === 'weather') {
    const apiUrl = `${config.api_base}${config.endpoints.observations}`;
    const response = await fetch(apiUrl);

    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const data = await response.json();

    return {
      final: true,
      temperature: data.properties?.temperature?.value,
      precipitation: data.properties?.precipitationLastHour?.value,
    };
  }

  return null;
}

function determineWinner(bet: any, stats: any): any {
  if (bet.resolver_config.category === 'sports') {
    const homeScore = stats.home_score;
    const awayScore = stats.away_score;

    if (homeScore === awayScore) {
      return null;
    }

    const winningTeam = homeScore > awayScore ? stats.home_team : stats.away_team;

    const winningOption = bet.options.find((opt: any) =>
      opt.label === winningTeam || opt.value === winningTeam
    );

    return winningOption || null;
  }

  if (bet.resolver_config.category === 'weather') {
    const match = bet.title.match(/over (\d+)/i);
    if (!match) return null;

    const threshold = parseInt(match[1]);
    const actualValue = stats.temperature;

    const isOver = actualValue > threshold;
    const winningOption = bet.options.find((opt: any) =>
      (isOver && opt.id === 'yes') || (!isOver && opt.id === 'no')
    );

    return winningOption || null;
  }

  return null;
}

async function distributePayout(supabaseClient: any, betId: string, winningOptionId: string) {
  const { data: participations } = await supabaseClient
    .from('bet_participations')
    .select('*')
    .eq('bet_id', betId);

  if (!participations || participations.length === 0) {
    return;
  }

  const totalPot = participations.reduce((sum: number, p: any) => sum + p.amount, 0);
  const winners = participations.filter((p: any) => p.side_chosen === winningOptionId);
  const losers = participations.filter((p: any) => p.side_chosen !== winningOptionId);

  const totalWinningStakes = winners.reduce((sum: number, p: any) => sum + p.amount, 0);
  const totalLosingStakes = losers.reduce((sum: number, p: any) => sum + p.amount, 0);

  if (totalWinningStakes === 0) {
    for (const participation of participations) {
      await supabaseClient.from('transactions').insert({
        user_id: participation.user_id,
        bet_id: betId,
        type: 'refund',
        amount: participation.amount,
      });

      await supabaseClient.rpc('update_wallet_balance', {
        p_user_id: participation.user_id,
        p_amount: participation.amount,
      });
    }
    return;
  }

  for (const winner of winners) {
    const payout = winner.amount + (winner.amount / totalWinningStakes) * totalLosingStakes;

    await supabaseClient.from('transactions').insert({
      user_id: winner.user_id,
      bet_id: betId,
      type: 'payout',
      amount: payout,
    });

    await supabaseClient.rpc('update_wallet_balance', {
      p_user_id: winner.user_id,
      p_amount: payout,
    });
  }
}

async function updateBroMeters(supabaseClient: any, betId: string, winningOptionId: string) {
  const { data: bet } = await supabaseClient
    .from('bets')
    .select('creator_id')
    .eq('id', betId)
    .single();

  if (bet) {
    await supabaseClient.rpc('update_bro_meter', {
      p_user_id: bet.creator_id,
      p_change: 4,
    });
  }

  const { data: participations } = await supabaseClient
    .from('bet_participations')
    .select('user_id, side_chosen')
    .eq('bet_id', betId);

  if (participations) {
    for (const participation of participations) {
      const change = participation.side_chosen === winningOptionId ? 1 : -1;
      await supabaseClient.rpc('update_bro_meter', {
        p_user_id: participation.user_id,
        p_change: change,
      });
    }
  }
}

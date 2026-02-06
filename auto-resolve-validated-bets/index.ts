import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// Fetch sports results from Sportradar
async function fetchSportsResult(resolver: any, eventData: any) {
  const apiKey = Deno.env.get('SPORTRADAR_API_KEY');
  if (!apiKey) {
    throw new Error('Sportradar API key is not configured');
  }

  const league = resolver.config?.league?.toLowerCase();
  const gameId = resolver.config?.game_id || resolver.config?.external_id;

  if (!league || !gameId) {
    throw new Error('Missing game ID or league information');
  }

  // Build API URL (example; adjust per Sportradar docs)
  const url = `https://api.sportradar.com/${league}/games/${gameId}/summary.json?api_key=${apiKey}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Sportradar API error: ${response.status}`);
  }

  const data = await response.json();

  // Parse game result
  if (data.status !== 'closed' && data.status !== 'complete') {
    return { completed: false };
  }

  const homeScore = data.home?.points || data.home_team?.score || 0;
  const awayScore = data.away?.points || data.away_team?.score || 0;

  return {
    completed: true,
    winner: homeScore > awayScore ? 'home' : awayScore > homeScore ? 'away' : 'tie',
    home_score: homeScore,
    away_score: awayScore,
    final: true
  };
}

// Fetch observations from weather APIs
async function fetchWeatherResult(resolver: any, eventData: any) {
  const metric = eventData.metric;
  const location = eventData.location;
  const coordinates = eventData.coordinates;

  // Fetch data by resolver type
  if (resolver.source_name.includes('National Weather Service')) {
    // NWS API
    if (!coordinates) {
      throw new Error('Missing coordinates');
    }

    const { lat, lon } = coordinates;
    const url = `https://api.weather.gov/points/${lat},${lon}`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`NWS API error: ${response.status}`);
    }

    const data = await response.json();
    const observationUrl = data.properties?.observationStations;

    if (!observationUrl) {
      throw new Error('No observation stations found');
    }

    // Get latest observations
    const obsResponse = await fetch(`${observationUrl}/observations/latest`);
    const obsData = await obsResponse.json();

    // Extract data by metric
    let value = null;
    if (metric.includes('temperature')) {
      value = obsData.properties?.temperature?.value;
    } else if (metric.includes('snowfall')) {
      value = obsData.properties?.snowDepth?.value;
    }

    return {
      completed: true,
      value,
      metric,
      timestamp: obsData.properties?.timestamp
    };
  } else if (resolver.source_name.includes('Open-Meteo')) {
    // Open-Meteo API
    if (!coordinates) {
      throw new Error('Missing coordinates');
    }

    const { lat, lon } = coordinates;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Open-Meteo API error: ${response.status}`);
    }

    const data = await response.json();
    
    let value = null;
    if (metric.includes('temperature')) {
      value = data.current_weather?.temperature;
    }

    return {
      completed: true,
      value,
      metric
    };
  }

  throw new Error('Unsupported weather resolver');
}

// Determine winning option
function determineWinner(bet: any, result: any) {
  const validationType = bet.validation_type;

  if (validationType === 'sports') {
    // Sports: determine winner by home/away scores
    const homeTeam = bet.validation_event_id ? 'home' : bet.options[0]?.label;
    const awayTeam = bet.validation_event_id ? 'away' : bet.options[1]?.label;

    if (result.winner === 'tie') {
      return null; // Tie: refund
    }

    // Find the matching option
    const winningOption = bet.options.find((opt: any) => {
      const label = opt.label.toLowerCase();
      return (result.winner === 'home' && label.includes(homeTeam.toLowerCase())) ||
             (result.winner === 'away' && label.includes(awayTeam.toLowerCase()));
    });

    return winningOption?.id || null;
  } else if (validationType === 'weather') {
    // Weather: compare against threshold
    const threshold = bet.validation_threshold;
    const value = result.value;

    if (value === null || value === undefined) {
      return null; // Data unavailable: refund
    }

    // Assume options are "YES" (meets threshold) and "NO" (does not)
    const meetsThreshold = value >= threshold;
    const winningOption = bet.options.find((opt: any) => {
      const label = opt.label.toUpperCase();
      return (meetsThreshold && label === 'YES') || (!meetsThreshold && label === 'NO');
    });

    return winningOption?.id || null;
  }

  return null;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    // Find all validated bets that should auto-resolve
    const { data: bets, error: betsError } = await supabase
      .from('bets')
      .select('*')
      .eq('validation_enabled', true)
      .eq('validation_status', 'validated')
      .eq('status', 'live')
      .lt('end_time', new Date().toISOString());

    if (betsError) throw betsError;

    if (!bets || bets.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No validated bets to resolve', resolved: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const results = [];

    for (const bet of bets) {
      try {
        // Fetch validation event data
        const { data: event, error: eventError } = await supabase
          .from('validation_events')
          .select('*')
          .eq('id', bet.validation_event_id)
          .single();

        if (eventError) throw eventError;

        // Fetch primary resolver
        const { data: resolver, error: resolverError } = await supabase
          .from('validation_resolvers')
          .select('*')
          .eq('id', bet.validation_resolver_primary)
          .single();

        if (resolverError) throw resolverError;

        let result = null;
        let usedFallback = false;

        // Try primary resolver
        try {
          if (bet.validation_type === 'sports') {
            result = await fetchSportsResult(resolver, event.event_data);
          } else if (bet.validation_type === 'weather') {
            result = await fetchWeatherResult(resolver, event.event_data);
          }
        } catch (primaryError) {
          console.error('Primary resolver failed:', primaryError);

          // Try fallback resolver
          if (bet.validation_resolver_fallback) {
            const { data: fallbackResolver } = await supabase
              .from('validation_resolvers')
              .select('*')
              .eq('id', bet.validation_resolver_fallback)
              .single();

            if (fallbackResolver) {
              try {
                if (bet.validation_type === 'sports') {
                  result = await fetchSportsResult(fallbackResolver, event.event_data);
                } else if (bet.validation_type === 'weather') {
                  result = await fetchWeatherResult(fallbackResolver, event.event_data);
                }
                usedFallback = true;
              } catch (fallbackError) {
                console.error('Fallback resolver failed:', fallbackError);
              }
            }
          }
        }

        // If result fetch fails, mark as manual fallback required
        if (!result || !result.completed) {
          await supabase
            .from('bets')
            .update({
              validation_status: 'failed',
              status: 'ended_pending_vote'
            })
            .eq('id', bet.id);

          await supabase
            .from('validation_logs')
            .insert({
              bet_id: bet.id,
              validation_event_id: event.id,
              action: 'auto_resolve_failed',
              status: 'failure',
              message: 'All resolvers failed; fallback to community voting',
              details: { used_fallback: usedFallback }
            });

          results.push({
            bet_id: bet.id,
            status: 'fallback_to_vote',
            message: 'Resolver failed; fallback to community voting'
          });
          continue;
        }

        // Determine winning option
        const winningOptionId = determineWinner(bet, result);

        if (!winningOptionId) {
          // Unable to determine winner, refund
          await supabase
            .from('bets')
            .update({
              status: 'canceled',
              resolved_at: new Date().toISOString()
            })
            .eq('id', bet.id);

          results.push({
            bet_id: bet.id,
            status: 'refunded',
            message: 'Unable to determine winner; refunded'
          });
          continue;
        }

        // Update bet status to resolved
        await supabase
          .from('bets')
          .update({
            status: 'closed_success',
            winning_option_id: winningOptionId,
            resolved_at: new Date().toISOString(),
            actual_end_time: new Date().toISOString()
          })
          .eq('id', bet.id);

        // Invoke payout processing edge function
        await supabase.functions.invoke('process-bet-payout', {
          body: { bet_id: bet.id }
        });

        // Log result
        await supabase
          .from('validation_logs')
          .insert({
            bet_id: bet.id,
            validation_event_id: event.id,
            action: 'auto_resolve_success',
            status: 'success',
            message: `Auto-resolution succeeded${usedFallback ? ' (used fallback resolver)' : ''}`,
            details: { result, used_fallback: usedFallback }
          });

        results.push({
          bet_id: bet.id,
          status: 'resolved',
          winning_option_id: winningOptionId,
          used_fallback: usedFallback
        });
      } catch (error) {
        console.error(`Failed to process bet ${bet.id}:`, error);
        results.push({
          bet_id: bet.id,
          status: 'error',
          error: error.message
        });
      }
    }

    return new Response(
      JSON.stringify({
        message: 'Auto-resolution completed',
        total: bets.length,
        results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error auto-resolving validated bets:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

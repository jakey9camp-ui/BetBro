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

    const { data: betbroAccount } = await supabaseClient
      .from('profiles')
      .select('id')
      .eq('username', 'BetBro')
      .maybeSingle();

    if (!betbroAccount) {
      throw new Error('BetBro official account not found');
    }

    const { data: candidates, error: candidatesError } = await supabaseClient
      .from('auto_bet_candidates')
      .select('*, resolver_config:resolver_configs(*)')
      .eq('status', 'candidate')
      .order('scheduled_start', { ascending: true })
      .limit(50);

    if (candidatesError) {
      throw new Error(`Failed to fetch candidates: ${candidatesError.message}`);
    }

    const results = {
      validated: 0,
      posted: 0,
      rejected: 0,
      errors: [],
    } as any;

    for (const candidate of candidates || []) {
      try {
        const validation = validateCandidate(candidate);

        if (!validation.valid) {
          await supabaseClient
            .from('auto_bet_candidates')
            .update({
              status: 'rejected',
              rejection_reason: validation.reason,
              updated_at: new Date().toISOString(),
            })
            .eq('id', candidate.id);

          await supabaseClient.from('auto_bet_logs').insert({
            candidate_id: candidate.id,
            action: 'validate',
            status: 'failure',
            message: `Rejected: ${validation.reason}`,
          });

          results.rejected++;
          continue;
        }

        const betDraft = generateBetDraft(candidate, betbroAccount.id);

        await supabaseClient
          .from('auto_bet_candidates')
          .update({
            status: 'draft',
            draft_bet: betDraft,
            updated_at: new Date().toISOString(),
          })
          .eq('id', candidate.id);

        const { data: canPost } = await supabaseClient.rpc('check_auto_posting_limit', {
          p_category: candidate.category,
          p_max_limit: 30,
        });

        if (!canPost) {
          console.log('Daily limit reached, stopping auto-posting');
          break;
        }

        const { data: createdBet, error: betError } = await supabaseClient
          .from('bets')
          .insert({
            creator_id: betbroAccount.id,
            type: betDraft.type,
            visibility: 'public',
            status: 'live',
            title: betDraft.title,
            description: betDraft.description,
            options: betDraft.options,
            start_time: new Date().toISOString(),
            end_time: betDraft.end_time,
            resolution_type: 'official_stats',
            external_event_id: candidate.external_id,
            resolver_config_id: candidate.resolver_config_id,
            video_url: betDraft.video_url,
            thumbnail_url: betDraft.thumbnail_url,
            tags: betDraft.tags,
            league: betDraft.league,
          })
          .select()
          .single();

        if (betError) {
          throw new Error(`Failed to create bet: ${betError.message}`);
        }

        await supabaseClient
          .from('auto_bet_candidates')
          .update({
            status: 'auto_live',
            bet_id: createdBet.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', candidate.id);

        await supabaseClient.rpc('increment_auto_posting_count', {
          p_category: candidate.category,
        });

        await supabaseClient.from('auto_bet_logs').insert({
          candidate_id: candidate.id,
          action: 'post',
          status: 'success',
          message: `Posted bet: ${betDraft.title}`,
          details: { bet_id: createdBet.id },
        });

        results.posted++;
      } catch (error) {
        console.error(`Error processing candidate ${candidate.id}:`, error);
        results.errors.push({ candidate_id: candidate.id, error: error.message });

        await supabaseClient.from('auto_bet_logs').insert({
          candidate_id: candidate.id,
          action: 'post',
          status: 'failure',
          message: error.message,
        });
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
    console.error('Error in generate-auto-bets:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function validateCandidate(candidate: any): { valid: boolean; reason?: string } {
  if (!candidate.event_data) {
    return { valid: false, reason: 'Missing event data' };
  }

  if (!candidate.scheduled_start || !candidate.scheduled_close) {
    return { valid: false, reason: 'Missing scheduled times' };
  }

  const scheduledTime = new Date(candidate.scheduled_start);
  const now = new Date();
  if (scheduledTime <= now) {
    return { valid: false, reason: 'Event is in the past' };
  }

  if (!candidate.resolver_config) {
    return { valid: false, reason: 'Missing resolver config' };
  }

  return { valid: true };
}

function generateBetDraft(candidate: any, creatorId: string): any {
  const eventData = candidate.event_data;

  if (candidate.category === 'sports') {
    const { homeTeam, awayTeam } = getTeamsFromEvent(eventData);
    const league = candidate.resolver_config.league || 'Sports';

    return {
      type: 'play',
      title: `${awayTeam} @ ${homeTeam}`,
      description: `Who will win this ${league} game?`,
      options: [
        { id: 'home', label: homeTeam, value: homeTeam },
        { id: 'away', label: awayTeam, value: awayTeam },
      ],
      end_time: candidate.scheduled_close,
      video_url: null,
      thumbnail_url: null,
      tags: [league.toLowerCase(), 'sports', 'auto'],
      league: league,
    };
  }

  if (candidate.category === 'weather') {
    const location = eventData.location || 'Location';
    const metric = eventData.metric || 'temperature';
    const threshold = eventData.threshold || 70;

    return {
      type: 'play',
      title: `Will ${location} ${metric} be over ${threshold}?`,
      description: `Weather prediction for ${new Date(candidate.scheduled_start).toLocaleDateString()}`,
      options: [
        { id: 'yes', label: 'Yes', value: 'yes' },
        { id: 'no', label: 'No', value: 'no' },
      ],
      end_time: candidate.scheduled_close,
      video_url: null,
      thumbnail_url: null,
      tags: ['weather', 'auto'],
      league: null,
    };
  }

  throw new Error(`Unknown category: ${candidate.category}`);
}

function getTeamsFromEvent(eventData: any): { homeTeam: string; awayTeam: string } {
  if (eventData.home?.name || eventData.away?.name) {
    return { homeTeam: eventData.home?.name || 'Home', awayTeam: eventData.away?.name || 'Away' };
  }
  if (eventData.home_team || eventData.away_team) {
    return { homeTeam: eventData.home_team || 'Home', awayTeam: eventData.away_team || 'Away' };
  }
  if (eventData.HomeTeam || eventData.AwayTeam) {
    return { homeTeam: eventData.HomeTeam || 'Home', awayTeam: eventData.AwayTeam || 'Away' };
  }
  if (eventData.strHomeTeam || eventData.strAwayTeam) {
    return { homeTeam: eventData.strHomeTeam || 'Home', awayTeam: eventData.strAwayTeam || 'Away' };
  }
  return { homeTeam: 'Home', awayTeam: 'Away' };
}

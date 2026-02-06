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

    const { marketDraftId, betbroUserId } = await req.json();

    if (!marketDraftId || !betbroUserId) {
      throw new Error('marketDraftId and betbroUserId are required');
    }

    // Get market draft
    const { data: draft, error: draftError } = await supabaseClient
      .from('market_drafts')
      .select('*')
      .eq('id', marketDraftId)
      .single();

    if (draftError || !draft) {
      throw new Error('Market draft not found');
    }

    // Check if already published
    if (draft.status === 'published' || draft.published_bet_id) {
      return new Response(
        JSON.stringify({ error: 'Market draft already published' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Check daily limit
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const { count } = await supabaseClient
      .from('bets')
      .select('id', { count: 'exact', head: true })
      .eq('creator_id', betbroUserId)
      .gte('created_at', today.toISOString());

    const { data: maxSetting } = await supabaseClient
      .from('ai_market_settings')
      .select('setting_value')
      .eq('setting_key', 'max_markets_per_day')
      .single();

    const maxPerDay = maxSetting ? parseInt(maxSetting.setting_value) : 50;

    if ((count || 0) >= maxPerDay) {
      return new Response(
        JSON.stringify({ error: 'Daily market limit reached' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Create bet
    const { data: bet, error: betError } = await supabaseClient
      .from('bets')
      .insert({
        creator_id: betbroUserId,
        type: 'play',
        visibility: 'public',
        status: 'live',
        title: draft.question,
        description: `AI-verified bet\n\nResolution Rules:\n${draft.resolution_rules}\n\nSource: ${draft.resolution_source}`,
        options: draft.outcomes,
        start_time: new Date().toISOString(),
        end_time: draft.close_time,
        evidence_required: false,
        verification_mode: 'vote',
        tags: draft.tags || []
      })
      .select()
      .single();

    if (betError) throw betError;

    // Update market draft
    await supabaseClient
      .from('market_drafts')
      .update({
        status: 'published',
        published_bet_id: bet.id
      })
      .eq('id', marketDraftId);

    return new Response(
      JSON.stringify({ success: true, bet }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error publishing market:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});

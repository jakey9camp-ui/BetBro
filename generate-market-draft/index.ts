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

    const { eventCandidateId } = await req.json();

    if (!eventCandidateId) {
      throw new Error('eventCandidateId is required');
    }

    // Get event candidate
    const { data: event, error: eventError } = await supabaseClient
      .from('event_candidates')
      .select('*')
      .eq('id', eventCandidateId)
      .single();

    if (eventError || !event) {
      throw new Error('Event candidate not found');
    }

    // Check if already has a draft
    const { data: existingDraft } = await supabaseClient
      .from('market_drafts')
      .select('id')
      .eq('event_candidate_id', eventCandidateId)
      .single();

    if (existingDraft) {
      return new Response(
        JSON.stringify({ error: 'Market draft already exists for this event' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Safety check - check blocked topics and keywords
    const { data: safetyFilters } = await supabaseClient
      .from('safety_filters')
      .select('*')
      .eq('active', true);

    const titleLower = event.title.toLowerCase();
    const descLower = (event.description || '').toLowerCase();

    for (const filter of safetyFilters || []) {
      const valueLower = filter.value.toLowerCase();
      if (titleLower.includes(valueLower) || descLower.includes(valueLower)) {
        // Reject event
        await supabaseClient
          .from('event_candidates')
          .update({
            status: 'rejected',
            rejection_reason: `Blocked ${filter.filter_type}: ${filter.reason}`
          })
          .eq('id', eventCandidateId);

        return new Response(
          JSON.stringify({ error: 'Event rejected due to safety filters', reason: filter.reason }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        );
      }
    }

    // Generate market draft using AI
    // NOTE: In production, this would call OpenAI/Anthropic API
    // For now, we'll create a template-based draft
    const marketDraft = generateMarketDraft(event);

    // Insert market draft
    const { data: draft, error: draftError } = await supabaseClient
      .from('market_drafts')
      .insert({
        event_candidate_id: eventCandidateId,
        question: marketDraft.question,
        outcomes: marketDraft.outcomes,
        close_time: marketDraft.close_time,
        resolution_time: marketDraft.resolution_time,
        resolution_source: marketDraft.resolution_source,
        resolution_rules: marketDraft.resolution_rules,
        category: event.category || 'general',
        tags: marketDraft.tags,
        ai_confidence: marketDraft.confidence,
        ai_model: 'template-v1',
        status: 'draft'
      })
      .select()
      .single();

    if (draftError) throw draftError;

    // Update event status
    await supabaseClient
      .from('event_candidates')
      .update({ status: 'approved' })
      .eq('id', eventCandidateId);

    return new Response(
      JSON.stringify({ success: true, draft }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error generating market draft:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});

function generateMarketDraft(event: any) {
  const now = new Date();
  const eventTime = event.event_time ? new Date(event.event_time) : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  // Close time: 1 hour before event or 24 hours from now
  const closeTime = new Date(Math.min(
    eventTime.getTime() - 60 * 60 * 1000,
    now.getTime() + 24 * 60 * 60 * 1000
  ));

  // Resolution time: 2 hours after event
  const resolutionTime = new Date(eventTime.getTime() + 2 * 60 * 60 * 1000);

  let question = event.title;
  let outcomes = [
    { id: 'yes', label: 'YES' },
    { id: 'no', label: 'NO' }
  ];
  let resolutionRules = 'This market will be resolved based on official sources and verified reports.';
  let tags: string[] = [];

  // Sports-specific logic
  if (event.category === 'sports' && event.entities?.teams?.length === 2) {
    const [team1, team2] = event.entities.teams;
    question = `Will ${team1} defeat ${team2}?`;
    outcomes = [
      { id: team1, label: team1 },
      { id: team2, label: team2 }
    ];
    resolutionRules = `This market will be resolved based on the official final score from the game. The team with the higher score wins. In case of overtime, the final result after overtime will be used.`;
    tags = [team1, team2, event.category];
  }

  // News/trend logic
  else if (event.category === 'news' || event.category === 'tech' || event.category === 'business') {
    if (!question.endsWith('?')) {
      question = `Will ${question.toLowerCase()}?`;
    }
    resolutionRules = `This market will be resolved YES if credible news sources (Reuters, AP, Bloomberg, official company announcements) confirm the event occurred by ${resolutionTime.toISOString()}. Otherwise, it resolves NO.`;
    tags = event.tags || [event.category];
  }

  return {
    question,
    outcomes,
    close_time: closeTime.toISOString(),
    resolution_time: resolutionTime.toISOString(),
    resolution_source: event.url || 'Official news sources and verified reports',
    resolution_rules: resolutionRules,
    tags,
    confidence: 0.85
  };
}

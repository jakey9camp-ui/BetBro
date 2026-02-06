const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Mock sports event search (should call Sportradar or other APIs in production)
async function searchSportsEvents(query: string) {
  // This should call a real sports data API.
  // Examples: Sportradar, ESPN API, etc.
  
  // Mock search results
  const mockResults = [
    {
      id: crypto.randomUUID(),
      event_name: 'Utah Jazz vs Los Angeles Lakers',
      event_data: {
        game_id: 'nba_2026_02_10_lal_uta',
        home_team: 'Utah Jazz',
        away_team: 'Los Angeles Lakers',
        home_score: null,
        away_score: null
      },
      league: 'NBA',
      teams: {
        home: 'Utah Jazz',
        away: 'Los Angeles Lakers'
      },
      venue: 'Delta Center',
      scheduled_time: new Date('2026-02-10T19:00:00-07:00').toISOString(),
      external_id: 'nba_2026_02_10_lal_uta',
      source: 'Sportradar',
      confidence_score: 0.95
    }
  ];

  // Simple keyword matching
  const lowerQuery = query.toLowerCase();
  return mockResults.filter(result => 
    result.event_name.toLowerCase().includes(lowerQuery) ||
    result.teams.home.toLowerCase().includes(lowerQuery) ||
    result.teams.away.toLowerCase().includes(lowerQuery)
  );
}

// Mock weather event search
async function searchWeatherEvents(query: string) {
  // This should call a weather API or parse the query.
  
  // Mock search results
  const mockResults = [
    {
      id: crypto.randomUUID(),
      event_name: 'Snowbird Snowfall (24h)',
      event_data: {
        metric: 'snowfall_inches',
        threshold: 14,
        time_window: {
          duration: '24h',
          description: '24 hours ending at 11:59 PM'
        },
        coordinates: { lat: 40.5833, lon: -111.6533 }
      },
      location: 'Snowbird, UT',
      scheduled_time: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      external_id: 'snowbird_snowfall_24h',
      source: 'Snowbird Official + NWS',
      confidence_score: 0.85
    }
  ];

  const lowerQuery = query.toLowerCase();
  return mockResults.filter(result => 
    result.event_name.toLowerCase().includes(lowerQuery) ||
    (result.location && result.location.toLowerCase().includes(lowerQuery))
  );
}

// Mock other stats search
async function searchOtherEvents(query: string) {
  // This can integrate stock APIs, crypto APIs, etc.
  return [];
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query, validation_type } = await req.json();

    if (!query || !validation_type) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let matches = [];

    // Search by validation type
    switch (validation_type) {
      case 'sports':
        matches = await searchSportsEvents(query);
        break;
      case 'weather':
        matches = await searchWeatherEvents(query);
        break;
      case 'other':
        matches = await searchOtherEvents(query);
        break;
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid validation type' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    // Limit to at most 5 results
    const topMatches = matches.slice(0, 5);

    return new Response(
      JSON.stringify({ matches: topMatches }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error searching validation events:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

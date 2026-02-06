const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Fetch sports resolver sources
function getSportsResolvers(eventData: any) {
  const league = eventData.league?.toUpperCase();
  const resolvers = [];

  // Primary resolver: Sportradar
  resolvers.push({
    id: crypto.randomUUID(),
    source_name: `Sportradar ${league}`,
    source_type: 'api',
    description: `${league} official game data and final scores`,
    reliability_rating: 'high',
    data_method: 'API',
    endpoint_url: `https://api.sportradar.com/${league?.toLowerCase()}/`,
    config: {
      league,
      external_id: eventData.external_id,
      game_id: eventData.game_id
    },
    is_primary: true
  });

  // Fallback resolver: ESPN API (if available)
  if (['NBA', 'NFL', 'MLB', 'NHL'].includes(league)) {
    resolvers.push({
      id: crypto.randomUUID(),
      source_name: `ESPN ${league}`,
      source_type: 'api',
      description: `ESPN ${league} game data (fallback)`,
      reliability_rating: 'high',
      data_method: 'API',
      endpoint_url: `https://site.api.espn.com/apis/site/v2/sports/${league.toLowerCase()}/`,
      config: {
        league,
        external_id: eventData.external_id
      },
      is_primary: false
    });
  }

  return resolvers;
}

// Fetch weather resolver sources
function getWeatherResolvers(eventData: any) {
  const resolvers = [];

  // Primary resolver: official weather report
  if (eventData.official_url) {
    resolvers.push({
      id: crypto.randomUUID(),
      source_name: `${eventData.location} Official Weather Report`,
      source_type: 'web',
      description: `${eventData.location} official weather observations`,
      reliability_rating: 'high',
      data_method: 'Official website',
      endpoint_url: eventData.official_url,
      config: {
        location: eventData.location,
        metric: eventData.metric,
        time_window: eventData.time_window
      },
      is_primary: true
    });
  }

  // Fallback resolver: National Weather Service
  if (eventData.coordinates) {
    resolvers.push({
      id: crypto.randomUUID(),
      source_name: 'National Weather Service',
      source_type: 'api',
      description: 'Nearby observation station data from the National Weather Service',
      reliability_rating: 'high',
      data_method: 'API',
      endpoint_url: 'https://api.weather.gov/',
      config: {
        coordinates: eventData.coordinates,
        metric: eventData.metric,
        time_window: eventData.time_window
      },
      is_primary: !eventData.official_url
    });
  }

  // Fallback resolver: Open-Meteo
  if (eventData.coordinates) {
    resolvers.push({
      id: crypto.randomUUID(),
      source_name: 'Open-Meteo',
      source_type: 'api',
      description: 'Historical weather data (fallback source)',
      reliability_rating: 'medium',
      data_method: 'API',
      endpoint_url: 'https://api.open-meteo.com/',
      config: {
        coordinates: eventData.coordinates,
        metric: eventData.metric,
        time_window: eventData.time_window
      },
      is_primary: false
    });
  }

  return resolvers;
}

// Fetch other stats resolver sources
function getOtherResolvers(eventData: any) {
  const resolvers = [];

  // Add resolver based on data source type
  if (eventData.source) {
    resolvers.push({
      id: crypto.randomUUID(),
      source_name: eventData.source,
      source_type: 'api',
      description: `${eventData.metric} data source`,
      reliability_rating: 'medium',
      data_method: 'API',
      endpoint_url: eventData.endpoint_url,
      config: {
        metric: eventData.metric,
        threshold: eventData.threshold
      },
      is_primary: true
    });
  }

  return resolvers;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { event_id, validation_type, event_data } = await req.json();

    if (!validation_type || !event_data) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let resolvers = [];

    // Get resolvers by validation type
    switch (validation_type) {
      case 'sports':
        resolvers = getSportsResolvers(event_data);
        break;
      case 'weather':
        resolvers = getWeatherResolvers(event_data);
        break;
      case 'other':
        resolvers = getOtherResolvers(event_data);
        break;
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid validation type' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    if (resolvers.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No resolver sources available' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ resolvers }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error fetching resolver sources:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

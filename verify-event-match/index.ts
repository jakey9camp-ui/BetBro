const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Validate sports event match
function verifySportsMatch(eventData: any) {
  // Validate required fields
  const required = ['game_id', 'home_team', 'away_team'];
  const missing = required.filter(field => !eventData[field]);
  
  if (missing.length > 0) {
    return {
      verified: false,
      error: `Missing required fields: ${missing.join(', ')}`
    };
  }

  // Validate time
  if (eventData.scheduled_time) {
    const scheduledTime = new Date(eventData.scheduled_time);
    const now = new Date();
    
    if (scheduledTime < now) {
      return {
        verified: false,
        error: 'Game time has passed; validation cannot be created'
      };
    }
  }

  return {
    verified: true,
    event_name: `${eventData.home_team} vs ${eventData.away_team}`,
    validation_data: {
      league: eventData.league,
      teams: {
        home: eventData.home_team,
        away: eventData.away_team
      },
      venue: eventData.venue,
      scheduled_time: eventData.scheduled_time,
      external_id: eventData.game_id
    }
  };
}

// Validate weather event match
function verifyWeatherMatch(eventData: any) {
  // Validate required fields
  if (!eventData.location && !eventData.coordinates) {
    return {
      verified: false,
      error: 'Location or coordinates are required'
    };
  }

  if (!eventData.metric) {
    return {
      verified: false,
      error: 'Weather metric is required (e.g., snowfall, temperature)'
    };
  }

  return {
    verified: true,
    event_name: `${eventData.location || 'Weather Event'} - ${eventData.metric}`,
    validation_data: {
      location: eventData.location,
      coordinates: eventData.coordinates,
      metric: eventData.metric,
      threshold: eventData.threshold,
      time_window: eventData.time_window
    }
  };
}

// Validate other stats match
function verifyOtherMatch(eventData: any) {
  if (!eventData.metric) {
    return {
      verified: false,
      error: 'Metric is required'
    };
  }

  return {
    verified: true,
    event_name: eventData.name || eventData.metric,
    validation_data: {
      metric: eventData.metric,
      threshold: eventData.threshold,
      source: eventData.source
    }
  };
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { event_data, validation_type } = await req.json();

    if (!event_data || !validation_type) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let result;

    // Validate based on validation type
    switch (validation_type) {
      case 'sports':
        result = verifySportsMatch(event_data);
        break;
      case 'weather':
        result = verifyWeatherMatch(event_data);
        break;
      case 'other':
        result = verifyOtherMatch(event_data);
        break;
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid validation type' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    if (!result.verified) {
      return new Response(
        JSON.stringify({ verified: false, error: result.error }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        verified: true,
        event_name: result.event_name,
        validation_data: result.validation_data
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error verifying event match:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

# BetBro Auto-Posting System Documentation

## Overview

The auto-posting system automatically generates and resolves bets from real-world events using licensed data providers. It follows a pipeline: **CANDIDATE → DRAFT → VALIDATED → AUTO-LIVE → CLOSED → RESOLVED/REFUNDED**.

## Data Sources

### Sports (Licensed Providers)

**Sportradar** (Primary)
- **What**: Official sports data provider with real-time stats
- **Coverage**: NBA, NFL, NHL, MLB, College Sports, Soccer, Esports
- **API**: https://developer.sportradar.com/
- **Trial**: Free trial available with limited requests
- **Setup**: Get API key and set `SPORTRADAR_API_KEY` environment variable

**Sportsdata.io** (Secondary)
- **What**: Sports schedules and stats APIs
- **Coverage**: NBA, NFL, NHL, MLB
- **API**: https://sportsdata.io/
- **Setup**: Set `SPORTSDATA_API_KEY` environment variable

**TheSportsDB** (Fallback)
- **What**: Public sports API with schedule data
- **Coverage**: Many leagues, best effort
- **API**: https://www.thesportsdb.com/
- **Setup**: Set `THESPORTSDB_API_KEY` (optional; free key `123` has limits)

### Weather

**National Weather Service API** (Free, US Only)
- **API**: https://api.weather.gov
- **Coverage**: US weather forecasts, alerts, observations
- **No API Key Required**

**Open-Meteo** (Free, Global)
- **API**: https://api.open-meteo.com
- **Coverage**: Global weather forecasts
- **No API Key Required**

## Provider Order

Auto-posting tries providers in this order per league:
1. Sportradar
2. Sportsdata.io
3. TheSportsDB

If one source fails or returns no games, the system falls back to the next source.

## Database Schema

### resolver_configs
Configuration for external data sources
- `category`: 'sports', 'weather'
- `source`: 'sportradar', 'sportsdata', 'thesportsdb', 'nws', 'open_meteo'
- `league`: For sports - 'NBA', 'NFL', etc.
- `config`: JSONB with API endpoints and mapping rules
- `is_active`: Enable/disable resolver

### auto_bet_candidates
Pipeline tracking for auto-generated bets
- `status`: candidate, draft, validated, auto_live, closed, resolved, rejected
- `category`: sports, weather
- `external_id`: Game ID or event ID from source
- `event_data`: Raw event data from API
- `draft_bet`: Generated bet JSON
- `rejection_reason`: Why it was rejected
- `bet_id`: Created bet if posted

### auto_bet_logs
Debug logs for troubleshooting
- `action`: fetch, validate, post, resolve, error
- `status`: success, failure, warning
- `message`: Human-readable message
- `details`: JSONB with API responses, errors

### auto_posting_limits
Daily limits to prevent spam
- `date`: Date of posting
- `category`: sports, weather
- `count`: Number posted today
- `max_limit`: Maximum allowed (default 30)

## Edge Functions

### fetch-sports-events
**Purpose**: Fetch upcoming games using provider order (Sportradar → Sportsdata → TheSportsDB)
**Trigger**: Manual or scheduled (cron)
**Input**: `{ league: 'NBA', date: '2026-01-31' }`
**Process**:
1. Get resolver configs for league
2. Try providers in order
3. Filter upcoming games (not started)
4. Check for duplicates
5. Check daily limit
6. Create candidates

**Output**: `{ candidates_created: 5, total_games: 10 }`

### generate-auto-bets
**Purpose**: Validate candidates and auto-post bets
**Trigger**: Manual or scheduled (every 15 minutes)
**Process**:
1. Get candidates with status='candidate'
2. Validate each candidate
3. Generate bet draft
4. Create bet in database
5. Update candidate status to 'auto_live'
6. Increment daily posting count

**Output**: `{ posted: 3, rejected: 1, errors: [] }`

### resolve-auto-bets
**Purpose**: Fetch official stats and resolve bets
**Trigger**: Manual or scheduled (every 30 minutes)
**Process**:
1. Get bets with resolution_type='official_stats' and status='locked'
2. Fetch game summary from source provider
3. Check if game is final
4. Determine winner from scores
5. Resolve or fallback to community vote

## Setup Instructions

### 1. Set API Keys
Set the following environment variables in Supabase Edge Functions:
```
SPORTRADAR_API_KEY=your_api_key_here
SPORTSDATA_API_KEY=your_api_key_here
THESPORTSDB_API_KEY=your_api_key_here
```

### 2. Test the System
1. Go to `/admin/auto-bets`
2. Click "Fetch NBA Events" (or any league)
3. Check Candidates tab
4. Click "Generate & Post Bets"
5. Check Logs tab for success/failure
6. Wait for games to finish
7. Click "Resolve Bets"

## License & Legal

- **Sportradar**: Requires commercial license for production use
- **Sportsdata.io**: Requires commercial license for production use
- **TheSportsDB**: Free tier has usage limits; paid plan recommended for production
- **BetBro**: Ensure compliance with local gambling laws

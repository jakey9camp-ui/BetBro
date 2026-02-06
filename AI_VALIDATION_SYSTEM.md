# AI Validation System Documentation

## Overview

The AI Validation System allows bet creators to link their bets to real-world data sources (sports results, weather observations, etc.) for automatic resolution. When enabled, bets display a green checkmark badge indicating they can be resolved with trusted official data.

## Features

### 1. Creator Workflow

#### Step 1: Enable AI Validation
- Toggle "Validate with AI" in the Create Bet form
- Helper text explains the feature: "Link this bet to official stats so it can auto-resolve"

#### Step 2: Choose Validation Type
Creators select from:
- **Sports/Events**: Link to sports game results (NBA, NFL, NHL, MLB, etc.)
- **Weather**: Link to weather observations (snowfall, temperature, etc.)
- **Other Stats**: Link to other verifiable data sources (stocks, crypto, etc.)

Each type shows:
- Icon and description
- Example searches
- What data it provides

#### Step 3: Search for Event
- Search input with type-specific placeholders
- Example searches as quick-fill buttons
- AI searches for matching events
- Returns up to 5 top matches

#### Step 4: Confirm Event Match
Each match shows a preview card with:

**For Sports:**
- Event name (e.g., "Utah Jazz vs Los Angeles Lakers")
- League badge (NBA, NFL, etc.)
- Teams (home vs away)
- Scheduled date/time (local timezone)
- Venue location
- Data source (e.g., "Sportradar")
- Confidence score (High/Medium/Low)

**For Weather:**
- Event name (e.g., "Snowbird Snowfall (24h)")
- Location with map pin
- Metric (e.g., "snowfall_inches")
- Time window (e.g., "24 hours ending at 11:59pm")
- Data source (e.g., "Snowbird Official + NWS")
- Confidence score

**Important:** Creator must click "Select this event" to confirm - no auto-selection

#### Step 5: Choose Resolver Sources
System presents available data sources:

**Primary Resolver (Required):**
- Source name (e.g., "Sportradar NBA", "National Weather Service")
- Description of what it provides
- Reliability rating badge (High/Medium/Low)
- Data method (API/Web)
- Link to view source (if available)

**Fallback Resolver (Optional):**
- Backup source if primary fails
- Same information display
- Automatically tries if primary is unreachable

**Example Resolvers:**

Sports:
- Sportradar (High reliability, API)
- ESPN API (High reliability, API, backup)

Weather:
- Official resort/location report (High reliability, Web)
- National Weather Service (High reliability, API)
- Open-Meteo (Medium reliability, API, backup)

#### Step 6: Preview Validation Rules
Final confirmation screen shows:
- ✓ Event/Stat confirmed
- Validation type badge
- Event details (teams, time, location, etc.)
- Primary resolver name
- Fallback resolver name (if selected)
- Resolution rules explanation
- Green checkmark indicator

**Resolution Rules Example (Sports):**
"After the game ends, the system will fetch the official score from Sportradar NBA, automatically determine the winner, and distribute payouts. If the primary source is unavailable, it will use ESPN API as backup. If both fail, it will trigger community voting (1 hour)."

**Resolution Rules Example (Weather):**
"At the end of the specified time window, the system will fetch snowfall_inches from Snowbird Official Snow Report, compare it to the threshold of 14, and automatically resolve the bet. If the primary source is unavailable, it will use National Weather Service as backup. If both fail, it will trigger community voting (1 hour)."

### 2. Validation Badge System

**Green Checkmark (Validated):**
- Status: `validated`
- Meaning: AI-validated, can auto-resolve
- Tooltip: "AI validated (auto-resolvable)"
- Display: Green ✓ icon with "AI validated" text

**Gray Clock (Pending):**
- Status: `pending`
- Meaning: Creator started but didn't finish setup
- Tooltip: "Validation pending (creator setup incomplete)"
- Display: Gray clock icon with "Pending" text

**Yellow Warning (Failed):**
- Status: `failed`
- Meaning: Resolver unreachable, needs manual fallback
- Tooltip: "Validation failed (resolver unreachable) → manual fallback required"
- Display: Yellow warning icon with "Failed" text

**Badge Locations:**
- Bet cards in feed (top-right, next to bet type badge)
- Bet detail page (top-right, below status badge)
- Search results
- Profile bet grids

### 3. Auto-Resolution Engine

**How It Works:**

1. **Scheduled Check**: Edge function runs periodically (e.g., every 5 minutes)
2. **Find Eligible Bets**: Queries for bets with:
   - `validation_enabled = true`
   - `validation_status = 'validated'`
   - `status = 'live'`
   - `end_time < now()`

3. **Fetch Official Data**:
   - Try primary resolver first
   - If fails, try fallback resolver
   - If both fail, mark as `failed` and trigger community vote

4. **Determine Winner**:
   - **Sports**: Compare final scores, determine winning team
   - **Weather**: Compare observed value to threshold
   - **Other**: Custom logic based on metric

5. **Resolve Bet**:
   - Update bet status to `closed_success`
   - Set `winning_option_id`
   - Call `process-bet-payout` to distribute winnings
   - Update Bro Meters (+4 creator, +1 winners, -1 losers)

6. **Log Results**:
   - Insert into `validation_logs` table
   - Track which resolver was used
   - Record success/failure/warning status

**Fallback to Community Vote:**
If all resolvers fail:
- Update `validation_status` to `failed`
- Update `status` to `ended_pending_vote`
- Start 1-hour voting window
- Participants vote on outcome
- Unanimous → payout, Split → refund + penalties

### 4. Database Schema

**bets table (new fields):**
```sql
validation_enabled BOOLEAN DEFAULT FALSE
validation_type TEXT CHECK (validation_type IN ('sports', 'weather', 'other'))
validation_event_id UUID
validation_metric TEXT
validation_threshold NUMERIC
validation_time_window JSONB
validation_resolver_primary TEXT
validation_resolver_fallback TEXT
validation_resolution_method TEXT CHECK (validation_resolution_method IN ('auto', 'manual_fallback'))
validation_status TEXT DEFAULT 'pending' CHECK (validation_status IN ('pending', 'validated', 'failed'))
validation_confidence NUMERIC
```

**validation_events table:**
```sql
id UUID PRIMARY KEY
validation_type TEXT NOT NULL
event_name TEXT NOT NULL
event_data JSONB NOT NULL
league TEXT
teams JSONB
venue TEXT
location TEXT
scheduled_time TIMESTAMPTZ
external_id TEXT
source TEXT NOT NULL
confidence_score NUMERIC
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

**validation_resolvers table:**
```sql
id UUID PRIMARY KEY
validation_event_id UUID REFERENCES validation_events(id)
source_name TEXT NOT NULL
source_type TEXT NOT NULL CHECK (source_type IN ('api', 'web', 'manual'))
description TEXT
reliability_rating TEXT CHECK (reliability_rating IN ('high', 'medium', 'low'))
data_method TEXT
endpoint_url TEXT
config JSONB
is_primary BOOLEAN DEFAULT FALSE
created_at TIMESTAMPTZ
```

**validation_logs table:**
```sql
id UUID PRIMARY KEY
bet_id UUID REFERENCES bets(id)
validation_event_id UUID REFERENCES validation_events(id)
action TEXT NOT NULL
status TEXT NOT NULL CHECK (status IN ('success', 'failure', 'warning'))
message TEXT
details JSONB
created_at TIMESTAMPTZ
```

### 5. Edge Functions

**search-validation-events:**
- Input: `{ query: string, validation_type: 'sports' | 'weather' | 'other' }`
- Output: `{ matches: EventMatch[] }` (max 5 results)
- Logic: Search for events matching query, return with confidence scores

**verify-event-match:**
- Input: `{ event_data: any, validation_type: string }`
- Output: `{ verified: boolean, event_name?: string, validation_data?: any, error?: string }`
- Logic: Validate required fields, check time constraints, format data

**fetch-resolver-sources:**
- Input: `{ event_id: string, validation_type: string, event_data: any }`
- Output: `{ resolvers: ValidationResolver[] }`
- Logic: Return available data sources based on event type and data

**auto-resolve-validated-bets:**
- Input: None (runs on schedule)
- Output: `{ message: string, total: number, results: ResolveResult[] }`
- Logic: Find eligible bets, fetch official data, determine winners, resolve bets

### 6. Resolver Registry

**Modular Provider System:**

```typescript
interface ResolverProvider {
  name: string;
  type: 'sports' | 'weather' | 'other';
  description: string;
  reliability: 'high' | 'medium' | 'low';
  dataMethod: 'api' | 'web';
  supports: (validationType: ValidationType, eventData: any) => boolean;
  getResolverConfig: (eventData: any) => ResolverConfig;
}
```

**Built-in Providers:**

1. **SportsResolverProvider** (Sportradar)
   - Supports: NBA, NFL, NHL, MLB
   - Reliability: High
   - Method: API
   - Requires: `SPORTRADAR_API_KEY` environment variable

2. **WeatherOfficialResolverProvider**
   - Supports: Official resort/location reports
   - Reliability: High
   - Method: Web scraping
   - Requires: `official_url` in event data

3. **WeatherNWSResolverProvider** (National Weather Service)
   - Supports: US locations with coordinates
   - Reliability: High
   - Method: API (free, no key required)

4. **WeatherOpenMeteoResolverProvider**
   - Supports: Any location with coordinates
   - Reliability: Medium
   - Method: API (free, no key required)

**Adding New Providers:**
```typescript
import { resolverRegistry } from '@/services/resolvers';

class CustomResolverProvider implements ResolverProvider {
  // ... implement interface
}

resolverRegistry.registerProvider(new CustomResolverProvider());
```

### 7. Safety & Quality Rules

**Validation Requirements:**
- Clear outcomes (YES/NO or Team A/Team B)
- Close time before event start (sports)
- Time window defined (weather)
- Valid resolver sources available

**Duplicate Prevention:**
- Check `external_id + source + scheduled_time`
- Warn creator if validated bet already exists for same event

**Rate Limiting:**
- Optional: Limit validated bets per user per day
- Prevent spam of auto-resolved bets

**Time Constraints:**
- Sports: Bet must close before game starts
- Weather: Time window must be clearly defined
- No retroactive validation (past events)

**Data Quality:**
- Confidence score must be ≥ 0.5 (medium or high)
- Required fields must be present
- Resolver must be reachable (health check optional)

### 8. Error Handling

**Resolver Failures:**
1. Primary resolver fails → Try fallback
2. Both fail → Mark as `failed`, trigger community vote
3. Log failure details for debugging

**Invalid Data:**
- Missing required fields → Reject validation
- Past event time → Reject validation
- No resolvers available → Reject validation

**Network Issues:**
- Timeout after 10 seconds
- Retry once before failing
- Log error details

**Edge Cases:**
- Tie game → Refund all participants
- Data unavailable → Community vote
- Conflicting data → Use primary resolver

### 9. UI Components

**ValidationToggle:**
- Switch to enable/disable AI validation
- Icon: Sparkles (✨)
- Helper text explaining feature

**ValidationTypeSelector:**
- Radio group with 3 options
- Each option shows icon, label, description, examples
- Visual feedback on selection

**EventSearchInput:**
- Search input with type-specific placeholder
- Search button with loading state
- Example searches as quick-fill buttons
- Info box explaining search doesn't create bet

**EventMatchCard:**
- Preview card for each search result
- Shows all relevant event details
- Confidence badge (High/Medium/Low)
- Select button (or "Already Selected" state)

**ResolverOptionsList:**
- Primary resolver section (required)
- Fallback resolver section (optional)
- Each resolver shows name, description, reliability, method
- External link to view source

**ValidationRulesPreview:**
- Success-themed card (green border)
- Event/stat summary
- Resolver information
- Resolution rules explanation
- Green checkmark indicator

**ValidationBadge:**
- Small badge with icon + text
- Tooltip on hover
- Color-coded by status (green/gray/yellow)

### 10. Testing Checklist

**Creator Flow:**
- [ ] Toggle validation on/off
- [ ] Select each validation type
- [ ] Search for sports events
- [ ] Search for weather events
- [ ] Select event from results
- [ ] Choose primary resolver
- [ ] Choose fallback resolver (optional)
- [ ] Preview validation rules
- [ ] Create validated bet
- [ ] Verify green checkmark appears

**Auto-Resolution:**
- [ ] Create validated sports bet
- [ ] Wait for game to end
- [ ] Run auto-resolve function
- [ ] Verify bet resolves correctly
- [ ] Check payouts distributed
- [ ] Verify Bro Meters updated

**Fallback Scenarios:**
- [ ] Primary resolver fails → Uses fallback
- [ ] Both resolvers fail → Community vote
- [ ] Invalid data → Refunds participants
- [ ] Network timeout → Retries then fails

**UI Display:**
- [ ] Green checkmark on bet cards
- [ ] Badge on bet detail page
- [ ] Tooltip shows correct text
- [ ] Status updates correctly

### 11. Future Enhancements

**Additional Validation Types:**
- Stock prices (Yahoo Finance, Alpha Vantage)
- Cryptocurrency (CoinGecko, Binance)
- Election results (AP, Reuters)
- Box office numbers (Box Office Mojo)
- Social media metrics (Twitter, Instagram)

**Advanced Features:**
- Live in-game betting with real-time updates
- Player props (points, rebounds, assists)
- Partial auto-resolution (some outcomes auto, some manual)
- Multi-event parlays
- Conditional bets (if X then Y)

**Resolver Improvements:**
- Health checks before bet creation
- Resolver uptime monitoring
- Automatic failover to backup sources
- Resolver performance metrics
- User-submitted resolver sources

**UI Enhancements:**
- Event calendar view
- Popular events suggestions
- Trending validated bets
- Validation success rate display
- Creator validation stats

## Troubleshooting

**"No matches found":**
- Try different search terms
- Check spelling
- Use team names instead of city names
- Try shorter queries

**"Validation failed":**
- Check if event time has passed
- Verify resolver sources are available
- Check network connectivity
- Review validation logs

**"Resolver unreachable":**
- Primary and fallback both failed
- Bet will use community vote
- Check resolver status page
- Contact support if persistent

**"Duplicate event":**
- Another validated bet exists for same event
- Choose different event or join existing bet
- Prevents multiple bets on same outcome

## API Keys Required

**Sportradar (Sports):**
- Get free trial at developer.sportradar.com
- Set `SPORTRADAR_API_KEY` in Supabase Edge Function secrets
- 1 request/second, 1000/month limit on trial

**National Weather Service (Weather):**
- No API key required
- Free public API
- Rate limit: reasonable use

**Open-Meteo (Weather):**
- No API key required
- Free public API
- Rate limit: 10,000 requests/day

## Support

For issues or questions:
1. Check validation logs in database
2. Review Edge Function logs in Supabase dashboard
3. Test resolvers manually with sample data
4. Contact development team with bet ID and error details

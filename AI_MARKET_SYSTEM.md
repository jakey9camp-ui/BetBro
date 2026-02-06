# BetBro AI Market Generation System

## Overview

The AI Market Generation System automatically discovers real-world events from multiple data sources, generates verified bet markets using AI, and publishes them through the BetBro official account. This creates a continuous stream of high-quality, real-world betting opportunities.

## Architecture

### 1. Data Pipeline

```
Data Sources → Event Detection → Market Drafting → Safety Gate → Publishing → Feed
```

### 2. Database Tables

#### `event_candidates`
Raw events from data sources awaiting scoring.

**Fields:**
- `source`: 'news_rss', 'google_trends', 'sports_api', 'calendar', 'social'
- `title`, `description`, `url`
- `category`: 'sports', 'entertainment', 'tech', 'politics', 'business'
- `entities`: JSON with teams, players, companies, places
- `market_worthiness_score`: 0-100
- `status`: 'pending', 'scored', 'approved', 'rejected', 'duplicate'

#### `market_drafts`
AI-generated bet structures awaiting review/publishing.

**Fields:**
- `question`: Clear, specific bet question
- `outcomes`: JSON array of options (YES/NO or multiple choice)
- `close_time`: When market stops taking entries
- `resolution_time`: When it can be resolved
- `resolution_source`: Exact link/type for resolution
- `resolution_rules`: Bullet rules, edge cases
- `category`, `tags`
- `ai_confidence`: 0.00 to 1.00
- `status`: 'draft', 'in_review', 'approved', 'rejected', 'published'

#### `live_sports_games`
Live sports game tracking for real-time markets.

**Fields:**
- `sport`: 'nba', 'nhl', 'nfl'
- `external_game_id`: Unique ID from sports API
- `home_team`, `away_team`
- `game_status`: 'scheduled', 'live', 'final', 'postponed'
- `game_state`: Full game state data (JSON)

#### `safety_filters`
Blocked topics, entities, and keywords.

**Pre-configured filters:**
- self-harm, minors, illegal_activity, violence, hate_speech
- Keywords: suicide, murder, child

#### `ai_market_settings`
System configuration.

**Settings:**
- `min_worthiness_score`: 70 (minimum score to become market)
- `auto_publish_enabled`: false (require human review)
- `sports_enabled`: true
- `news_enabled`: true
- `max_markets_per_day`: 50
- `llm_provider`: "openai"
- `betbro_official_user_id`: UUID of BetBro account

### 3. Edge Functions

#### `generate-market-draft`
Converts event candidates into market drafts.

**Process:**
1. Fetch event candidate
2. Check for existing draft
3. Run safety filters (blocked topics/keywords)
4. Generate market structure:
   - Question formatting
   - Outcome options
   - Close/resolution times
   - Resolution rules
   - Tags and categorization
5. Calculate AI confidence score
6. Insert draft with status 'draft'

**Sports Logic:**
- Detects team matchups
- Creates "Will Team A defeat Team B?" format
- Sets close time 1 hour before game
- Sets resolution time 2 hours after game
- Uses official box scores for resolution

**News/Trends Logic:**
- Converts statements to questions
- Creates YES/NO outcomes
- Requires credible source confirmation
- Sets reasonable time horizons

#### `publish-ai-market`
Publishes approved drafts as live bets.

**Process:**
1. Fetch market draft
2. Check if already published
3. Verify daily limit (max_markets_per_day)
4. Create bet in `bets` table:
   - Creator: BetBro official account
   - Type: 'play'
   - Visibility: 'public'
   - Status: 'live'
   - Description includes resolution rules
5. Update draft status to 'published'
6. Link bet ID to draft

### 4. Admin Review Queue

**Page:** `/admin/ai-markets`

**Features:**
- View pending market drafts
- See AI confidence scores
- Review resolution rules and sources
- Approve (publish) or reject drafts
- Track published markets

**Tabs:**
- Pending Review: Drafts awaiting approval
- In Review: Drafts being evaluated

## Usage

### For Administrators

1. **Review Queue Access:**
   ```
   Navigate to /admin/ai-markets
   ```

2. **Review Draft:**
   - Check question clarity
   - Verify outcomes are unambiguous
   - Confirm resolution source is reliable
   - Review resolution rules for edge cases
   - Check AI confidence score

3. **Publish Market:**
   - Click "Publish Market" button
   - Market goes live immediately
   - Appears in user feeds (For You, Explore, etc.)
   - Users can start placing bets

4. **Reject Draft:**
   - Click "Reject" button
   - Draft marked as rejected
   - Can add review notes

### For Developers

#### Adding Event Candidates

```typescript
// Insert event candidate
const { data, error } = await supabase
  .from('event_candidates')
  .insert({
    source: 'sports_api',
    source_id: 'game_12345',
    title: 'Lakers vs Warriors',
    description: 'NBA Regular Season Game',
    category: 'sports',
    entities: {
      teams: ['Lakers', 'Warriors'],
      players: ['LeBron James', 'Stephen Curry']
    },
    event_time: '2026-02-15T19:00:00Z',
    market_worthiness_score: 95
  });
```

#### Generating Market Draft

```typescript
// Call Edge Function
const { data, error } = await supabase.functions.invoke('generate-market-draft', {
  body: { eventCandidateId: 'uuid-here' }
});
```

#### Publishing Market

```typescript
// Call Edge Function
const { data, error } = await supabase.functions.invoke('publish-ai-market', {
  body: {
    marketDraftId: 'uuid-here',
    betbroUserId: 'betbro-official-uuid'
  }
});
```

## Data Source Integration

### Sports APIs (Recommended)

**NBA/NHL/NFL:**
- SportsData.io
- The Odds API
- ESPN API
- Official league APIs

**Integration Pattern:**
```typescript
// Fetch upcoming games
const games = await fetchUpcomingGames('nba');

// Insert as event candidates
for (const game of games) {
  await supabase.from('event_candidates').insert({
    source: 'sports_api',
    source_id: game.id,
    title: `${game.home_team} vs ${game.away_team}`,
    category: 'sports',
    entities: { teams: [game.home_team, game.away_team] },
    event_time: game.scheduled_time,
    market_worthiness_score: 90
  });
}
```

### News RSS Feeds

**Sources:**
- Reuters, AP, Bloomberg
- Tech: TechCrunch, The Verge
- Business: WSJ, Financial Times

**Integration Pattern:**
```typescript
// Parse RSS feed
const articles = await parseRSSFeed('https://reuters.com/feed');

// Score and insert
for (const article of articles) {
  const score = calculateMarketWorthiness(article);
  if (score >= 70) {
    await supabase.from('event_candidates').insert({
      source: 'news_rss',
      title: article.title,
      description: article.summary,
      url: article.link,
      category: detectCategory(article),
      market_worthiness_score: score
    });
  }
}
```

### Google Trends

**Integration Pattern:**
```typescript
// Fetch trending topics
const trends = await fetchGoogleTrends();

// Filter and insert
for (const trend of trends) {
  if (isBettable(trend)) {
    await supabase.from('event_candidates').insert({
      source: 'google_trends',
      title: trend.title,
      category: 'trending',
      market_worthiness_score: trend.velocity
    });
  }
}
```

## Market Worthiness Scoring

### Scoring Factors (0-100)

1. **Popularity/Velocity (30 points)**
   - Trending speed
   - Search volume
   - Social mentions

2. **Clarity (25 points)**
   - Can be phrased as yes/no or multiple choice
   - Unambiguous outcomes
   - Clear winning condition

3. **Resolvability (25 points)**
   - Reliable public source exists
   - Objective criteria
   - Verifiable outcome

4. **Time Horizon (10 points)**
   - Resolves within defined window
   - Not too far in future
   - Not too immediate

5. **Uniqueness (10 points)**
   - Not duplicate of existing market
   - Novel angle or framing

### Threshold

- **Minimum Score:** 70
- **Auto-Approve:** 90+ (if auto_publish_enabled)
- **Reject:** <50

## Safety & Quality

### Automated Checks

1. **Topic Safety Classifier**
   - Blocks disallowed categories
   - Checks against safety_filters table

2. **Duplicate Detector**
   - Semantic similarity check
   - Prevents redundant markets

3. **Ambiguity Detector**
   - Flags unclear wording
   - Requires objective criteria

4. **Source Validation**
   - Must have trusted resolver
   - Verifies URL accessibility

### Human Review (Recommended)

- Review queue for final approval
- Can edit close/resolution times
- Confirm resolution source
- Add clarifying notes

## Feed Integration

### Surfacing AI Markets

AI-generated markets appear in:
- **For You:** Personalized based on user interests
- **Explore:** Trending and high-confidence markets
- **Category Pages:** Sports, News, Tech, etc.
- **Live:** Real-time sports markets

### Ranking Signals

1. **Personalization:** User interest tags match
2. **Trending Velocity:** Rapid participation growth
3. **Freshness:** Recently published
4. **Creator Trust:** BetBro official badge
5. **AI Confidence:** Higher confidence = higher rank

## Best Practices

### Market Quality

✅ **DO:**
- Use objective, verifiable criteria
- Cite specific resolution sources
- Set reasonable time windows
- Include edge case rules
- Use clear, simple language

❌ **DON'T:**
- Create vague markets ("Will things go well?")
- Use subjective criteria ("Will it be good?")
- Set unrealistic time horizons
- Omit resolution sources
- Use slang or ambiguous terms

### Resolution Rules Template

```
This market will resolve [OUTCOME] if:
- [Specific condition 1]
- [Specific condition 2]

Resolution Source: [Exact URL or type]

Edge Cases:
- If [scenario], then [resolution]
- If [scenario], then [resolution]

Deadline: [Timestamp]
```

### Example Markets

**Good:**
```
Question: Will the Lakers defeat the Warriors on Feb 15, 2026?
Outcomes: Lakers, Warriors
Resolution: Official NBA box score at end of game (including OT)
Source: NBA.com official stats
Close: 1 hour before tipoff
```

**Bad:**
```
Question: Will the Lakers play well?
Outcomes: Yes, No
Resolution: Based on vibes
Source: TBD
```

## Monitoring

### Key Metrics

- **Event Ingestion Rate:** Events/hour by source
- **Market Worthiness Distribution:** Score histogram
- **Draft Generation Success Rate:** % passing safety
- **Publish Rate:** Drafts published/day
- **User Engagement:** Participation rate on AI markets
- **Resolution Accuracy:** % resolved correctly

### Alerts

- Safety filter violations
- Duplicate market attempts
- Daily limit approaching
- Low AI confidence (<0.7)
- Resolution source failures

## Future Enhancements

1. **LLM Integration:**
   - OpenAI GPT-4 for market generation
   - Claude for safety classification
   - Improved question phrasing

2. **Live Sports Engine:**
   - Real-time game tracking
   - In-game micro-markets
   - Auto-lock on play start
   - Auto-resolve from official stats

3. **Advanced Scoring:**
   - Machine learning models
   - Historical performance data
   - User feedback loops

4. **Auto-Resolution:**
   - API-based outcome verification
   - Automated payout distribution
   - Dispute handling

5. **Creator Submissions:**
   - User-proposed markets
   - Community voting
   - Reward system

## Support

For questions or issues:
- Review queue: `/admin/ai-markets`
- Database tables: `event_candidates`, `market_drafts`
- Edge Functions: `generate-market-draft`, `publish-ai-market`
- Settings: `ai_market_settings` table

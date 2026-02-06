# BetBro Application Requirements Document

## 1. Application Overview

### 1.1 Application Name
BetBro

### 1.2 Application Description
BetBro is a social betting platform combining TikTok-style video feeds with peer-to-peer betting mechanics. Users can create video-based bets, join others' bets using virtual currency (BroBucks), and resolve outcomes through community voting and evidence verification. The platform features a trust scoring system (Broameter), achievement tracking with seasonal trophy rankings, clan social elements including chat and leaderboards, and AI-driven real-world event markets published by the official BetBro account. Creators can enable AI verification to link bets to trusted data sources for automatic resolution. Bet types (Flash or Play) are automatically determined based on bet duration without manual selection. Users can tag friends in bets and optionally enable bribery for tagged users. Optional punishments can be set, including fairness and completion voting. The platform includes comprehensive social features such as likes, comments, reposts, and sharing.

### 1.3 Application Logo
Use the uploaded image ChatGPT Image Nov 14, 2025, 09_26_05 AM copy.png as the application logo.

## 2. Core Features

### 2.1 User Authentication & Onboarding
- Phone number + SMS verification
- Apple Login
- Google Login (using OSS Google login method)
- Username creation (3-20 characters, alphanumeric + underscore)
- Profile setup (avatar, banner, bio up to 120 characters)
- Interest selection for feed personalization
- Privacy settings (public/private profile, DM permissions)
- New users initially allocated: 500 BroBucks

### 2.2 Home Feed (TikTok-Style with Enhanced Tab Navigation)

#### 2.2.1 Tab Behavior
- Tab row remains fixed at top when scrolling feed content
- On small screens: allow horizontal scrolling of tab row while maintaining tab order
- Double-tap active tab: scroll to top of feed
- Preserve scroll position for each tab when switching tabs for better UX
- Tab order (left to right): Live, Friends, Trending, Sports/Events, Local, Search

#### 2.2.2 Tab Icons
- Use consistent icon set (Lucide, SF Symbols, or Material)
- Live: broadcast or lightning icon (filled)
- Friends: user icon (filled)
- Trending: flame or trending-up icon (filled)
- Sports/Events: trophy or stadium icon (filled)
- Local: map-pin icon (filled)
- Search: search icon (filled)

#### 2.2.3 Standard Feed Card Layout
Every bet card across all tabs displays:
- Video thumbnail (or live badge if currently live)
- Bet title
- Creator username + avatar
- Bet type badge (⚡ Flash if duration < 1 hour, ▶️ Play if duration ≥ 1 hour)
- AI verification badge (green checkmark if verified)
- Stake amount (BroBucks) and participant count
- Time indicator:
  - Live bets: live badge + time remaining
  - Upcoming: starts in X hours/days
  - Ended: ended timestamp
- Primary action button: Open / Join / Vote (context-dependent)
- **Bottom-left social actions row (always visible)**:
  - ❤️ Like (toggles on/off, shows like count)
  - 💬 Comment (opens comment thread, shows comment count)
  - ✈️ Send (opens share sheet: send to friends / DM / copy link)
- **Top-right action**:
  - 🔁 Repost button (tap to repost/unrepost, shows repost status)

#### 2.2.4 Present ↔ Past Bets Toggle

**Goal**: Add a persistent button in the bottom-left corner on the Home page that switches the feed between Present (default) and Past modes.

**Button Placement + Persistence**:
- Position: bottom-left, above the bottom nav (so it doesn't get covered)
- Always visible on Home, no matter which Home section is open (For You / Live / Friends / Following / etc.)
- Stays fixed while scrolling (floating button)

**Default Behavior**:
- Every time the user enters Home (from another tab or reopening app): Default mode = Present
- Past mode should NOT stick between visits

**Button States**:
- Present mode (default):
  - Label: Present
  - Icon: 🟢 (or live style icon)
  - Visual: brighter/glow
- Past mode:
  - Label: Past
  - Icon: 🕒 (history/clock)
  - Visual: darker/muted

**Interaction**:
- Tap button toggles: Present → Past or Past → Present
- Add a quick visual change so it's obvious

**Feed Content Changes**:
- Present mode feed includes:
  - Bets with status: open, active, pending_vote, in_progress
  - Anything not fully resolved yet
- Past mode feed includes:
  - Bets with status: completed, resolved, canceled, refunded
  - Each bet card must show outcome:
    - Result banner: Won / Lost / Refunded / Disputed
    - Optional: payout summary and vote outcome

**Filter Hint**:
- When user is in Past mode, show a small label at top of feed: Viewing: Past Bets
- So they don't forget they toggled it

**Implementation Logic**:
- Home screen state: feedView = present by default on screen mount / focus
- Button toggles feedView
- Query/filter depends on feedView
- On leaving Home and coming back: reset to present

#### 2.2.5 Live Tab
**Goal**: Show ongoing or upcoming event bets

**Sections (top to bottom)**:
1. Live Now: currently in-progress matches/events
2. Starting Soon: events starting within 6-24 hours
3. Today: remaining events scheduled for today
4. This Week (optional): events within next 7 days

**Live Card Features**:
- Live badge with score/time (if sports data source available)
- Quick actions:
  - Join bet button
  - View markets button (if multiple markets exist for one event)
  - Market rules display
- Social actions row (bottom-left): Like, Comment, Send
- Repost button (top-right)

**Supported Market Types**:
- Team win/loss bets
- Over/under style bets (e.g., player scoring)
- If over/under not yet supported, show only win/loss events

**Ending + Resolution**:
- Events with official stats sources (sports APIs): auto-resolve
- Events without stats sources: fallback to voting timer system

#### 2.2.6 Friends Tab
**Goal**: Show content only from users you follow

**Filter chips (top)**:
- All
- Posted
- Reposts
- My Clan (if clan exists)

**Sort options**:
- Default: Recent
- Optional toggle: Most Active (based on likes/comments/joins among friends)

**Card Features**:
- If content is repost, show reposted by @friend banner
- Standard feed card layout with social actions and repost button

**Repost Display**:
- Header: @friend reposted
- Show the bet post underneath as a normal bet card
- Ranking priority: most recent reposts first

#### 2.2.7 Trending Tab
**Goal**: Show most popular and high-engagement content

**Ranking Formula**:
```
TrendingScore = (joins × 3) + (comments × 2) + (shares × 4) + (votes × 2) + (likes × 1) + (reposts × 3)
multiplied by recency boost (newer content boosted)
multiplied by velocity factor (fast growth boosted)
multiplied by verification boost (1.1x if AI verified)
```

**Filter Options**:
- Time window: Today / This Week / This Month
- Bet type: Flash / Play
- Category tags: Sports, Local, Challenges, etc.

#### 2.2.8 Sports/Events Tab
**Goal**: Browse by sport, esports, and events

**Top Controls**:
- League/sport selector tabs:
  - NBA, NFL, NHL, MLB, College, Soccer, UFC, Esports, Other
- Status filter:
  - Live / Upcoming / Ended
- Optional team filter:
  - Favorite teams prioritized

**Content Display**:
- Event list cards (similar to Live tab layout)
- Tap event card to open event detail page
- Event detail page shows all available bets/markets for that event
- Social actions and repost button on each card

#### 2.2.9 Local Tab
**Goal**: Show bets near user's location

**Location Permission Handling**:

**If location allowed**:
- Show radius selector: 1, 5, 25, 100 miles
- Sort by distance then activity
- Display distance indicator on each card

**If location not allowed**:
- Show clear empty state:
  - Message: Enable location to see nearby bets
  - Buttons:
    - Enable Location
    - Enter City/Zip
- City/zip input uses geocoding to create center point

**Local Ranking Formula**:
```
LocalScore = TrendingScore + distance boost (closer ranks higher)
```

#### 2.2.10 Search Tab
**Goal**: Search bets and users

**Initial State (when tab opened)**:
- Auto-focus search bar
- Show search suggestions before typing:
  - Trending hashtags
  - Popular users
  - Recent searches

**Results Layout**:
- Two sub-tabs:
  - Bets
  - Users
  - (Optional: All)

**Bet Results Display**:
- Title + tags
- Creator info
- Status (live/upcoming/ended)
- AI verification badge (if applicable)
- Open button
- Social actions row and repost button

**User Results Display**:
- Avatar
- Username
- Broameter score
- Follow button
- Tap to open profile

**Search Features**:
- Fuzzy text matching
- Filters:
  - Bet type (Flash/Play)
  - Category
  - Time range (Today/This Week/This Month)
  - Stake range (optional)
  - AI verified only

#### 2.2.11 Feed Performance Requirements

**Loading States**:
- Each tab must have:
  - Skeleton loading UI
  - Pull-to-refresh
  - Empty state with call-to-action:
    - Live empty: No live events—check Sports/Events
    - Friends empty: Follow friends to see their bets
    - Local empty: Expand radius or enable location
    - Search empty: Try different keywords

**Caching + Performance**:
- Feed cache per tab ~60 seconds
- Don't refetch on every tab switch
- Infinite scroll pagination (cursor-based)
- Preserve scroll position when switching tabs

**Safety + Spam Control**:
- Live event suggestions don't auto-publish
- Publishing from suggestions requires:
  - User confirmation
  - Ability to edit title/rules
  - Clear display of resolution method

#### 2.2.12 Legacy Feed Features (Retained)
- Post interactions: like, comment, repost, share, follow
- Improved post fetcher with optimized pagination and caching

### 2.3 Bet Creation

#### 2.3.1 Create Bet Entry Screen
When user taps post button, show single create bet form (no Flash/Play selection buttons).

#### 2.3.2 Bet Setup Flow
Creation flow: Complete bet setup (including start/end time selection) → Bet type automatically determined based on duration

#### 2.3.3 Unified Bet Setup

**Purpose**: Single bet creation flow where bet type (Flash or Play) is automatically determined based on duration.

**Required Setup Fields**:
- **Start Time**:
  - Default: Now
  - User can select future start time
- **End Time** (required):
  - Must be later than start time
  - Minimum duration: 1 minute (optional)
  - Maximum duration: 30 days (optional)
- **Auto-calculated Bet Type Label**:
  - Display real-time updating label:
    - This will be a Flash bet (if duration < 60 minutes)
    - This will be a Play bet (if duration ≥ 60 minutes)
- Bet format selection:
  - Standard bet
- Bet title (short)
- Optional description
- **Tag Friends Button (optional)**:
  - Allow tagging friends in bet
  - Tagged users directly connected to bet
  - Enables bribery if users tagged
- Stake (BroBucks / cash if supported)
- Outcome method:
  - Vote only (default)
  - Evidence + vote
- Who can vote:
  - Participants only
  - Tagged friends
  - Clan (if supported)
- **AI Verification Toggle (optional)**:
  - Label: Use AI Verification
  - Help text: Link this bet to official stats for automatic resolution.
  - If not enabled, voting process proceeds as usual

**Bet Options**:
- Option A / Option B (required)
- Add more options (optional)

**Participants**:
- Friends (tag)
- Clan
- Public (if supported)

**Outcome Verification**:
- Vote
- Evidence
- AI / stats source (optional for large bets)

**Media Upload Restrictions**:
- Users cannot upload media or video during bet creation
- Media upload only allowed after bet creator clicks end bet

**Feed Appearance**:
- Bet type badge: ⚡ Flash (if duration < 1 hour) or ▶️ Play (if duration ≥ 1 hour)
- Countdown or end date display
- Instant vote button (Flash bets)
- Add evidence button (if enabled)
- YES / NO or who wins buttons
- Evidence status badge
- AI verification badge (green checkmark if verified)
- Option percentages (Play bets)
- Follow / favorite button
- Social actions row (bottom-left): Like, Comment, Send
- Repost button (top-right)

#### 2.3.4 AI Verification Setup (Optional)

**When AI Verification toggle is on:**

Show new section: Verification Setup

**Step A — Select Verification Type**

Creator selects one:
- Sports / Events
- Weather
- Other Stats (optional v1, can be hidden)

**Step B — Search for Exact Event/Stat Target**

Show search input with examples:
- Utah Jazz vs Lakers Feb 10
- Super Bowl 2026
- Snowbird snowfall 14 inches (24h)
- BYU vs Utah basketball

Important: Search doesn't immediately create bet. It creates verification link.

**Step C — AI Event Matching + Verification**

AI generates top matches (max 5)

Each match shows preview card creator can confirm:

**For sports/event matches, preview card must include:**
- Event name (teams)
- League (NBA/NFL/NHL/College/etc)
- Date + start time (local)
- Venue (if available)
- Source confidence (High/Medium/Low)
- Button: Select This Event

**For weather matches, preview card must include:**
- Location (Snowbird, UT)
- Metric (total snowfall)
- Time window (e.g., 24 hours ending 11:59 PM)
- Suggested source options
- Button: Select This Location/Stat

Creator must confirm match before verification continues.

**Step D — AI Finds Resolver Sources**

After creator selects correct match, AI returns resolver options.

Resolver options must display as list (select 1 primary + optional backup)

Each option includes:
- Source name (e.g., Snowbird Official Snow Report, NWS Observations, League Official Scoreboard)
- What it provides (final score / total snowfall / etc)
- Reliability rating (High/Medium/Low)
- Link (or internal storage reference)
- Data method: API or webpage

Creator selects resolver. Don't auto-select without showing.

**Example (Snowbird Snowfall)**

If user's bet is: Snowbird will get 14 inches of snow

Resolver options might include:
- Snowbird Official Snow Report page (primary)
- Nearby National Weather Service station observations (backup)
- Open-Meteo/forecast (not used for final totals unless explicitly defined)

Key rule: Forecasts are not resolution sources unless your bet is explicitly forecast snowfall. Resolution should use observations/official totals.

**Step E — Bet Builder Auto-fills Rules**

After resolver selected, system generates strict resolution rules block:

**Required fields stored on bet:**
- validationEnabled: true
- validationType: sports|weather|other
- eventId / locationId
- metric (e.g., final score winner, snowfall inches)
- threshold (if needed) (e.g., 14 inches, over/under value)
- timeWindow (weather needs this!)
- resolverPrimary
- resolverFallback (optional)
- resolutionMethod: auto|manualFallback

**What creator sees before publishing:**

Final confirmation screen:

✅ Event/Stat: Snowbird Snowfall (24h)
✅ Resolver: Snowbird Official Snow Report (primary), NWS (backup)
✅ Rules: Total snowfall measured in inches over selected 24h window…

Buttons: Confirm & Publish / Edit

**Safety / Quality Rules:**

Verification requires:
- Clear outcome (YES/NO or A/B)
- Close time before event starts (sports)
- Defined time window (weather)

Duplicate prevention:
- If verified bet with same event+metric+threshold already exists, warn creator

Rate limiting:
- Don't let one user spam verified bets (optional)

#### 2.3.5 Tagging Users in Bets
- Creator can tag friends in bet description or participant list
- Tag friends button connects users directly to bet
- Tagged users receive notification when bet created
- Tagged users can join bet or decline
- Tagging enables bribery feature

#### 2.3.6 Bribery System
- Creator can enable bribery (optional toggle), only when users tagged
- If no users tagged, bribery option unavailable
- Bribe amount + message
- Bribe rules:
  - If bribe outcome succeeds → bribe paid to bribed user
  - If bribe outcome fails → bribe refunded to briber
- Bribes treated as Broameter score lending:
  - Briber (lender): +1 when placing bribe
  - Bribed user (borrower): -1 when receiving bribe

#### 2.3.7 Punishment System (Optional)
- Creator can set optional punishment during bet creation
- Punishment fields:
  - Punishment text (punishment description)
  - Applies to: Winner / Loser / Both
  - Due time (completion deadline)
- Punishment lifecycle:
  1. Bet resolves → punishment fairness vote opens
  2. All participants vote: Fair / Unfair
  3. If passes → punishment becomes active
  4. Loser marks completed
  5. Completion vote opens
  6. All participants vote: Completed / Not Completed
  7. Completion result triggers Broameter changes + notifications
- Notifications sent to notification page:
  - Bet ended/resolved
  - Punishment vote start/end
  - Completion vote start/end
  - Did you complete punishment? check

### 2.4 Bet Participation
- Join bet by selecting option and staking BroBucks amount
- View participant list and totals per side
- Submit evidence (video/photo, optional metadata) - only available after bet creator ends bet
- Vote on outcome when bet ends
- Dispute resolution options with reason and evidence
- Like bet post (toggle on/off)
- Comment on bet post
- Repost bet (toggle on/off)
- Share bet (send to friends / DM / copy link)

### 2.5 Bet Lifecycle & Resolution
- Status flow: Draft → Live → Locked → ENDED_PENDING_VOTE → CLOSED_SUCCESS / CLOSED_FAILED_DISPUTE / CLOSED_FAILED_TIMEOUT
- Live: users can join
- Locked: joining closes at end time
- ENDED_PENDING_VOTE: voting window opens (1 hour)
- CLOSED_SUCCESS: consensus reached, payouts distributed
- CLOSED_FAILED_DISPUTE: disagreement among voters, refunds issued
- CLOSED_FAILED_TIMEOUT: vote timer expired with missing votes, refunds issued
- **Bet creator can end bet at any point before verification**
- **After bet creator clicks end bet or time expires:**
  - Bet enters ENDED_PENDING_VOTE status
  - All participants receive bet ended—vote required notification
  - 1-hour voting window starts
  - Bet creator can add media (video/photo)
  - All participants can add media as evidence
  - Participants must vote on outcome
- **Post-resolution media attachment:**
  - After bet reaches CLOSED_SUCCESS, CLOSED_FAILED_DISPUTE, or CLOSED_FAILED_TIMEOUT status
  - Bet creator can attach additional media within 3 days after resolution
  - Media attachment window: 72 hours after resolution timestamp
  - After 3 days, media attachment locks
- **AI verified bets auto-resolve (if AI verification enabled):**
  - For bets with validationEnabled: true
  - When event status becomes FINAL (sports) or resolution time reached (weather):
    - Pull official result from selected resolver (primary)
    - If primary fails, try backup resolver
    - If both fail, trigger community vote timer (1 hour)
    - Unanimous vote → payout
    - Split vote → refund + Broameter penalty
  - Auto-resolve bet based on trusted data source
  - No manual voting needed if auto-resolution succeeds
- **If AI verification not enabled:**
  - Standard voting process applies as usual

### 2.6 Verification System

#### 2.6.1 Voting Window
- Duration: 1 hour from moment bet enters ENDED_PENDING_VOTE
- Vote options:
  - Minimum: Option A wins / Option B wins
  - Optional: Tie/No Result (depends on bet type)

#### 2.6.2 Auto-close Conditions
Bet closes when either:
- All participants voted (V == N), or
- 1-hour timer ends

#### 2.6.3 Resolution Logic

**Case A — Consensus (Successful Bet)**

Conditions:
- V == N (everyone voted) and
- All votes match same outcome

Result:
- Bet status: CLOSED_SUCCESS
- Winners receive payout
- Losers lose stake

Broameter changes:
- All participants: +1
- Bet creator: +4 (one-time)
- Apply other score rise rules

**Case B — Disagreement (Failed Bet)**

Conditions:
- At least one vote differs from majority
- Example: 3 votes A, 1 vote B

Result:
- Bet status: CLOSED_FAILED_DISPUTE
- All money refunded to everyone

Broameter changes:
- All participants: −1
- Creator: additional −1 (total −2)
- Standout voter penalty (only when N ≥ 4):
  - Standout defined as: voters not in majority
  - Standout penalty: −3
  - Standout voter total: −1 (all) −3 (standout) = −4
  - Creator standout stacks: −1 (all) −1 (creator extra) −3 (standout) = −5

**Case C — Timer Ends with Missing Votes (Failed Bet)**

Conditions:
- 1 hour expires and not everyone voted (V < N)

Result:
- Bet status: CLOSED_FAILED_TIMEOUT
- All money refunded

Broameter changes:
- All participants: −1
- Late voters (didn't vote): additional −1 (total −2)
- Creator: additional −1 (total −2)

#### 2.6.4 Additional Verification Methods
- Evidence + AI: automatic checks on uploaded media
- Hybrid: voting then AI for close margins or disputes
- Anti-cheat measures: late vote penalties, creator early-end frequency tracking
- **AI verification auto-resolve (if enabled):**
  - For bets with validationEnabled: true
  - Auto-resolve using trusted data sources (sports APIs, weather APIs, official websites)
  - Fallback to community voting if auto-resolution fails

### 2.7 Wallet & Transactions
- BroBucks balance display
- Transaction history (deposits, withdrawals, stakes, payouts, refunds)
- Counter showing total money flow
- Transaction types tracked per bet
- Shop button to access exclusive deals

### 2.8 Shop (Exclusive Deals)
- Access via shop button in balance section
- Eligibility: members with good Broameter scores
- Deal categories:
  - Events
  - Sports events
  - Flights
  - Hotels
  - Airbnb
  - Other deals aligned with BetBro brand

### 2.9 Broameter & Scoring

#### 2.9.1 Score Range
- Trust score range: 0-1000

#### 2.9.2 Score Rise
- Bet successfully completed:
  - Each participant: +1
  - Bet publisher/creator: +4
- Lend money: +1
- Repay loan: +2
- Good rating: +1 to +2
- Complete punishment: +10 to +15

#### 2.9.3 Score Drop
- Bet failed (dispute or timeout):
  - All participants: −1
  - Creator: additional −1
- Vote late / didn't vote before timer: −1
- Bad rating: −1 to −2
- Punishment failed: −10 to −15
- Standout voter (only when N ≥ 4): additional penalty (−3)
- Allow someone to lend you money (borrower): −1
- Fail to repay loan: −5

#### 2.9.4 Additional Rules
- Daily gain cap to prevent score farming

#### 2.9.5 Centralized Scoring Function
Create single scoring service:
```
function applyBroameterDelta(
  userId: string,
  delta: number,
  reason: string,
  refType: \"BET\" | \"BRIBE\" | \"PUNISHMENT\" | \"RATING\" | \"LOAN\",
  refId: string
) {}
```

**When to call (events)**:
1. Bet resolves:
```
for (const u of bet.participants) applyBroameterDelta(u, +1, \"bet_completed\", \"BET\", bet.id);
applyBroameterDelta(bet.creatorId, +4, \"bet_creator_bonus\", \"BET\", bet.id);
```

2. Bet fails (refund):
```
for (const u of bet.participants) applyBroameterDelta(u, -1, \"bet_failed_refund\", \"BET\", bet.id);
```

3. Vote late:
```
applyBroameterDelta(userId, -1, \"late_vote\", \"BET\", bet.id);
```

4. Punishment completion confirmed:
```
applyBroameterDelta(loserId, +12, \"punishment_completed\", \"PUNISHMENT\", bet.id);
```

5. Punishment failed:
```
applyBroameterDelta(loserId, -12, \"punishment_failed\", \"PUNISHMENT\", bet.id);
```

6. Lending / repayment (if supported):
```
applyBroameterDelta(lenderId, +1, \"lent_money\", \"LOAN\", loanId);
applyBroameterDelta(borrowerId, -1, \"received_loan\", \"LOAN\", loanId);
applyBroameterDelta(borrowerId, +2, \"repaid_loan\", \"LOAN\", loanId);
```

### 2.10 Trophy & Ranking System

#### 2.10.1 Trophy Types

**🎢 Roller Trophies (Risk-Based)**
Earned from higher bet amounts:
- Any bet: +1 trophy
- $10: +3 trophies
- $25: +5 trophies
- $50: +8 trophies
- $100+: +12 trophies

**🧠 Sharp Trophies (Odds-Based)**
Earned from low-probability wins:
- 1% odds: +15 trophies
- 2% odds: +12 trophies
- 5% odds: +8 trophies
- 10% odds: +5 trophies
- 20% odds: +3 trophies
- 50%+ odds: +1 trophy

#### 2.10.2 Seasonal Ranking System
- Each season lasts 3 months
- Ranking determined by season trophies
- When new season starts:
  - User rank drops 2 tiers
  - Season trophy count resets to 0
  - Lifetime trophies remain visible on profile

#### 2.10.3 Ranking Tiers
- Bronze
- Silver
- Gold
- Platinum
- Diamond
- Wizard

Ranking depends only on current season trophies, not lifetime.

### 2.11 Achievements & Progress
- Trophy system (Roller and Sharp)
- Streak tracking
- League ranking (Bronze to Wizard)
- Clan membership & badges

### 2.12 Social Features
- Follow/unfollow users
- Direct messages
- Notifications (bet updates, vote reminders, payouts, disputes, bet ended alerts, AI-generated market alerts, punishment notifications)
- Clan chat
- **Like bet posts (toggle on/off)**
- **Comment on bet posts**
- **Repost bet posts (toggle on/off)**
- **Share bet posts (send to friends / DM / copy link)**

### 2.13 Profile (Instagram-Style)

#### 2.13.1 Profile Header
Top row displays:
- Left: circular profile picture
- Center: username (bold)
- Right:
  - Settings icon
  - Share icon

**Clan Tag Badge**:
- Position: near username in profile header row (same line)
- Display format: [CLANTAG] ClanName (small pill badge)
- Behavior: tap badge to open clan profile page
- Visibility:
  - If viewing someone else's profile: show their clan badge if they're in clan
  - If user not in clan:
    - Hide badge in public view
    - On your own profile, show subtle + Join Clan button (optional)
- Badge content:
  - Tag (2-6 characters, uppercase)
  - Optional small clan icon (simple, flat)

#### 2.13.2 Stats Row
Instagram-style stats display (tappable):
- Posts (bet count)
- Followers (count)
- Following (count)

#### 2.13.3 Bio Section
- Single-line bio text (max 120 characters)
- Clan name displayed below bio as tappable text
- Tap clan name to open clan detail screen

#### 2.13.4 Broameter Display
Horizontal progress bar:
- Label above bar: Broameter
- Numeric score displayed above bar or right-aligned
- Example format:
  ```
  Broameter
  ██████████████░░░░░░  770
  ```
- Smooth animated fill
- Color uses BetBro pink → green gradient
- Bar scales based on max season score

#### 2.13.5 Trophy Display

**New Layout: 2 Cards on Top, 3 Stats Below**

**Top Row (2 Trophy Cards)**

Place two equal cards side-by-side directly under Broameter bar:

**Left Card: 🎢 Roller Trophies (Risk-Based)**
- Title: Roller Trophies
- Big number: rollerTrophies
- Subtitle (small): Bigger bets = more trophies
- Icon: 🎢 (or trophy icon with risk badge)

**Right Card: 🧠 Sharp Trophies (Odds-Based)**
- Title: Sharp Trophies
- Big number: sharpTrophies
- Subtitle (small): Harder odds = more trophies
- Icon: 🧠 (or trophy + odds badge)

**Style Notes**:
- Same height, rounded corners, subtle border/glow (pink/green theme)
- Big number centered, title above it, subtitle below

**Trophy Rules Link**

Small text button under two cards:
- Label: How trophies work (or ⓘ Trophy Rules)
- Tapping opens sheet/modal showing both tables:

**Risk-Based (Money Bet)**
- Any bet: +1
- $10: +3
- $25: +5
- $50: +8
- $100+: +12

**Odds-Based (Difficulty)**
- 1%: +15
- 2%: +12
- 5%: +8
- 10%: +5
- 20%: +3
- 50%+: +1

**Bottom Row (3 Stats with Emblems)**

Under trophy row, add three stat chips/cards (same size) in row:

**Stat 1: ✅ Win/Loss Rate**
- Label: W/L Rate
- Value range: 1.0 → 0.0
- Display format: 0.72 (decimal) and/or 72%
- Icon: ✅ or 📈

**Stat 2: 💸 Total Moved**
- Label: Total Moved
- Value: totalMoneyMoved
- Helper text (small): Tracks total money moved through your account for transparency + credibility.
- Icon: 💸 or 🔁

**Stat 3: 🏅 Ranking**
- Label: Ranking
- Value: #rank (example: #128)
- Optional: show league label (Bronze/Silver/etc) as tiny badge
- Icon: 🏅 or 👑

**Summary of Exact Structure**
1. Broameter + score + bar
2. Row of 2: Roller Trophies | Sharp Trophies
3. Row of 3: W/L Rate | Total Moved | Ranking
   (+ optional How trophies work link that opens tables)

#### 2.13.6 Content Tabs (Instagram-Style)
Four icon tabs below trophy display:
- **🟦 Grid** (Posted): bet posts created by user
- **🔁 Reposts**: bets reposted by user
- **🏷 Tagged**: bets where user mentioned/tagged

#### 2.13.7 Bet Content Grid
- 3-column grid layout showing bet post thumbnails
- Each grid tile displays:
  - Bet photo/video thumbnail (or branded placeholder if none)
  - Small overlay icon if video
  - Small badge indicating bet type: ⚡ Flash or ▶️ Play
  - AI verification badge (green checkmark if verified)
- Smooth infinite scroll pagination
- Tap tile to open bet post detail screen

#### 2.13.8 Bet Post Detail Screen
Opens when user taps grid tile, displays:
- Top media (image/video)
- Bet title + description
- AI verification badge with tooltip (if verified)
- Participant list
- Stake amount (BroBucks / cash if supported)
- Status (open / ended / verified)
- Vote results + comments section
- **Bottom-left social actions row**:
  - ❤️ Like button (toggle on/off, shows like count)
  - 💬 Comment button (opens comment thread, shows comment count)
  - ✈️ Send button (opens share sheet)
- **Top-right action**:
  - 🔁 Repost button (toggle on/off)

#### 2.13.9 Tagged Bets
Tagged tab shows bets where user mentioned/tagged via:
- @username in bet description
- Participant list
- Media tag metadata

User can hide self from tagged display (optional)

#### 2.13.10 Reposts Tab
Reposts tab shows:
- All bets the user reposted
- Each item displays as standard bet card
- Tap to open full bet post detail screen
- Shows repost timestamp

#### 2.13.11 Followers / Following Pages
Tap follower or following count to open list view:
- Top search bar
- Each row displays:
  - Avatar
  - Username
  - Mutual friends indicator
  - Follow/unfollow button
- Optional suggestions section

#### 2.13.12 Friend Concept
- Following: user follows them
- Followers: they follow user
- Friends: mutual follow (optional badge)

#### 2.13.13 Privacy Controls
- Public/private profile toggle
- DM permission settings

#### 2.13.14 Layout Rules
- Remove large boxed stat cards
- Use clean rows and spacing like Instagram
- All content scrolls as one page
- Dark mode only
- Pink for active states
- White icons / text
- No clutter

### 2.14 Clan System

#### 2.14.1 Clan Overview
Clans are friend groups with:
- Clan tag displayed on profile
- Clan chat within Inbox → Clans
- Optional clan-only bet sharing + leaderboard

#### 2.14.2 Inbox: Clans Tab

**Inbox Tabs**:
- DMs
- Clans
- (Optional) Notifications (system updates, bet results)

**Inbox → Clans Tab States**:

**A) Not in Clan**
Show empty state card:
- Title: You're not in a clan yet
- Text: Join a clan to chat and share bets with your crew.
- Buttons:
  - Join Clan
  - Create Clan
- Also show:
  - Recommended clans list (optional)
  - Enter invite code (recommended)

**B) In Clan**
Show single clan thread card like chat list item:
- Clan name + tag
- Last message snippet
- Unread badge count
- Tap to open clan chat room
- Also includes small clan info button/icon to open clan page

#### 2.14.3 Clan Chat Room (Within Inbox)

**Essential Chat Features**:
- Real-time messaging (or fast refresh)
- Typing indicators (optional)
- Read receipts (optional, or just unread count)
- Media: allow sending bet reposts + images (optional v1)
- Pinned message support (optional but useful)

**Share Bet to Clan**:
- From any bet screen add share action: Share to Clan Chat
- It posts bet card preview in chat (title + thumbnail + open button)

#### 2.14.4 Clan Discovery + Joining

**Join Methods (all work together)**:
- Search by clan name or tag
- Recommendations (friends of friends / local / popular clans)
- Invite link/code (best for social apps)

**Clan Types**:
- Public: can join immediately
- Private: request to join or join via invite code

**Join Flow UI**:
- Search bar + filter chips:
  - Public / Private
  - Size: Small / Medium / Large (optional)
- Clan preview cards:
  - Name + tag
  - Member count
  - Short description
  - Join button
  - Privacy badge

**Request to Join Flow (Private)**:
- User taps request
- Clan admin gets request in Clan Settings → Requests
- Admin can approve / deny
- On approval, user gets notification

#### 2.14.5 Create Clan

**Fields**:
- Clan name (3-24 characters)
- Clan tag (2-6 characters, unique, uppercase)
- Description (max 240 characters)
- Privacy: Public / Private
- Clan profile photo upload (optional)
- Primary color picker (hex code)
- Secondary color picker (hex code)

**Creation Rules**:
- Creator becomes Admin (Founder)
- Auto-generated:
  - Clan invite code
  - Clan chat thread
- If user skips color selection, clan gets default colors

**Anti-spam**:
- Limit: 1 clan creation per user per X days (optional)
- Enforce tag uniqueness

**Validation**:
- Name: 3-24 characters
- Bio: max 240 characters
- Colors: must be valid hex codes

#### 2.14.6 Clan Profile Page (Hub)

Clan profile page includes:
- Clan profile photo
- Clan name + tag + member count
- Bio
- Applied color theme (primary/secondary)
- Role list (Admin + Counselors)
- Buttons:
  - Join / Leave
  - Manage Clan (visible only to Admin/Counselors)

**Tabs within Clan Page (recommended)**:
- Members
- Chat (shortcut)
- Clan Bets (optional now, powerful later)

#### 2.14.7 Clan Roles & Permissions

**Roles**:
- **Admin (Founder)**: person who created clan is default Admin
- **Admin (Transferred)**: later, Admin can transfer Admin to another member
- **Counselor(s)** (aka moderators): Admin can appoint multiple Counselors
- **Member**: regular member

**Permissions**:

**Admin can**:
- Edit clan customization (photo, colors, bio)
- Appoint/remove Counselors
- Transfer Admin role
- Kick members
- Approve/deny join requests (if private)
- Change clan settings (public/private etc)

**Counselors can**:
- Moderate content in clan space (delete clan posts/chat if your app supports)
- Warn/mute users in clan chat (optional)
- Suggest edits to clan bio/colors (optional), but Admin must approve unless you want Counselors to fully edit

**Regular Members can**:
- View clan page
- Post/chat (if allowed)
- Invite others (optional setting)

#### 2.14.8 Clan Settings (Including Leave Clan)

**Clan Settings Menu Items**:
- **Customization**: photo, primary color, secondary color, bio
- Privacy settings (public/private) (Admin)
- Invite settings:
  - View invite code
  - Regenerate invite code (Admin+)
- **Roles**:
  - View member list + roles
  - Appoint Counselor (Admin)
  - Remove Counselor (Admin)
  - Transfer Admin (Admin, with confirmation)
- **Members**:
  - Kick member (Admin/Counselors)
- Join requests (private clans) (Admin/Counselors)
- Chat moderation:
  - Mute users (Counselors+)
  - Report messages (everyone)
- Leave Clan (everyone)
- Delete Clan (Admin only, optional)

#### 2.14.9 Leave Clan Rules (Including Edge Cases)

**Standard Member Leaves**:
- Confirmation modal: Leave clan? You'll lose access to clan chat and clan-only content.
- On confirm:
  - user.clanId becomes null
  - Remove clan tag from profile
  - Remove clan chat thread from inbox
  - Show join/create empty state again

**Counselor Leaves**:
- Allow immediately (unless they're only Counselor and rules require one—optional)

**Admin Leaves (must handle)**:
- Admin can't leave unless:
  - Admin transfers to another member, or
  - They're last member → allow deleting clan (optional)
- If Admin tries to leave:
  - Show modal: Transfer Admin before leaving.
  - Button: Transfer Admin
- **Transfer Admin should require**:
  - Confirmation popup
  - Optional input clan name to confirm
- **If Admin leaves**:
  - If Counselors exist, oldest Counselor becomes Admin
  - Otherwise oldest member becomes Admin

#### 2.14.10 Clan Notifications

Add these system notifications:
- Your join request approved
- You were invited to clan
- You were kicked from clan
- New message in clan (optional push)
- You were appointed Counselor
- You were removed as Counselor
- You were transferred Admin

**Where they appear**:
- Push notifications + in-app notification tab (optional)

### 2.15 Clan Detail Screen
Opens when clan name tapped, displays:
- Clan profile photo
- Clan name, tag
- Applied color theme (primary/secondary)
- Description
- Member count + member list with roles:
  - Admin
  - Counselors
  - Members
- Clan stats:
  - Total bets
  - Win rate
  - Streaks
- Action buttons:
  - Join/Leave (if allowed)
  - Invite
  - View Chat
  - Manage Clan (Admin/Counselors only)
- Clan followers (if supported)

### 2.16 Notification System

#### 2.16.1 Bet Ended—Vote Required Notification

**Trigger when:**
- Bet moves to ENDED_PENDING_VOTE (creator ends it, or time expires)

**Who gets it:**
- All participants (including creator if they participated)

**Notification item displays:**
- Bet title / thumbnail
- Ended time
- Vote Now CTA
- Badge if not voted

**On tap:**
- Open vote screen for that bet
- If user already voted, show results + countdown

#### 2.16.2 Punishment Notifications
- Bet ended/resolved
- Punishment vote start/end
- Completion vote start/end
- Did you complete punishment? check

#### 2.16.3 Other Notifications
- Bet updates
- Vote reminders
- Payouts
- Disputes
- Social interactions (follow, comment, repost, like)
- AI-generated market alerts (for users following related topics/teams)
- Clan notifications (join request approved, invited to clan, kicked from clan, new message in clan, appointed Counselor, removed as Counselor, transferred Admin)
- **AI verification status updates:**
  - Verification success (green checkmark added)
  - Verification failed (yellow warning, fallback to manual voting)
  - Auto-resolution complete (bet auto-resolved)

### 2.17 AI-Driven Real-World Event Markets

#### 2.17.1 BetBro Account
- Official system account publishing AI-generated markets
- Special badge displayed on all published markets
- Markets appear in For You Page (FYP) and other relevant feed sections
- Users can follow BetBro account for market notifications

#### 2.17.2 Data Input Sources (Connectors)

**A) Sports Live Feeds (NBA/NHL/NFL/College/Esports)**

**Recommended Sports Data Providers:**
- **Sportradar**: provides schedules, real-time play-by-play, official stats for major leagues (NBA, NHL, NFL, College, Esports)
- **Stats Perform (Opta)**: real-time scores and deep stats via Opta feeds

**Builder note**: Don't scrape random websites. Use licensed sports data providers with proper caching to avoid rate limits.

**Data provided:**
- Schedules
- Real-time game status
- Play-by-play
- Scoreboard / team stats
- Injuries (if available)

**B) Weather Data**

**Recommended Weather Data Providers:**
- **National Weather Service API** (api.weather.gov): forecasts, alerts, observations for US locations
- **Open-Meteo**: global forecast API with worldwide coverage

**Data provided:**
- Forecasts
- Alerts
- Observations
- Temperature, precipitation, wind, etc.

**C) General Event Discovery Sources**
- News RSS feeds from trusted publishers
- Google Trends / trending topics feeds
- X/Reddit trending signals (optional)
- Calendar sources:
  - Earnings calendars
  - Economic calendars
  - Awards schedules
- Creator submission queue (users propose markets)

#### 2.17.3 Event Detection Pipeline

**Pipeline States:**
CANDIDATE → DRAFT → VALIDATED → AUTO-LIVE → CLOSED → RESOLVED / REFUNDED

**Step 1: Normalize Incoming Items**
For each incoming item (news/trend/calendar/live game/weather event):
- Extract: title, timestamp, source, entities (teams, players, companies, locations, weather metrics), category

**Step 2: Score Market Worthiness**
Calculate score (0-100) using:
- Popularity/velocity: trending speed
- Clarity: can be phrased as yes/no or multiple choice with clear outcome
- Resolvability: reliable public source exists for resolution
- Time frame: resolves within defined window
- Duplicate check: not already a market
- Risk filter: reject restricted topics (self-harm, minors, illegal activity, etc)
- Only items above threshold (e.g., 70) proceed

#### 2.17.4 Market Drafting (AI-Generated)

For each approved event candidate, LLM generates market draft object:

**Market Draft JSON Structure:**
- question (clear, specific, no slang)
- outcomes (YES/NO or max 2 options for v1)
- close_time (when market stops accepting entries)
- resolution_time (when it can be resolved)
- resolution_source (exact link/type: official scoreboard, company press release, government website, weather API)
- resolution_rules (bullet rules, edge cases)
- category (sports / weather / entertainment / tech / etc)
- tags (teams, players, topic keywords, location)
- confidence (LLM confidence 0-1)

**Draft Rules:**
- Always write objective criteria (e.g., if official scoreboard shows Team A won…)
- Must be machine-checkable or human-checkable
- No ambiguous markets (will things go well?)
- For v1: limit to max 2 outcomes

#### 2.17.5 Auto-Publish Rules (Anti-Spam)

**Max Auto-Bets Per Day:**
- Start small: 10-30 auto-bets per day
- Adjust based on user engagement and system capacity

**Only publish if:**
- Valid outcomes (max 2 for v1)
- Close time exists
- Resolution method exists
- Duplicate check passes
- Market worthiness score above threshold

**What it auto-publishes:**

**A) Live/Upcoming Games (Sports)**
- Winner (Team A vs Team B)
- Optional: player prop over/under (only if product cleanly supports it)

**B) Large Upcoming Games (Sports)**
- Includes Super Bowl, playoffs, rivalry games
- Engine publishes them immediately after game exists in schedule feed
- Bet auto-closes at kickoff/tipoff/puck drop time
- Auto-resolves from final official stats
- Valid because sports schedules known in advance

**C) Weather Events**
- Temperature forecasts (will temp exceed X degrees?)
- Precipitation forecasts (will it rain/snow tomorrow?)
- Severe weather alerts (will there be tornado warning?)

#### 2.17.6 Safety + Quality Gates

**Automated Checks:**
- Topic safety classifier (block disallowed categories)
- Duplicate market detector (semantic similarity)
- Ambiguity detector (flag unclear wording)
- Source verification (must have at least one trusted resolver)
- For sports: ensure market matches real scheduled game ID
- For weather: ensure location and time window valid

**Human-in-Loop (Recommended):**
- Review queue screen where moderators can:
  - Approve/edit/reject
  - Adjust close time
  - Confirm resolution source
- Only approved markets can publish

#### 2.17.7 Publishing + App Presentation

**Publish Action:**
- Store market in database with status:
  - DRAFT → REVIEW → LIVE → CLOSED → RESOLVED → PAID_OUT (or REFUNDED)
- Push notifications:
  - Followers of teams/topics
  - Users opted into live game alerts
  - Users in affected weather locations

**Feed Ranking Signals:**
- Personalization from user interests
- Trending velocity
- Recency
- Location relevance (weather/local events)

#### 2.17.8 Live Sports Engine (NBA/NHL/NFL/College/Esports)

**Game Watcher Service:**
- Poll or stream live game endpoints from sports data provider
- Maintain GameState:
  - Score, clock, period/quarter, possession (if available), key stats, live status

**Live Market Creation (Optional):**
Only generate safe, clear markets:
- Who will win? (moneyline style)
- Will total score exceed X? (only if product supports)
- Will Team A score next? (needs fast updates + strict lock windows)

**Live Lock Rules:**
Auto-close markets when:
- Game starts (or set lock window)
- Quarter/period ends
- Timeout threshold

**Resolution:**
- Auto-resolve using sports data provider's final official stats
- If source conflicts, hold for human review

#### 2.17.9 Weather Resolution Engine

**Weather Watcher Service:**
- Poll weather API endpoints (NWS or Open-Meteo)
- Maintain WeatherState:
  - Current conditions
  - Forecast data
  - Alert status

**Weather Market Creation:**
Generate markets based on:
- Temperature forecasts
- Precipitation forecasts
- Severe weather alerts

**Resolution:**
- Auto-resolve using weather API's official weather observations
- If data unavailable, hold for human review or refund

#### 2.17.10 Resolver Config System

**Create Resolver Config Table:**

**SPORTS_OFFICIAL_STATS Resolver:**
- source: sports data provider (Sportradar or Stats Perform)
- keys: league + gameId
- resolve condition: status=FINAL
- result mapping: winner / player stats / totals

**WEATHER_OFFICIAL Resolver:**
- source: NWS or Open-Meteo
- keys: lat/lng + timestamp + metric
- resolve condition: observation exists for time window
- result mapping: temp/rain/snow/etc

**If resolver fails (API down / missing):**
- Move bet to manual review or voting fallback (1-hour voting system)
- Notify moderators
- If can't resolve within 48 hours, refund all participants

#### 2.17.11 Resolution Type Config

For auto-bets, set resolutionType:
- **official_stats** (sports/weather preferred)
- **community_vote_fallback** (if official stats fail)

Payout logic stays same:
- Unanimous vote → normal payout winners/losers
- Split vote → refund + Broameter penalty

#### 2.17.12 Auto-Bet Dashboard (Debug Tool)

**Purpose:** Debug and monitor auto-bet generation pipeline

**Dashboard displays:**
- Each candidate event
- Generated draft JSON
- Rejection reasons:
  - Missing resolver
  - Duplicate
  - Invalid time
  - Low market worthiness score
  - Triggered safety filter
- Last resolver call status (200/timeout/error)
- Market lifecycle status (CANDIDATE → DRAFT → VALIDATED → AUTO-LIVE → CLOSED → RESOLVED)

**Access:**
- Admin/moderators only
- Optional: dev mode for testing

**Features:**
- Filter by status, category, date
- Search by event name, teams, location
- Manually retry failed resolvers
- View full market draft JSON
- Edit and republish rejected markets

#### 2.17.13 Architecture Components

**Pipeline Services:**
1. Ingestion service (news/trends/calendar/sports/weather)
2. Event scorer (market worthiness model)
3. Market draft generator (LLM)
4. Policy + QC service
5. Moderator dashboard
6. Publishing service
7. Live sports GameState service
8. Weather watcher service
9. Resolver config service
10. Auto-bet dashboard
11. Notification + feed ranker
12. **AI verification service**: handles user-created AI verified bets

**Key Implementation Notes:**
- Not one magic AI
- Pipeline: data sources → scoring → LLM drafting → safety/QC → publishing → resolution
- All AI-generated markets published by BetBro account
- Markets presented in FYP and relevant feed sections based on user interests
- Use licensed sports data providers (Sportradar or Stats Perform)
- Use official weather APIs (NWS or Open-Meteo)
- Don't scrape random websites
- Implement proper caching to avoid rate limits
- For any future category, need:
  - Scheduled event source (calendar/schedule)
  - Final result source (official website/API)
  - If either missing, don't auto-publish

### 2.18 AI Verification Badge System

#### 2.18.1 Badge States

**Green Checkmark (Verified)**
- When shown: validationEnabled: true and resolver successfully attached
- Tooltip text: AI Verified (can auto-resolve)
- Display locations: bet card, bet detail page, profile grid

**Gray Clock (Pending Verification)**
- When shown: creator started verification setup but didn't complete
- Tooltip text: Verification Pending
- Display locations: bet card, bet detail page

**Yellow Warning (Verification Failed)**
- When shown: resolver couldn't be accessed or auto-resolution failed
- Tooltip text: Verification Failed - Manual Voting Required
- Display locations: bet card, bet detail page
- Triggers fallback to community voting system

#### 2.18.2 Badge Display Rules

- Badge appears in top-right corner of bet card thumbnail
- Badge size: small, unobtrusive
- Badge tappable to show tooltip with explanation
- Badge persists throughout bet lifecycle
- Badge updates in real-time if verification status changes

### 2.19 AI Verification Resolver Registry

#### 2.19.1 Resolver Provider Types

**SportsResolverProvider**
- Handles: NBA, NFL, NHL, MLB, College, Soccer, UFC, Esports
- Data source: Sportradar or Stats Perform
- Resolution method: official scoreboard, final stats
- Confidence rating: High (major leagues), Medium (minor leagues)

**WeatherResolverProvider**
- Handles: temperature, precipitation, snowfall, severe weather
- Data sources:
  - Official resort/location reports (primary)
  - National Weather Service observations (backup)
  - Open-Meteo (backup)
- Resolution method: observed totals, official measurements
- Confidence rating: High (official sources), Medium (API sources)

**GenericResolverProvider (Future)**
- Handles: other stats sources (earnings, awards, etc)
- Data sources: TBD based on category
- Resolution method: official announcements, press releases
- Confidence rating: varies by source

#### 2.19.2 Resolver Config Storage

For each resolver, store:
- resolverType (sports_official_stats / weather_official / other)
- source (provider name)
- keys (league, gameId, lat, lng, timestamp, metric, etc)
- resolveCondition (status=FINAL, observation exists, etc)
- resultMapping (winner, player stats, temp, rain, etc)
- isActive (boolean)
- lastCallStatus (200/timeout/error)
- lastCallTimestamp

#### 2.19.3 Resolver Logging

For debugging and quality control, log:
- What AI matched (event/location)
- Confidence score (0-1)
- Resolver selected (primary/backup)
- Resolver fetch success/failure
- Resolution result
- Any errors or conflicts

### 2.20 Social Interactions

#### 2.20.1 Like System
- Users can like bet posts
- Like button toggles on/off
- Like count displayed near like icon
- Likes contribute to trending score

#### 2.20.2 Comment System
- Users can comment on bet posts
- Comment button opens comment thread (sheet/modal)
- Comment count displayed near comment icon
- Comments contribute to trending score
- Comment thread displays:
  - All comments in chronological order
  - User avatar + username
  - Comment text
  - Timestamp
  - Optional: reply functionality

#### 2.20.3 Repost System
- Users can repost bet posts
- Repost button on top-right of bet card
- Tap repost creates repost entry
- Tap again removes repost (unrepost)
- Repost count tracked
- Reposts contribute to trending score

**Repost Surfacing:**
1. **Profile Page**:
   - Add Reposts tab/section
   - Shows all bets user reposted
   - Grid/list format
   - Each item opens full bet post view

2. **Friends Tab Feed**:
   - If you follow someone and they repost a bet, that repost appears in Friends tab feed
   - Ranking priority: most recent reposts first
   - Feed item format:
     - Header: @friend reposted
     - Show bet post underneath as normal bet card

#### 2.20.4 Share System
- Users can share bet posts
- Send button opens share sheet
- Share options:
  - Send to friends (DM)
  - Copy link
  - Share to external apps (optional)
- Shares contribute to trending score

## 3. Data Models

### 3.1 User
- id, username, displayName, bio
- avatarUrl, bannerUrl
- broameterScore (0-1000)
- seasonTrophies
- lifetimeTrophies
- rollerTrophies
- sharpTrophies
- winLossRate (0.0-1.0)
- totalMoneyMoved
- rank (Bronze/Silver/Gold/Platinum/Diamond/Wizard)
- rankNumber (#128, etc)
- trophyTotal, streak, leagueRank
- isVerified
- privacy (public/private)
- clanId, clanTag
- interestTags[] (for AI market personalization)
- locationOptIn (boolean)
- lastKnownLocation (coarse coordinates)
- counts:
  - postedBets
  - repostedBets
  - taggedBets
  - followers
  - following

### 3.2 Clan
- id, name, tag, logoUrl, bannerUrl, colors, mascot
- description (max 240 characters)
- privacy (public/private)
- ownerId (deprecated, use role=admin in ClanMember)
- inviteCode (can rotate)
- createdAt
- createdByUserId
- isPrivate
- photoUrl (clan profile photo)
- primaryColor (hex code)
- secondaryColor (hex code)
- memberIds[] with roles (admin/counselor/member)
- trophyTotal
- stats:
  - totalBets
  - winRate
  - streaks
- followerCount (if supported)

### 3.3 ClanMember
- clanId
- userId
- role (admin/counselor/member)
- joinedAt

### 3.4 ClanJoinRequest
- id
- clanId
- userId
- status (pending/approved/rejected)
- createdAt

### 3.5 ClanMessage
- id
- clanId
- userId
- type (text/bet_share/image)
- content
- createdAt

### 3.6 ClanUnread
- userId
- clanId
- lastReadMessageId or lastReadAt

### 3.7 Bet
- id, creatorId
- **betStyle (FLASH/PLAY, auto-calculated based on duration)**
- **startAt (timestamp, default = now)**
- **endAt (timestamp, required)**
- **betDurationSeconds (endAt - startAt)**
- format (standard only)
- visibility (public/followers/private)
- status (draft/live/locked/ENDED_PENDING_VOTE/CLOSED_SUCCESS/CLOSED_FAILED_DISPUTE/CLOSED_FAILED_TIMEOUT)
- title, description
- options[]
- voteCloseTime (endAt + 1 hour)
- region, tags
- category (sports, weather, local, challenges, etc)
- evidenceRequired
- verificationMode (vote/ai/vote_then_ai)
- media (videoUrl, thumbnailUrl, photos[]) - added after bet creator ends bet
- participants[]
- taggedUsers[]
- createdAt
- results
- creatorEndedAt (timestamp when creator manually ended bet)
- mediaUploadEnabled (boolean, true after creator ends bet)
- votesByUser{userId: outcome}
- participantsCount (N)
- voteCount (V)
- resolutionTimestamp (timestamp when bet reached final state)
- postResolutionMediaWindowEnd (resolutionTimestamp + 72 hours)
- postResolutionMediaLocked (boolean, true after 3 days)
- isAIGenerated (boolean, true for BetBro account markets)
- sourceType (user_created / official_stats / community_vote / both)
- aiMarketMetadata (for AI-generated markets):
  - eventId
  - sourceCategory (sports/weather/news/trends/calendar)
  - resolutionSource
  - resolutionRules
  - confidence
  - gameId (sports)
  - weatherLocation (weather)
- location (coordinates for local bets)
- **validationEnabled (boolean, true if AI verification enabled)**
- **validationType (sports/weather/other)**
- **eventId / locationId**
- **metric (e.g., final score winner, snowfall inches)**
- **threshold (e.g., 14 inches, over/under value)**
- **timeWindow (for weather bets)**
- **resolverPrimary (resolver config reference)**
- **resolverFallback (optional resolver config reference)**
- **resolutionMethod (auto/manualFallback)**
- **validationStatus (verified/pending/failed)**
- **validationConfidence (0-1)**
- **resolverLogs[] (array of resolver call logs)**
- **bribeEnabled (boolean)**
- **bribes[] (array of bribe objects)**
- **punishmentEnabled (boolean)**
- **punishment (object with text, appliesTo, dueTime)**
- **punishmentStatus (pending_fairness_vote/active/completed/failed)**
- **likeCount (number)**
- **commentCount (number)**
- **repostCount (number)**

### 3.8 BetParticipation
- id, betId, userId
- sideChosen (optionId)
- amount (BroBucks)
- joinedAt
- hasVoted (boolean)
- votedAt (timestamp)

### 3.9 Wallet
- userId
- broBucksBalance
- cashBalance (future)

### 3.10 Transaction
- id, userId, betId
- type (deposit/withdrawal/stake/payout/refund/bribe/bribe_refund)
- amount, createdAt

### 3.11 Vote
- id, betId, userId
- voteOptionId, voteAt
- isLate
- isStandout (boolean, for N ≥ 4 participants)

### 3.12 Evidence
- id, betId, uploaderId
- mediaUrl(s)
- metadata (timestamp, location)
- aiResult (pass/fail + confidence)
- uploadedAfterCreatorEnd (boolean)
- uploadedPostResolution (boolean, true if uploaded during 3-day window)

### 3.13 Deal
- id, title, description
- category (events/sports_events/flights/hotels/airbnb/other)
- broameterRequirement
- dealUrl, imageUrl
- expiryDate

### 3.14 Follow
- id, followerId, followingId
- createdAt
- isMutual (computed)

### 3.15 TrophyEvent
- id, userId, betId
- type (risk/odds)
- trophiesEarned
- trophyType (roller/sharp)
- seasonId
- createdAt

### 3.16 Season
- id, startDate, endDate
- status (active/ended)

### 3.17 Notification
- id, userId, betId, clanId
- type (bet_ended_vote_required/vote_reminder/payout/dispute/social/ai_market_alert/clan_join_approved/clan_invited/clan_kicked/clan_new_message/clan_appointed_counselor/clan_removed_counselor/clan_transferred_admin/validation_success/validation_failed/auto_resolution_complete/punishment_fairness_vote/punishment_completion_vote/punishment_reminder/like/comment/repost)
- title, message
- actionButtons[]
- isRead
- createdAt
- hasVoted (boolean, for bet_ended_vote_required type)

### 3.18 AIMarketDraft
- id, eventId
- status (candidate/draft/validated/auto_live/closed/resolved/refunded)
- question, outcomes[]
- closeTime, resolutionTime
- resolutionSource, resolutionRules
- category, tags[]
- confidence
- sourceType (sports/weather/news/trends/calendar)
- gameId (sports)
- weatherLocation (weather)
- createdAt, reviewedAt, publishedAt
- reviewerId, reviewNotes
- rejectionReason (if rejected)
- marketWorthinessScore (0-100)

### 3.19 EventSource
- id, sourceType (rss/trends/sports/weather/calendar)
- sourceUrl, apiKey
- isActive
- lastFetchedAt
- config (JSON)

### 3.20 GameState (Live Sports)
- id, gameId
- sport (NBA/NHL/NFL/College/Esports)
- homeTeam, awayTeam
- score, clock, period
- status (scheduled/live/final)
- stats (JSON)
- lastUpdatedAt

### 3.21 WeatherState (Weather Events)
- id, location (lat/lng)
- timestamp
- currentConditions (JSON)
- forecast (JSON)
- alerts (JSON)
- lastUpdatedAt

### 3.22 Event (Sports/Events)
- eventId
- league (NBA/NFL/NHL/MLB/College/Soccer/UFC/Esports/Other)
- startTime
- teams (homeTeam, awayTeam)
- liveState (scheduled/live/ended)
- status
- location (for local events)

### 3.23 Repost
- id
- userId
- betId
- timestamp

### 3.24 SearchHistory
- id
- userId
- query
- timestamp

### 3.25 ResolverConfig
- id
- resolverType (sports_official_stats/weather_official/other)
- source (provider name)
- keys (JSON: league, gameId, lat, lng, timestamp, metric, etc)
- resolveCondition (status=FINAL, observation exists, etc)
- resultMapping (JSON: winner, player stats, temp, rain, etc)
- isActive
- lastCallStatus (200/timeout/error)
- lastCallTimestamp

### 3.26 ValidationMatch
- id
- betId
- matchType (sports/weather/other)
- eventName (sports: team names)
- league (sports)
- dateTime (sports: start time)
- venue (sports)
- location (weather: lat/lng + location name)
- metric (weather: snowfall inches, temp, etc)
- timeWindow (weather: 24 hours ending at...)
- confidence (high/medium/low)
- sourceOptions[] (array of resolver options)
- selectedResolver (selected resolver config)
- createdAt

### 3.27 ResolverOption
- id
- validationMatchId
- sourceName (e.g., Snowbird Official Snow Report)
- sourceType (API/webpage)
- provides (final score / total snowfall / etc)
- reliabilityRating (high/medium/low)
- link (or internal storage reference)
- dataMethod (API/webpage)

### 3.28 ValidationLog
- id
- betId
- timestamp
- action (match_search/resolver_selected/validation_success/validation_failed/auto_resolution_attempt/auto_resolution_success/auto_resolution_failed)
- details (JSON)
- confidence (0-1)
- resolverUsed (primary/backup)
- result (success/failure)
- errorMessage (if failed)

### 3.29 Bribe
- id
- betId
- briberId (user placing bribe)
- targetUserId (tagged user receiving bribe)
- amount (BroBucks)
- message
- status (pending/paid/refunded)
- createdAt

### 3.30 Punishment
- id
- betId
- text (punishment description)
- appliesTo (winner/loser/both)
- dueTime (completion deadline)
- status (pending_fairness_vote/active/completed/failed)
- fairnessVoteResult (fair/unfair)
- completionVoteResult (completed/not_completed)
- createdAt

### 3.31 PunishmentVote
- id
- punishmentId
- userId
- voteType (fairness/completion)
- vote (fair/unfair or completed/not_completed)
- votedAt

### 3.32 BroameterLog
- id
- userId
- delta (score change)
- reason (bet_completed/bet_failed_refund/late_vote/punishment_completed/punishment_failed/lent_money/received_loan/repaid_loan/etc)
- refType (BET/BRIBE/PUNISHMENT/RATING/LOAN)
- refId (reference to bet/bribe/punishment/etc)
- createdAt

### 3.33 BetLike
- id
- userId
- betId
- createdAt

### 3.34 BetComment
- id
- betId
- userId
- text
- createdAt
- parentCommentId (optional, for replies)

### 3.35 BetRepost
- id
- userId
- betId
- createdAt

## 4. API Endpoints

### 4.1 Profile Endpoints
- GET /user/:id/profile - Get user profile with counts
- GET /user/:id/posts?tab=posted|reposted|tagged&cursor=... - Get bet posts by tab with pagination (improved fetcher)
- GET /user/:id/followers - Get followers list
- GET /user/:id/following - Get following list
- POST /user/:id/follow - Follow user
- DELETE /user/:id/follow - Unfollow user
- PATCH /user/:id/profile - Update profile (bio, avatar, banner, privacy)
- POST /user/:id/tagged/hide/:betId - Hide bet from tagged display
- PATCH /user/:id/interests - Update interest tags for AI market personalization

### 4.2 Clan Endpoints
- POST /clans - Create clan
- GET /clans/search?q= - Search clans
- GET /clans/:clanId - Get clan details
- PATCH /clans/:clanId - Update clan (Admin/Counselors)
- PATCH /clans/:clanId/customization - Update clan customization (photo, colors, bio) (Admin/Counselors)
- POST /clans/:clanId/join - Join clan (public)
- POST /clans/:clanId/request-join - Request to join clan (private)
- POST /clans/:clanId/leave - Leave clan
- POST /clans/:clanId/invite/regenerate - Regenerate invite code (Admin+)
- POST /clans/:clanId/transfer-ownership - Transfer Admin (Admin)
- POST /clans/:clanId/appoint-counselor - Appoint Counselor (Admin)
- POST /clans/:clanId/remove-counselor - Remove Counselor (Admin)
- POST /clans/:clanId/kick - Kick member (Admin/Counselors)
- GET /clans/:clanId/requests - Get join requests
- POST /clans/:clanId/requests/:requestId/approve - Approve join request
- POST /clans/:clanId/requests/:requestId/deny - Deny join request
- GET /clans/:clanId/messages?cursor= - Get clan messages
- POST /clans/:clanId/messages - Send clan message
- POST /clans/:clanId/messages/:messageId/delete - Delete clan message (Admin/Counselors)
- GET /inbox/clan-thread - Get clan thread preview + unread
- POST /inbox/clan-thread/read - Mark clan thread as read
- GET /clan/:tag - Get clan details with members and stats
- POST /clan/:id/invite - Invite user to clan
- GET /clan/:id/chat - Access clan chat

### 4.3 Bet Endpoints
- GET /bet/:id/detail - Get bet post detail
- POST /bet/:id/like - Like bet post (toggle on/off)
- DELETE /bet/:id/like - Unlike bet post
- GET /bet/:id/likes - Get users who liked bet
- POST /bet/:id/comment - Add comment to bet
- GET /bet/:id/comments?cursor=... - Get bet comments with pagination
- DELETE /bet/:id/comment/:commentId - Delete comment
- POST /bet/:id/repost - Repost bet (toggle on/off)
- DELETE /bet/:id/repost - Remove repost
- GET /bet/:id/reposts - Get users who reposted bet
- POST /bet/:id/share - Share bet
- POST /bet/:id/share-to-clan - Share bet to clan chat
- POST /bet/:id/end - End bet (creator only, enables media upload and sends notifications)
- POST /bet/:id/media - Upload media after bet ended (creator and participants)
- POST /bet/:id/post-resolution-media - Upload media during 3-day post-resolution window (creator only)
- GET /bet/:id/post-resolution-status - Check if post-resolution media upload still available
- POST /bet/:id/vote - Submit vote on outcome
- GET /bet/:id/vote-status - Get voting progress (V/N, time remaining)
- **POST /bet/create - Create new bet (includes start/end time, auto-calculates betStyle, AI verification setup, tagging, bribery, punishment)**
- **POST /bet/:id/validation/search - Search for validation matches**
- **POST /bet/:id/validation/select-match - Select validation match**
- **POST /bet/:id/validation/select-resolver - Select resolver**
- **GET /bet/:id/validation/status - Get validation status**
- **POST /bet/:id/validation/confirm - Confirm validation setup and publish bet**

### 4.4 Trophy Endpoints
- GET /user/:id/trophies - Get user trophy history
- GET /season/current - Get current season info
- GET /leaderboard?seasonId=... - Get trophy leaderboard

### 4.5 Notification Endpoints
- GET /notifications - Get user notifications
- POST /notifications/:id/read - Mark notification as read
- POST /notifications/read-all - Mark all notifications as read

### 4.6 AI Market Endpoints
- GET /ai-markets/feed - Get AI-generated markets for user feed
- GET /ai-markets/:id - Get AI market details
- POST /ai-markets/propose - User proposes market idea (creator submission)
- GET /admin/ai-markets/review-queue - Get markets pending review (moderators only)
- POST /admin/ai-markets/:id/approve - Approve market draft (moderators only)
- POST /admin/ai-markets/:id/reject - Reject market draft (moderators only)
- PATCH /admin/ai-markets/:id - Edit market draft (moderators only)

### 4.7 Data Source Endpoints (Admin)
- GET /admin/sources - Get all event sources
- POST /admin/sources - Add new event source
- PATCH /admin/sources/:id - Update source config
- DELETE /admin/sources/:id - Remove source
- POST /admin/sources/:id/fetch - Manually trigger fetch

### 4.8 Live Sports Endpoints
- GET /sports/games/live - Get live games
- GET /sports/games/:gameId - Get game state
- GET /sports/games/:gameId/markets - Get markets for specific game

### 4.9 Weather Endpoints
- GET /weather/current?lat=...&lng=... - Get current weather conditions
- GET /weather/forecast?lat=...&lng=... - Get weather forecast
- GET /weather/alerts?lat=...&lng=... - Get weather alerts
- GET /weather/markets - Get weather-based markets

### 4.10 Feed Endpoints (Enhanced)
- **GET /feed?type=live|friends|trending|sports|local&cursor=...&filters=...&view=present|past - Unified home feed endpoint with view parameter**
- GET /feed/live - Get live events feed
- GET /feed/friends?filter=all|posted|reposts|clan&sort=recent|active - Get friends feed with filters
- GET /feed/trending?window=today|week|month&betType=flash|play&category=... - Get trending feed with filters
- GET /feed/local?lat=...&lng=...&radius=... - Get location-based local feed

### 4.11 Event Endpoints
- GET /events/live - Get live events
- GET /events/upcoming?range=today|week - Get upcoming events
- GET /events/:eventId - Get event details with associated markets/bets

### 4.12 Sports Browse Endpoints
- GET /sports?league=NBA|NFL|NHL|...&status=live|upcoming|finished - Browse sports events
- GET /sports/teams/favorites - Get user's favorite teams
- POST /sports/teams/favorites - Add favorite team
- DELETE /sports/teams/favorites/:teamId - Remove favorite team

### 4.13 Search Endpoints
- GET /search?q=...&type=bets|users|all&filters=... - Search bets and users
- GET /search/suggestions - Get search suggestions (trending hashtags, popular users)
- GET /search/history - Get user's recent searches
- DELETE /search/history/:id - Delete search history item

### 4.14 Location Endpoints
- POST /user/location - Update user location
- POST /user/location/geocode - Geocode city/zip to coordinates

### 4.15 Resolver Endpoints (Admin)
- GET /admin/resolvers - Get all resolver configs
- POST /admin/resolvers - Add new resolver config
- PATCH /admin/resolvers/:id - Update resolver config
- DELETE /admin/resolvers/:id - Remove resolver config
- POST /admin/resolvers/:id/test - Test resolver with sample data
- GET /admin/resolvers/:id/status - Get resolver call status and history

### 4.16 Auto-Bet Dashboard Endpoints (Admin)
- GET /admin/auto-bets/dashboard - Get auto-bet dashboard overview
- GET /admin/auto-bets/candidates - Get all candidate events
- GET /admin/auto-bets/drafts - Get all market drafts
- GET /admin/auto-bets/:id - Get detailed market draft with rejection reasons
- POST /admin/auto-bets/:id/retry - Manually retry failed resolver
- PATCH /admin/auto-bets/:id/edit - Edit and republish rejected market
- GET /admin/auto-bets/stats - Get pipeline stats (success rate, rejection reasons, etc)

### 4.17 AI Verification Endpoints
- POST /validation/search - Search for event/stat matches (sports/weather/other)
- GET /validation/matches/:searchId - Get top matches for search query
- POST /validation/match/:matchId/select - Select match and get resolver options
- GET /validation/resolvers/:matchId - Get resolver options for selected match
- POST /validation/resolver/:resolverId/select - Select resolver (primary + optional backup)
- GET /validation/preview/:betId - Get validation preview before publishing
- POST /validation/confirm/:betId - Confirm validation setup and finalize bet
- GET /validation/status/:betId - Get current validation status
- GET /validation/logs/:betId - Get validation logs for debugging

### 4.18 Bribe Endpoints
- POST /bet/:betId/bribe - Place bribe on tagged user
- GET /bet/:betId/bribes - Get all bribes for bet
- POST /bribe/:brideId/accept - Accept bribe (tagged user)
- POST /bribe/:brideId/decline - Decline bribe (tagged user)

### 4.19 Punishment Endpoints
- POST /bet/:betId/punishment/fairness-vote - Vote on punishment fairness
- GET /bet/:betId/punishment/fairness-results - Get fairness vote results
- POST /bet/:betId/punishment/mark-completed - Mark punishment as completed (loser)
- POST /bet/:betId/punishment/completion-vote - Vote on punishment completion
- GET /bet/:betId/punishment/completion-results - Get completion vote results

### 4.20 Broameter Endpoints
- GET /user/:id/broameter-history - Get user Broameter score history
- GET /user/:id/broameter-logs - Get detailed Broameter change logs

## 5. UI Components

### 5.1 Profile Components
- ProfileHeader (Instagram-style with settings and share icons, includes clan tag badge)
- ClanTagBadge (small pill badge with clan tag and name, tappable to open clan profile page)
- JoinClanButton (subtle button shown on own profile when not in clan)
- StatsRow (tappable posts/followers/following)
- BioSection (with tappable clan name)
- BroameterBar (horizontal progress bar with gradient)
- TrophyDisplay (2 cards on top: Roller Trophies | Sharp Trophies)
- TrophyRulesModal (shows risk-based and odds-based trophy tables)
- StatsRow3 (3 stats below trophies: W/L Rate | Total Moved | Ranking)
- BetGrid (3-column with improved fetcher, includes AI verification badge)
- BetPostDetail (includes AI verification badge with tooltip, social actions row, repost button)
- FollowersList
- FollowingList

### 5.2 Clan Components
- ClanDetailScreen
- ClanProfilePage (hub with profile photo, name, tag, member count, description, applied color theme, role list, join/leave, manage clan buttons)
- ClanMemberList
- ClanStatsDisplay
- ClanSettingsScreen (customization, privacy, invite settings, roles, members, join requests, chat moderation, leave clan, delete clan)
- ClanCustomizationForm (photo upload, primary color picker, secondary color picker, bio)
- ClanRolesManager (view member list + roles, appoint Counselor, remove Counselor, transfer Admin)
- LeaveClanModal (confirmation modal with warning message)
- TransferAdminModal (shown when Admin tries to leave, with confirmation popup and optional input clan name to confirm)

### 5.3 Inbox Clan Components
- InboxClansTab (shows clan thread or empty state)
- ClanEmptyState (shown when not in clan, with join clan and create clan buttons, recommended clans list, enter invite code)
- ClanThreadCard (shows clan name, tag, last message snippet, unread badge count)
- ClanChatRoom (real-time messaging, typing indicators, read receipts, media support, pinned messages, share bet to clan)
- ShareToClanButton (share action on bet screen)
- BetCardPreview (bet card preview in clan chat with title, thumbnail, open button)

### 5.4 Clan Discovery Components
- ClanSearchBar (search by clan name or tag)
- ClanFilterChips (public/private, size filters)
- ClanPreviewCard (name, tag, member count, description, join button, privacy badge)
- RecommendedClansList (friends of friends, local, popular clans)
- InviteCodeInput (enter invite code to join)
- RequestToJoinFlow (request button, admin approval, approval notification)

### 5.5 Create Clan Components
- CreateClanForm (clan name, tag, description, privacy, profile photo upload, primary color picker, secondary color picker fields)
- ClanCreationRules (shows creation limits and tag uniqueness enforcement)
- ColorPicker (hex code input for primary and secondary colors)

### 5.6 Bet Creation Components
- **UnifiedBetSetupScreen (single form, no Flash/Play selection buttons)**
- **StartTimeSelector (default = now, can select future start time)**
- **EndTimeSelector (required, must be later than start time)**
- **BetTypeLiveLabel (shows This will be a Flash bet or This will be a Play bet based on duration)**
- EndBetButton (creator manually ends bet)
- MediaUploadSection (appears after bet ended)
- PostResolutionMediaUploadSection (appears for creator within 3 days after resolution)
- **AIValidationToggle (optional)**: toggle switch with label Use AI Verification and help text Link this bet to official stats for automatic resolution.
- **ValidationSetupSection (appears when AI verification toggle on)**
- **TagFriendsButton (optional, allows tagging friends in bet, connects users directly to bet)**
- **BribeToggle (optional, only enabled when users tagged)**
- **BribeSetupSection (appears when bribe toggle on and users tagged)**
- **PunishmentToggle (optional, enables punishment)**
- **PunishmentSetupSection (appears when punishment toggle on)**

### 5.7 AI Verification Components
- **ValidationTypeSelector**: select sports/events, weather, or other stats
- **ValidationSearchInput**: search bar with examples (Utah Jazz vs Lakers Feb 10, Snowbird snowfall 14 inches (24h), etc)
- **ValidationMatchCard**: preview card showing event/location details
  - For sports: event name, league, date/time, venue, confidence, select this event button
  - For weather: location, metric, time window, suggested sources, select this location/stat button
- **ResolverOptionsList**: list of resolver options with source name, provides, reliability rating, link, data method
- **ResolverSelectionCard**: card for selecting primary resolver + optional backup
- **ValidationConfirmationScreen**: final confirmation before publishing
  - Shows: event/stat, resolver (primary + backup), resolution rules
  - Buttons: Confirm & Publish, Edit
- **DuplicateWarningModal**: warning when verified bet with same event+metric+threshold already exists

### 5.8 Voting Components
- VoteScreen
  - Bet info + evidence display
  - Two big buttons for outcomes (Option A wins / Option B wins)
  - Optional tie/no result button
  - Countdown (1 hour)
  - Progress indicator (3/5 voted)
  - After voting: waiting for others message + progress
- VoteResultsScreen
  - Result type display:
    - Consensus—payout complete
    - Dispute—money refunded
    - Timeout—money refunded
  - Broameter changes per user (optional)

### 5.9 Notification Components
- NotificationList
- BetEndedVoteRequiredNotification
  - Bet title / thumbnail
  - Ended time
  - Vote Now CTA
  - Badge if not voted
- AIMarketAlertNotification
  - Market question
  - Category/tags
  - Join Market CTA
- ClanNotifications
  - ClanJoinApprovedNotification
  - ClanInvitedNotification
  - ClanKickedNotification
  - ClanNewMessageNotification
  - ClanAppointedCounselorNotification
  - ClanRemovedCounselorNotification
  - ClanTransferredAdminNotification
- **ValidationStatusNotification**
  - ValidationSuccessNotification: green checkmark added
  - ValidationFailedNotification: yellow warning, fallback to manual voting
  - AutoResolutionCompleteNotification: bet auto-resolved
- **PunishmentNotifications**
  - PunishmentFairnessVoteNotification
  - PunishmentCompletionVoteNotification
  - PunishmentReminderNotification
- **SocialNotifications**
  - LikeNotification: someone liked your bet
  - CommentNotification: someone commented on your bet
  - RepostNotification: someone reposted your bet
- NotificationBadge

### 5.10 AI Market Components
- BetBroAccountBadge (special badge for AI-generated markets)
- AIMarketCard (displays AI-generated markets in feed)
- MarketProposalForm (for user submissions)
- ReviewQueueScreen (moderator dashboard)
- MarketDraftEditor (moderator editing interface)

### 5.11 Feed Components (Enhanced)
- TabRow (fixed at top, horizontal scroll on small screens)
  - LiveTab (broadcast/lightning icon)
  - FriendsTab (user icon)
  - TrendingTab (flame/trending-up icon)
  - SportsEventsTab (trophy/stadium icon)
  - LocalTab (map-pin icon)
  - SearchTab (search icon)
- **PresentPastToggleButton (floating button in bottom-left corner)**
  - **Present mode (default): Label Present, Icon 🟢, Visual brighter/glow**
  - **Past mode: Label Past, Icon 🕒, Visual darker/muted**
  - **Tap to toggle between Present and Past**
  - **Always visible on Home, stays fixed while scrolling**
- **ViewingPastLabel (small label at top of feed when in Past mode): Viewing: Past Bets**
- StandardFeedCard (used across all tabs)
  - Video thumbnail or live badge
  - Bet title
  - Creator username + avatar
  - **Bet type badge (⚡ Flash if duration < 1 hour, ▶️ Play if duration ≥ 1 hour)**
  - **AI verification badge (green checkmark if verified)**
  - Stake amount + participant count
  - Time indicator (live/starts in/ended)
  - Primary action button (open/join/vote)
  - **Bottom-left social actions row (always visible)**:
    - ❤️ Like (toggle on/off, shows like count)
    - 💬 Comment (opens comment thread, shows comment count)
    - ✈️ Send (opens share sheet)
  - **Top-right action**:
    - 🔁 Repost button (toggle on/off)
  - **Result banner (for Past mode): Won / Lost / Refunded / Disputed**
  - **Optional payout summary and vote outcome (for Past mode)**
- LiveFeedSection
  - Live Now section
  - Starting Soon section
  - Today section
  - This Week section (optional)
- LiveEventCard
  - Live badge with score/time
  - Join bet button
  - View markets button
  - Market rules display
  - Social actions row and repost button
- FriendsFeedFilters
  - Filter chips: All, Posted, Reposts, My Clan
  - Sort toggle: Recent / Most Active
- RepostBanner (reposted by @friend)
- TrendingFeedFilters
  - Time window: Today / This Week / This Month
  - Bet type: Flash / Play
  - Category tags
- SportsEventsList
  - League/sport selector tabs
  - Status filter: Live / Upcoming / Ended
  - Team filter: Favorite teams prioritized
- EventDetailPage
  - Event info
  - All available bets/markets for event
- LocalFeedControls
  - Radius selector: 1, 5, 25, 100 miles
  - Distance indicator on cards
- LocalEmptyState
  - Enable location message
  - Enable Location button
  - Enter City/Zip button
- SearchBar (auto-focus when tab opened)
- SearchSuggestions
  - Trending hashtags
  - Popular users
  - Recent searches
- SearchResultsTabs (Bets / Users / All)
- BetSearchResult
  - Title + tags
  - Creator info
  - Status
  - **AI verification badge (if applicable)**
  - Open button
  - Social actions row and repost button
- UserSearchResult
  - Avatar
  - Username
  - Broameter score
  - Follow button
- LoadingStates
  - Skeleton loading UI
  - Pull-to-refresh
- EmptyStates
  - Live empty: No live events—check Sports/Events
  - Friends empty: Follow friends to see their bets
  - Local empty: Expand radius or enable location
  - Search empty: Try different keywords

### 5.12 AI Verification Badge Components
- **GreenCheckmarkBadge**: shown when validationEnabled: true and resolver successfully attached
  - Tooltip: AI Verified (can auto-resolve)
  - Position: top-right corner of bet card thumbnail
  - Size: small, unobtrusive
  - Tappable to show tooltip
- **GrayClockBadge**: shown when creator started verification setup but didn't complete
  - Tooltip: Verification Pending
  - Position: top-right corner of bet card thumbnail
- **YellowWarningBadge**: shown when resolver couldn't be accessed or auto-resolution failed
  - Tooltip: Verification Failed - Manual Voting Required
  - Position: top-right corner of bet card thumbnail
  - Triggers fallback to community voting system

### 5.13 Admin Components
- AutoBetsDashboard
  - Pipeline overview
  - Candidate events list
  - Market drafts list
  - Rejection reasons breakdown
  - Resolver status indicators
- MarketDraftDetailView
  - Full draft JSON
  - Rejection reason display
  - Edit and republish controls
  - Manual retry button
- ResolverConfigManager
  - Resolver list
  - Add/edit/delete resolvers
  - Test resolver with sample data
  - View resolver call history
- PipelineStatsView
  - Success rate charts
  - Rejection reasons pie chart
  - Resolver performance metrics
  - Auto-publish rate over time
- **ValidationLogsViewer**: debug tool for viewing validation logs
  - Filter by bet, timestamp, action type
  - View resolver call details
  - View confidence scores
  - View error messages

### 5.14 Bribe Components
- **BribeSetupForm**: form for setting up bribe (only available when users tagged)
  - Target user selector (only tagged users)
  - Bribe amount input
  - Bribe message input
- **BribeCard**: displays bribe on bet detail page
  - Briber info
  - Target user info
  - Bribe amount
  - Bribe message
  - Status (pending/paid/refunded)
- **BribeNotification**: notifications for bribe events
  - You received a bribe
  - Bribe paid
  - Bribe refunded

### 5.15 Punishment Components
- **PunishmentSetupForm**: form for setting up punishment
  - Punishment text input
  - Applies to selector (winner/loser/both)
  - Due time selector
- **PunishmentCard**: displays punishment on bet detail page
  - Punishment text
  - Applies to
  - Due time
  - Status (pending_fairness_vote/active/completed/failed)
- **PunishmentFairnessVoteScreen**: vote on punishment fairness
  - Punishment details
  - Fair / Unfair buttons
  - Vote progress indicator
- **PunishmentCompletionVoteScreen**: vote on punishment completion
  - Punishment details
  - Evidence (if provided)
  - Completed / Not Completed buttons
  - Vote progress indicator
- **PunishmentNotification**: notifications for punishment events
  - Punishment fairness vote started
  - Punishment fairness vote ended
  - Punishment completion vote started
  - Punishment completion vote ended
  - Did you complete punishment? reminder

### 5.16 Social Interaction Components
- **LikeButton**: heart icon button, toggles on/off
  - Shows like count
  - Animates on tap
  - Updates count in real-time
- **CommentButton**: comment icon button
  - Shows comment count
  - Opens comment thread (sheet/modal)
- **CommentThread**: modal/sheet displaying comments
  - All comments in chronological order
  - User avatar + username
  - Comment text
  - Timestamp
  - Optional: reply functionality
  - Add comment input at bottom
- **SendButton**: send/share icon button
  - Opens share sheet
  - Share options: send to friends (DM), copy link, share to external apps
- **RepostButton**: repost icon button on top-right
  - Toggles on/off
  - Shows repost status (reposted/not reposted)
  - Updates repost count
- **SocialActionsRow**: container for like, comment, send buttons
  - Position: bottom-left of bet card
  - Always visible
  - Clean layout with consistent spacing

### 5.17 Design Requirements
- Clean layout matching Instagram feel
- Smooth infinite scroll pagination in grid
- Tap grid item to open post detail
- Followers/following lists with search + follow buttons
- Clan name opens clan page with members + info
- Smooth animations for tab switching
- Consistent icon style throughout (Lucide, SF Symbols, or Material)
- More whitespace, fewer boxed cards
- Keep default dark mode
- Pink for active states
- White icons and text
- No clutter
- Special visual treatment for BetBro account markets (badge, subtle highlight)
- Tab row fixed at top, horizontal scroll on small screens
- Double-tap active tab scrolls to top
- Preserve scroll position when switching tabs
- Feed cache ~60 seconds
- Cursor-based pagination for infinite scroll
- Clan tag badge displayed near username in profile header row
- Clan chat within Inbox → Clans tab
- Clear empty state for users not in clan
- Real-time clan chat with typing indicators and read receipts
- Share bet to clan chat feature
- **AI verification badges (green checkmark, gray clock, yellow warning) consistently displayed on all bet cards and detail pages**
- **Verification setup UI follows clear step-by-step flow with clear visual hierarchy**
- **Resolver options displayed as cards with clear information hierarchy**
- **Confirmation screen shows all verification details before publishing**
- **Bet type badges (⚡ Flash, ▶️ Play) consistently displayed on all bet cards**
- **Bet type label updates in real-time during bet creation**
- **Start/end time selectors with clear validation messages**
- **Tag friends button prominently displayed in bet creation**
- **Bribe toggle only enabled when users tagged**
- **Punishment setup section with clear form fields**
- **Clan profile photo and color theme prominently displayed on clan page**
- **Color pickers with clear hex code input and preview**
- **Clan roles clearly displayed in member list (Admin, Counselors, Members)**
- **Transfer Admin modal with clear confirmation flow and optional input clan name to confirm**
- **Trophy display: 2 cards on top (Roller | Sharp), 3 stats below (W/L Rate | Total Moved | Ranking)**
- **Trophy rules link opens modal with risk-based and odds-based tables**
- **Stats cards with icons, big numbers, and helper text**
- **Present/Past toggle button: floating button in bottom-left corner, always visible, stays fixed while scrolling**
- **Present mode: brighter/glow visual, Past mode: darker/muted visual**
- **Viewing: Past Bets label shown at top of feed when in Past mode**
- **Result banner (Won/Lost/Refunded/Disputed) displayed on bet cards in Past mode**
- **Social actions row (like, comment, send) consistently displayed on bottom-left of all bet cards**
- **Repost button consistently displayed on top-right of all bet cards**
- **Like/comment/repost counts displayed near respective icons**
- **Smooth animations for like/repost toggle actions**
- **Comment thread opens as modal/sheet with clean layout**
- **Share sheet with multiple sharing options**

## 6. Payout Logic

### 6.1 Standard Two-Outcome Payout (Consensus)
- Total pot = sum of all stakes
- Winner pool = users who chose winning side
- Each winner receives: stake + (stake / total winning stakes × total losing stakes)

### 6.2 Special Cases
- CLOSED_FAILED_DISPUTE: full refund to all participants
- CLOSED_FAILED_TIMEOUT: full refund to all participants
- **AI verification auto-resolution success**: apply standard payout logic, winners receive payout based on official data source
- **AI verification auto-resolution failed**: fallback to community voting system, full refund if voting fails

### 6.3 Bribe Payout
- If bribe outcome succeeds → bribe paid to bribed user
- If bribe outcome fails → bribe refunded to briber

## 7. UI Theme

### 7.1 Color Palette
- Primary (BetBro Pink): #FF3BBE
- Secondary (BetBro Green): #2BFF88
- Accent (Unicorn Purple): #8A4DFF
- Background: #0B0B10
- Surface 1: #12121A
- Surface 2: #1A1A3A
- Text Primary: #FFFFFF
- Text Secondary: #B8B8C8
- Border: #2A2A3A
- **Verification Success (Green): #2BFF88**
- **Verification Pending (Gray): #B8B8C8**
- **Verification Failed (Yellow): #FFD700**
- **Like Active (Pink): #FF3BBE**
- **Repost Active (Green): #2BFF88**

### 7.2 Gradients
- Primary: linear-gradient(135deg, #FF3BBE, #8A4DFF)
- Secondary: linear-gradient(135deg, #2BFF88, #36E6FF)
- Broameter: linear-gradient(90deg, #FF3BBE, #2BFF88)

### 7.3 Design System
- Default dark mode
- Button radius: 16-22px
- Card radius: 18-24px
- Subtle glow effects on interactive elements
- Gradient buttons for primary actions
- Outline buttons for secondary actions
- Clean Instagram-style layout
- Consistent spacing and whitespace
- Smooth transitions and animations
- **Badge radius: 8-12px**
- **Badge glow effects for verification badges**
- **Social action buttons: circular, 40-48px diameter**
- **Icon size: 20-24px for social actions**
- **Hover/active states for all interactive elements**

## 8. Navigation Structure

### 8.1 Bottom Tabs
- Home
- Balance
- Post (+)
- Inbox
- Profile

### 8.2 Home Feed Navigation
- Tab row fixed at top (horizontal scroll on small screens)
- Tab order (left to right):
  - Live (broadcast/lightning icon)
  - Friends (user icon)
  - Trending (flame/trending-up icon)
  - Sports/Events (trophy/stadium icon)
  - Local (map-pin icon)
  - Search (search icon)
- Double-tap active tab: scroll to top
- Switching tabs preserves scroll position for each tab
- **Present/Past toggle button: floating button in bottom-left corner, always visible on Home**

### 8.3 Inbox Navigation
- Inbox tabs:
  - DMs
  - Clans
  - (Optional) Notifications
- Inbox → Clans → Clan Chat Room
- Inbox → Clans → Join/Create Flow

### 8.4 Profile Navigation
- Profile → Clan Tag Badge → Clan Profile Page
- Profile → Clan Name (in bio) → Clan Detail Screen
- Clan Profile Page → Manage Clan → Clan Settings
- Clan Settings → Customization / Roles / Members / Leave Clan / Transfer Admin / Delete Clan
- **Profile → Reposts Tab → View all reposted bets**

### 8.5 Bet Creation Navigation
- Post (+) → Unified Bet Setup Screen
- Bet Setup Screen → Start/End Time Selectors
- Bet Setup Screen → AI Verification Toggle (optional)
- **AI Verification Toggle On → Verification Setup Section**
- **Verification Setup → Verification Type Selector**
- **Verification Type Selector → Validation Search Input**
- **Validation Search → Validation Match Card**
- **Select Match → Resolver Options List**
- **Select Resolver → Validation Confirmation Screen**
- **Confirmation Screen → Publish Bet**
- Bet Setup Screen → Tag Friends Button (optional)
- **Tag Friends → Enable Bribe Toggle**
- Bet Setup Screen → Bribe Toggle (optional, only when users tagged)
- **Bribe Toggle On → Bribe Setup Section**
- Bet Setup Screen → Punishment Toggle (optional)
- **Punishment Toggle On → Punishment Setup Section**

### 8.6 Social Interaction Navigation
- **Bet Card → Like Button → Toggle like on/off**
- **Bet Card → Comment Button → Open comment thread modal**
- **Comment Thread → Add comment → Post comment**
- **Bet Card → Send Button → Open share sheet**
- **Share Sheet → Select share option → Share bet**
- **Bet Card → Repost Button → Toggle repost on/off**
- **Profile → Reposts Tab → View reposted bets**
- **Friends Feed → Repost Banner → View original bet**

## 9. Feed Ranking Algorithm

### 9.1 General Ranking Signals
- Watch time
- Likes, comments, reposts
- User interest tag matching
- Creator Broameter score
- Recency
- For AI markets: trending velocity, user interest alignment, event proximity
- **AI verified bets: slight ranking boost**

### 9.2 Trending Score Formula
```
TrendingScore = (joins × 3) + (comments × 2) + (shares × 4) + (votes × 2) + (likes × 1) + (reposts × 3)
multiplied by recency boost (newer content boosted)
multiplied by velocity factor (fast growth boosted)
multiplied by verification boost (1.1x if AI verified)
```

### 9.3 Local Score Formula
```
LocalScore = TrendingScore + distance boost (closer ranks higher)
```

### 9.4 Flash Bet Boost (Trending Tab)
- Flash bets (duration < 1 hour) get additional boost in Trending tab
- Boost factor: 1.2x (configurable)

### 9.5 Friends Feed Ranking (Reposts)
- Reposts from followed users appear in Friends feed
- Ranking priority: most recent reposts first
- Optional: boost reposts from close friends (mutual follows)

## 10. Anti-Cheat Measures

- Daily Broameter gain cap
- Cooldown periods between actions
- Late vote penalties
- Creator early-end frequency tracking
- Evidence timestamp verification
- AI confidence thresholds for disputes
- Market duplicate detection
- Topic safety filters
- Live event suggestions don't auto-publish
- Publishing from suggestions requires user confirmation and editing ability
- Clan creation limits (1 clan per user per X days)
- Clan tag uniqueness enforcement
- Max auto-bets per day limit (10-30)
- Auto-publish validation checks (valid outcomes, close time, resolution method, duplicate check)
- **AI verification rate limiting: prevent users from spamming verified bets**
- **Duplicate verified bet detection: warn creator if verified bet with same event+metric+threshold already exists**
- **Resolver confidence threshold: only allow high-confidence matches**
- **Bribe target restrictions: bribes only for tagged users**
- **Punishment fairness voting: prevent unfair punishments**
- **Like/comment/repost spam detection: rate limiting and cooldown periods**
- **Fake engagement detection: monitor suspicious patterns in likes/comments/reposts**

## 11. Trophy System Rules

### 11.1 Trophy Earning
- Trophies awarded immediately after bet resolves
- Roller trophies based on bet amount staked
- Sharp trophies based on winning odds at time of bet

### 11.2 Season Reset
- Seasons last 3 months
- At season start:
  - All users drop 2 ranking tiers
  - Season trophy count resets to 0
  - Lifetime trophies preserved and displayed
- Users must re-earn trophies each season to climb ranks

### 11.3 Ranking Calculation
- Ranking determined only by current season trophies
- Lifetime trophies don't affect current ranking
- Trophy thresholds for each ranking tier adjustable

## 12. Builder Copy/Paste Prompt

Implement BetBro main update: Home has 6 top button tabs (Live, Friends, Trending, Sports/Events, Local, Search) with icons, filters for Flash/Play and AI verification. Add Present ↔ Past Bets toggle button in bottom-left corner (floating, always visible, stays fixed while scrolling): Present mode (default, brighter/glow, 🟢 icon) shows open/active/pending_vote/in_progress bets; Past mode (darker/muted, 🕒 icon) shows completed/resolved/canceled/refunded bets with result banner (Won/Lost/Refunded/Disputed) and optional payout summary. Toggle resets to Present on leaving Home and coming back. Show Viewing: Past Bets label at top of feed when in Past mode. Remove Flash/Play bet creation buttons; use single create bet with start/end time, auto-label Flash if <1 hour, else Play. Add AI verified bets: search event/stat, show matches, user confirms correct event, show resolver options, store resolver metadata, show green ✓ on verified bets, and auto-resolve via official stats with voting fallback. Add tagging users in bets, tag friends button connects users directly to bet, bribery only for tagged users (refund if bribe outcome fails). Add optional punishments, fairness vote after resolution, completion vote after loser marks complete; send notifications for bet ended, resolved, punishment vote/completion status. Add clans: show clan tag on profile, clan chat in Inbox→Clans, join/create flow if none, leave clan in settings with Admin transfer rules. Update clan roles: Admin (Founder/Transferred), Counselors (moderators), Members; Admin can edit customization (photo, colors, bio), appoint/remove Counselors, transfer Admin, kick members, approve/deny join requests, change settings; Counselors can moderate content, warn/mute users, suggest edits; Members can view, post/chat, invite others. Add clan customization fields: profile photo, primary color (hex), secondary color (hex), bio (max 240 chars); validate name 3-24 chars, bio max 240 chars, colors must be valid hex codes. Admin leaving requires transfer Admin (with confirmation popup and optional input clan name to confirm) or delete clan if last member; if Admin leaves, oldest Counselor becomes Admin if Counselors exist, else oldest member becomes Admin. Update Broameter scoring: apply +1 each participant on successful completion, +4 creator; -1 all participants on fail/refund; add punishment +10–15 completed and -10–15 failed; keep lending/repayment/rating/late vote rules. Centralize scoring in applyBroameterDelta(). Update profile trophy display: 2 cards on top (Roller | Sharp), 3 stats below (W/L Rate | Total Moved | Ranking); add trophy rules link opening modal with risk-based and odds-based tables; stats cards with icons, big numbers, helper text. Add social features: bottom-left actions on every bet card (❤️ Like, 💬 Comment, ✈️ Send), top-right 🔁 Repost button; Like toggles on/off, Comment opens thread, Send opens share sheet, Repost toggles on/off; show like/comment/repost counts; add Reposts tab on profile showing all reposted bets; Friends feed shows reposts with @friend reposted banner, ranked by recency; update TrendingScore formula to include (reposts × 3); add BetLike, BetComment, BetRepost data models; add like/comment/repost API endpoints; implement LikeButton, CommentButton, CommentThread, SendButton, RepostButton, SocialActionsRow UI components; add social notifications (like, comment, repost); apply anti-cheat measures for like/comment/repost spam detection.
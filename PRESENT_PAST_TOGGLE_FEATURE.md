# Present ↔ Past Bets Toggle Feature

## Overview
Added a persistent toggle button on the Home page that allows users to switch between viewing Present (live/active) bets and Past (completed) bets.

## Implementation Details

### 1. Toggle Button Location
- **Position**: Fixed bottom-left corner (above bottom navigation)
- **Z-index**: 50 (ensures it stays on top)
- **Visibility**: Always visible on Home page, persists across all Home tabs (Live, Friends, Trending, Sports, Local, Search)
- **Floating**: Stays fixed while scrolling

### 2. Button States

#### Present Mode (Default)
- **Label**: "Present"
- **Icon**: 🟢 (green circle emoji)
- **Styling**: 
  - Background: `bg-primary/20` with primary border
  - Text: `text-primary`
  - Glow effect: `shadow-primary/50`
  - Hover: `hover:bg-primary/30`

#### Past Mode
- **Label**: "Past"
- **Icon**: 🕒 (clock emoji)
- **Styling**:
  - Background: `bg-muted/80` with muted border
  - Text: `text-muted-foreground`
  - Hover: `hover:bg-muted`

### 3. Default Behavior
- **On mount**: Always defaults to "Present" mode
- **On navigation**: Resets to "Present" when user returns to Home page
- **State management**: Uses React state (`feedView`) that resets on component mount

### 4. Feed Filtering Logic

#### Present Mode Shows:
- Bets with status: `draft`, `live`, `ended_pending_vote`
- Active bets that users can still join or vote on

#### Past Mode Shows:
- Bets with status: `closed_success`, `closed_failed_dispute`, `closed_failed_timeout`, `canceled`
- Completed bets with outcomes

### 5. Visual Indicators

#### Mode Indicator Banner
When in Past mode, a sticky banner appears below the tab bar showing:
- Text: "Viewing: Past Bets"
- Background: `bg-muted/90` with backdrop blur
- Position: Sticky at top after tab bar

#### Outcome Banners on Bet Cards
Past bets display outcome information at the top of each bet card:

**Won** (User participated and won)
- Icon: Trophy 🏆
- Color: Green (`bg-secondary/20 text-secondary border-secondary`)
- Shows: "+[payout] BB"

**Lost** (User participated and lost)
- Icon: XCircle ❌
- Color: Red (`bg-destructive/20 text-destructive border-destructive`)

**Refunded** (Bet was canceled)
- Icon: RefreshCw 🔄
- Color: Muted (`bg-muted text-muted-foreground`)

**Disputed** (Bet outcome was disputed)
- Icon: AlertTriangle ⚠️
- Color: Warning (`bg-warning/20 text-warning border-warning`)

**Failed** (Bet failed or timed out)
- Icon: XCircle ❌
- Color: Destructive (`bg-destructive/20 text-destructive border-destructive`)

**Resolved** (User didn't participate)
- Icon: Trophy 🏆
- Color: Primary (`bg-primary/20 text-primary border-primary`)
- Shows: "Winner: [option label]"

### 6. Tab-Specific Filtering

Each Home tab implements Present/Past filtering:

**Live Tab**
- Present: Calls `feedApi.getLiveFeed()`
- Past: Queries completed bets ordered by end_time

**Friends Tab**
- Present: Calls `feedApi.getFriendsFeed()`
- Past: Queries completed bets from followed users

**Trending Tab**
- Present: Calls `feedApi.getTrendingFeed()`
- Past: Queries completed trending bets within time window

**Sports Tab**
- Present: Calls `feedApi.getSportsFeed()` with no status filter
- Past: Calls `feedApi.getSportsFeed()` with 'finished' status

**Local Tab**
- Present: Calls `feedApi.getLocalFeed()`
- Past: Queries completed bets within radius

**Search Tab**
- Filters search results based on feedView mode

## Files Modified

### 1. `/src/pages/NewHomePage.tsx`
- Added `feedView` state with 'present' | 'past' type
- Added useEffect to reset to 'present' on mount
- Updated `loadTabData()` to filter by feedView
- Added toggle button component (lines 437-450)
- Added mode indicator banner (lines 343-350)
- Updated all tab queries to support Present/Past filtering

### 2. `/src/components/feed/BetCard.tsx`
- Added outcome detection logic (`isPastBet`, `getOutcomeInfo()`)
- Added outcome banner display above video thumbnail
- Updated button text to show "View Results" for past bets
- Added icons: Trophy, XCircle, RefreshCw, AlertTriangle

## User Experience

1. **Default State**: User opens Home → sees Present bets
2. **Toggle to Past**: User taps button → sees Past bets with outcome banners
3. **Navigation**: User switches to another tab (Balance, Profile, etc.) → returns to Home → automatically resets to Present
4. **Tab Switching**: User switches between Live/Friends/Trending tabs → toggle state persists
5. **Scrolling**: User scrolls feed → toggle button stays fixed in bottom-left

## Technical Notes

- **Status Values**: Uses correct BetStatus type values from TypeScript definitions
- **Performance**: Implements caching with 60-second duration
- **Accessibility**: Clear visual feedback for both states
- **Responsive**: Works on all screen sizes
- **Color Scheme**: Uses BetBro's semantic color tokens (primary, secondary, muted, destructive, warning)

## Future Enhancements (Optional)

- Add animation transition when toggling between modes
- Add filter options within Past mode (e.g., "Won Only", "Lost Only")
- Add date range selector for Past bets
- Add statistics summary for Past bets (total won/lost, win rate)

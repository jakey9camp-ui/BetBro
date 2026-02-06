# Welcome to Your Miaoda Project
Miaoda Application Link URL
    URL:https://medo.dev/projects/app-9blw7gu5z4sh

# BetBro - Social Betting Platform

BetBro is a TikTok-style social betting platform that combines video content with peer-to-peer betting mechanics. Users can create video-based bets, join others' bets using virtual currency (BroBucks), and resolve outcomes through community voting.

## Features

### 🎯 Core Features
- **TikTok-Style Video Feed**: Vertical scrolling feed with swipeable navigation
- **Swipe Between Feeds**: Swipe left/right to switch between For You, Following, Local, Explore, and Live
- **Immersive Interface**: No buttons, just natural gestures and smooth transitions
- **Bet Creation**: Create bets with video content, multiple options, and custom settings
- **Bet Participation**: Join bets by staking BroBucks on your chosen outcome
- **Multiple Bet Types**:
  - Flash: Short duration (10-60 minutes)
  - Play: Longer duration (hours/days)
  - Challenge: Includes evidence requirements
- **Verification Modes**: Vote-based, AI-assisted, or hybrid resolution

### 💰 Wallet & Economy
- **BroBucks**: Virtual currency system
- **Starter Bonus**: 500 BroBucks for new users
- **Transaction History**: Track all deposits, stakes, payouts, and refunds
- **Secure Transactions**: Edge Functions handle all financial operations
- **Exclusive Shop**: Member-only deals gated by Bro Meter score

### 🛍️ BetBro Shop
- **Exclusive Deals**: Access premium discounts based on Bro Meter score
- **Multiple Categories**:
  - Sporting Events (NBA, NFL, UFC tickets)
  - Flights (Business class, international travel)
  - Hotels (Luxury resorts, city hotels)
  - Airbnb (Villas, cabins, unique stays)
  - Entertainment (Concerts, festivals)
  - Dining (Michelin-star restaurants)
  - Lifestyle (Spa treatments, experiences)
- **Deal Redemption**: One-click redemption with unique codes
- **Stock Tracking**: Limited availability on hot deals

### 🏆 Trophy & Ranking System
- **Broameter**: Horizontal progress bar (0-1000) with pink→green gradient showing trust score
- **Seasonal Rankings**: 3-month seasons with automatic rank decay (drops 2 tiers at season start)
- **Trophy Types**:
  - 🎢 **Roller Trophy**: Risk-based rewards (1-12 trophies based on bet amount: $10=3, $25=5, $50=8, $100+=12)
  - 🧠 **Sharp Trophy**: Odds-based rewards (1-15 trophies based on win probability: 1%=15, 2%=12, 5%=8, 10%=5, 20%=3)
- **Ranking Tiers**: Bronze (0-149) → Silver (150-299) → Gold (300-499) → Platinum (500-749) → Diamond (750-999) → Wizard (1000+)
- **Dual Trophy Tracking**: Season trophies determine current rank, lifetime trophies show all-time achievement
- **Trophy Display**: Season count with rank badge and emoji (🥉🥈🥇💎💠🧙)
- **League Ranks**: Bronze → Silver → Gold → Platinum → Diamond → Wizard
- **Achievements**: Earn trophies for milestones
- **Streaks**: Daily activity tracking

### 👥 Social Features
- **Follow System**: Follow other users
- **Instagram-Style Profile**: Clean layout with avatar, bio, stats (bets/followers/following), three content tabs (Posted/Reposts/Tagged), clickable clan tag, and BetBro stats display
- **Followers & Following**: Instagram-style lists with search, follow/unfollow buttons, and mutual indicators
- **Clan Pages**: Detailed clan view with members, stats, join/leave, chat, and invite options
- **Repost System**: Share bets to your profile with repost tracking
- **Tagging System**: Tag users in bets, view tagged bets, hide tags from profile
- **Notifications**: Real-time updates for bet events
- **Messaging**: Direct messaging (coming soon)

### 🎨 Design
- **Dark Mode**: Optimized for dark theme
- **BetBro Colors**:
  - Primary Pink: #FF3BBE
  - Secondary Green: #2BFF88
  - Accent Purple: #8A4DFF
- **Responsive**: Works on desktop and mobile
- **Smooth Animations**: Gradient effects and glow highlights

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **shadcn/ui** for UI components
- **React Router** for navigation

### Backend
- **Supabase**:
  - PostgreSQL database
  - Authentication (Username/Password, Google SSO, Apple)
  - Storage (Videos and Images)
  - Edge Functions (Serverless functions)
  - Row Level Security (RLS)

### Key Libraries
- `date-fns` - Date formatting
- `lucide-react` - Icons
- `@supabase/supabase-js` - Supabase client

## Getting Started

### Prerequisites
- Node.js 18+ and pnpm
- Supabase account

### Installation

1. **Clone and Install**
   ```bash
   cd /workspace/app-9blw7gu5z4sh
   pnpm install
   ```

2. **Environment Setup**
   The `.env` file is already configured with Supabase credentials.

3. **Run Development Server**
   ```bash
   pnpm dev
   ```

4. **Build for Production**
   ```bash
   pnpm build
   ```

## Usage Guide

### For Users

1. **Sign Up**
   - Create account with username and password
   - Or use Google/Apple sign-in
   - Receive 500 BroBucks welcome bonus

2. **Onboarding**
   - Upload profile picture
   - Write bio (optional)
   - Select interests for personalized feed

3. **Browse Bets**
   - Swipe left/right to switch between feeds (For You, Following, Local, Explore, Live)
   - Use arrow keys on desktop for navigation
   - Scroll vertically through bet cards
   - View bet details, pot size, and time remaining
   - Check creator's Bro Meter score

4. **Create a Bet**
   - Tap the + button
   - **Step 1**: Choose bet speed
     - ⚡ Flash Bet (5-60 minutes)
     - ▶️ Play Bet (hours to weeks)
   - **Step 2**: Choose bet format
     - Standard Bet (traditional betting with options)
     - Challenge Bet (1v1 competitive with proof)
   - **Step 3**: Setup details
     - Upload video (optional)
     - Enter title and description
     - Configure options/challenge metrics
     - Set end time/date
     - Choose verification method
     - Enable bribes (challenges only)
   - Publish to feed

5. **Join a Bet**
   - Open bet details
   - Select your choice
   - Enter stake amount
   - Confirm participation

6. **Track Progress**
   - View wallet balance and transaction history
   - Check your Bro Meter score
   - See earned achievements
   - Monitor active bets

7. **Shop Exclusive Deals**
   - Navigate to Shop from Wallet page
   - Browse deals by category
   - Check Bro Meter requirements
   - Redeem unlocked deals
   - Receive redemption codes via notifications

### For Administrators

The first user to register automatically becomes an admin.

## Edge Functions

### `stake-bet`
Handles bet participation with secure transaction processing.

### `process-bet-payout`
Resolves bets and distributes payouts using proportional distribution.

## Security

- Supabase Auth with multiple providers
- Row Level Security (RLS) for data access
- Edge Functions with service role for privileged operations
- Transaction atomicity and balance validation

## License

© 2026 BetBro. All rights reserved.

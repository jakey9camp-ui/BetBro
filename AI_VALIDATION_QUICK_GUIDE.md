# AI Validation Quick Guide

## What Is AI Validation?

AI Validation lets you link a bet to real-world data sources (sports results, weather observations, etc.) so it can resolve automatically. When enabled, the bet shows a green checkmark badge indicating it can be resolved with trusted official data.

## How To Use It

### 1. Enable During Bet Creation

On the Create Bet page, toggle on "AI Validation".

### 2. Choose Validation Type

- **Sports/Events**: Link to sports game results (NBA, NFL, etc.)
- **Weather**: Link to weather observations (snowfall, temperature, etc.)
- **Other Stats**: Link to other verifiable data sources

### 3. Search for an Event

Enter a search phrase, for example:
- Sports: "Utah Jazz vs Lakers Feb 10"
- Weather: "Snowbird snowfall 14 inches (24h)"

### 4. Confirm the Event

Select the correct event from results. Check:
- Event name and details
- Date and time
- Location
- Confidence score

### 5. Choose Resolvers

- **Primary Resolver**: Main data source (required)
- **Fallback Resolver**: Used if the primary fails (optional)

### 6. Confirm and Publish

Review the validation rules preview, then publish the bet.

## Green Checkmark States

- ✓ **AI Validated** (green): Validated and can auto-resolve
- ⏰ **Pending** (gray): Setup not completed
- ⚠️ **Failed** (yellow): Resolver unreachable

## Auto-Resolution

After the bet ends:
1. The system fetches results from official data sources
2. Automatically determines the winner
3. Distributes payouts
4. Updates Bro Meter scores

If a data source fails:
- Try the fallback resolver
- If both fail, trigger community voting (1 hour)

## Benefits

- ✅ No disputes: Uses official data
- ✅ Fast resolution: Automated
- ✅ Trustworthy: Green checkmark indicator
- ✅ Transparent: Shows data sources

## Examples

### Sports Event
```
Bet: "Will the Lakers win?"
Event: Utah Jazz vs Lakers (2026-02-10)
Resolver: Sportradar NBA (Primary)
Result: Auto-resolves after the game ends
```

### Weather
```
Bet: "Will Snowbird get 14 inches of snow?"
Event: Snowbird snowfall (24 hours)
Resolver: Snowbird Official Report (Primary) + NWS (Fallback)
Result: Auto-resolves after 24 hours
```

## FAQ

**Q: What if I can’t find the event?**
A: Try different search terms and use team names instead of city names.

**Q: What happens if data sources fail?**
A: The system tries the fallback resolver. If both fail, it switches to community voting.

**Q: Can I change validation settings after publishing?**
A: No. Please confirm carefully before publishing.

**Q: Do all bets need AI validation?**
A: No. It’s optional. Traditional bets still work.

## Supported Data Sources

### Sports
- Sportradar (NBA, NFL, NHL, MLB)
- ESPN API (Fallback)

### Weather
- Official weather reports (resorts, weather stations)
- National Weather Service (US)
- Open-Meteo (Global)

## Tips

1. Pick high-confidence event matches
2. Use reliable resolvers
3. Add a fallback resolver to improve success rate
4. Review validation rules before publishing
5. Ensure event timing is correct

## Need Help?

If you run into issues:
1. Verify event details
2. Confirm resolvers are available
3. Review validation logs
4. Contact the support team

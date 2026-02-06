import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Search, Loader2 } from 'lucide-react';
import type { ValidationType } from '@/types';

interface EventSearchInputProps {
  validationType: ValidationType;
  onSearch: (query: string) => void;
  isSearching: boolean;
}

const placeholders: Record<ValidationType, string> = {
  sports: 'Search event, e.g.: "Utah Jazz vs Lakers Feb 10"',
  weather: 'Search weather, e.g.: "Snowbird snowfall 14 inches (24h)"',
  other: 'Search statistics...'
};

const examples: Record<ValidationType, string[]> = {
  sports: [
    'Utah Jazz vs Lakers Feb 10',
    'Super Bowl 2026',
    'BYU vs Utah basketball'
  ],
  weather: [
    'Snowbird snowfall 14 inches (24h)',
    'Salt Lake City temperature over 90°F',
    'Park City snow total'
  ],
  other: [
    'Bitcoin price over $50,000',
    'Tesla stock closes above $200'
  ]
};

export function EventSearchInput({ validationType, onSearch, isSearching }: EventSearchInputProps) {
  const [query, setQuery] = useState('');

  const handleSearch = () => {
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-base font-semibold">Search Event/Stat</Label>
        <p className="text-sm text-muted-foreground mt-1">
          Search for the exact event or stat target you want to link
        </p>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={placeholders[validationType]}
            disabled={isSearching}
            className="h-11"
          />
        </div>
        <Button
          onClick={handleSearch}
          disabled={!query.trim() || isSearching}
          className="h-11 px-6"
        >
          {isSearching ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Searching...
            </>
          ) : (
            <>
              <Search className="h-4 w-4 mr-2" />
              Search
            </>
          )}
        </Button>
      </div>

      <div className="rounded-lg bg-muted/50 p-3">
        <p className="text-xs font-medium text-muted-foreground mb-2">Example searches:</p>
        <div className="flex flex-wrap gap-2">
          {examples[validationType].map((example, idx) => (
            <button
              key={idx}
              onClick={() => setQuery(example)}
              disabled={isSearching}
              className="text-xs px-3 py-1.5 rounded-md bg-background hover:bg-accent/10 border border-border transition-colors disabled:opacity-50"
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-info/10 border border-info/20 p-3">
        <p className="text-xs text-info-foreground">
          <strong>Important:</strong> Searching does NOT create the bet. It creates a "validation link" that you can confirm before posting.
        </p>
      </div>
    </div>
  );
}
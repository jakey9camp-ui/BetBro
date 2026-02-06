import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, MapPin, Trophy, CheckCircle2 } from 'lucide-react';
import type { ValidationType } from '@/types';

interface EventMatch {
  id: string;
  event_name: string;
  event_data: any;
  league?: string;
  teams?: any;
  venue?: string;
  location?: string;
  scheduled_time?: string;
  source: string;
  confidence_score: number;
}

interface EventMatchCardProps {
  match: EventMatch;
  validationType: ValidationType;
  onSelect: (match: EventMatch) => void;
  isSelected?: boolean;
}

export function EventMatchCard({ match, validationType, onSelect, isSelected }: EventMatchCardProps) {
  const confidenceColor = 
    match.confidence_score >= 0.8 ? 'text-success' :
    match.confidence_score >= 0.5 ? 'text-warning' :
    'text-muted-foreground';

  const confidenceLabel = 
    match.confidence_score >= 0.8 ? 'High' :
    match.confidence_score >= 0.5 ? 'Medium' :
    'Low';

  return (
    <Card className={`transition-all ${isSelected ? 'border-accent ring-2 ring-accent/50' : 'border-border hover:border-accent/50'}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <CardTitle className="text-lg">{match.event_name}</CardTitle>
            {match.league && (
              <Badge variant="outline" className="mt-2">
                {match.league}
              </Badge>
            )}
          </div>
          <Badge variant="outline" className={confidenceColor}>
            Confidence: {confidenceLabel}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Sports event information */}
        {validationType === 'sports' && (
          <div className="space-y-2">
            {match.teams && (
              <div className="flex items-center gap-2 text-sm">
                <Trophy className="h-4 w-4 text-muted-foreground" />
                <span>
                  {match.teams.home} vs {match.teams.away}
                </span>
              </div>
            )}
            {match.scheduled_time && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>
                  {new Date(match.scheduled_time).toLocaleString('zh-CN', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
            )}
            {match.venue && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>{match.venue}</span>
              </div>
            )}
          </div>
        )}

        {/* Weather Info */}
        {validationType === 'weather' && (
          <div className="space-y-2">
            {match.location && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{match.location}</span>
              </div>
            )}
            {match.event_data?.metric && (
              <div className="text-sm text-muted-foreground">
                Metric: {match.event_data.metric}
              </div>
            )}
            {match.event_data?.time_window && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>Time Window: {match.event_data.time_window}</span>
              </div>
            )}
          </div>
        )}

        {/* Data Source */}
        <div className="pt-2 border-t border-border">
          <p className="text-xs text-muted-foreground">
            Data Source: {match.source}
          </p>
        </div>

        {/* Select Button */}
        <Button
          onClick={() => onSelect(match)}
          className="w-full"
          variant={isSelected ? 'default' : 'outline'}
        >
          {isSelected ? (
            <>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Event Selected
            </>
          ) : (
            'Select this event'
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
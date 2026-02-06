import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Calendar, MapPin, Shield, Zap } from 'lucide-react';
import type { ValidationType } from '@/types';

interface ValidationRulesPreviewProps {
  validationType: ValidationType;
  eventName: string;
  eventData: any;
  primaryResolver: string;
  fallbackResolver?: string;
  metric?: string;
  threshold?: number;
  timeWindow?: any;
}

export function ValidationRulesPreview({
  validationType,
  eventName,
  eventData,
  primaryResolver,
  fallbackResolver,
  metric,
  threshold,
  timeWindow
}: ValidationRulesPreviewProps) {
  return (
    <Card className="border-success/20 bg-success/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-success">
          <CheckCircle2 className="h-5 w-5" />
          Validation Configuration Confirmed
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Event/Stat Info */}
        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <Badge variant="outline" className="mt-0.5">
              {validationType === 'sports' ? 'Sports Event' : validationType === 'weather' ? 'Weather' : 'Other'}
            </Badge>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Event/Stat:</p>
            <p className="text-base font-semibold">{eventName}</p>
          </div>
        </div>

        {/* Sports Event Details */}
        {validationType === 'sports' && eventData && (
          <div className="space-y-2 pt-2 border-t border-border">
            {eventData.teams && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Teams:</span>
                <span className="font-medium">{eventData.teams.home} vs {eventData.teams.away}</span>
              </div>
            )}
            {eventData.scheduled_time && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Time:</span>
                <span className="font-medium">
                  {new Date(eventData.scheduled_time).toLocaleString('zh-CN')}
                </span>
              </div>
            )}
            {eventData.venue && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Venue:</span>
                <span className="font-medium">{eventData.venue}</span>
              </div>
            )}
          </div>
        )}

        {/* Weather details */}
        {validationType === 'weather' && (
          <div className="space-y-2 pt-2 border-t border-border">
            {eventData.location && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Venue:</span>
                <span className="font-medium">{eventData.location}</span>
              </div>
            )}
            {metric && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Metric:</span>
                <span className="font-medium">{metric}</span>
              </div>
            )}
            {threshold !== undefined && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Threshold:</span>
                <span className="font-medium">{threshold}</span>
              </div>
            )}
            {timeWindow && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Time Window:</span>
                <span className="font-medium">{timeWindow.description || '24 hours'}</span>
              </div>
            )}
          </div>
        )}

        {/* Resolver information */}
        <div className="space-y-2 pt-2 border-t border-border">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <p className="text-sm font-medium">Primary Resolver:</p>
          </div>
          <p className="text-sm font-semibold pl-6">{primaryResolver}</p>
          
          {fallbackResolver && (
            <>
              <div className="flex items-center gap-2 mt-2">
                <Zap className="h-4 w-4 text-secondary" />
                <p className="text-sm font-medium">Fallback Resolver:</p>
              </div>
              <p className="text-sm font-semibold pl-6">{fallbackResolver}</p>
            </>
          )}
        </div>

        {/* Resolution Rules */}
        <div className="rounded-lg bg-background p-3 space-y-2">
          <p className="text-sm font-medium">Resolution Rules:</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {validationType === 'sports' && 
              `After the game ends, the system will fetch the official score from ${primaryResolver}, automatically determine the winner, and distribute payouts.`
            }
            {validationType === 'weather' && 
              `At the end of the specified time window, the system will fetch ${metric || 'observation data'} from ${primaryResolver}, compare it to the threshold ${threshold !== undefined ? threshold : ''}, and automatically resolve the bet.`
            }
            {fallbackResolver && 
              ` If the primary source is unavailable, ${fallbackResolver} will be used as backup.`
            }
            {' If all data sources fail, community voting will be triggered (1 hour).'}
          </p>
        </div>

        {/* Tip */}
        <div className="rounded-lg bg-info/10 border border-info/20 p-3">
          <p className="text-xs text-info-foreground">
            <strong>✓ AI Validated</strong> - This bet will display a green checkmark badge, indicating it can be auto-resolved with trusted data.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
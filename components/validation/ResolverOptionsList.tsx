import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, Shield, Zap } from 'lucide-react';
import type { ValidationResolver } from '@/types';

interface ResolverOptionsListProps {
  resolvers: ValidationResolver[];
  selectedPrimary: string | null;
  selectedFallback: string | null;
  onSelectPrimary: (resolverId: string) => void;
  onSelectFallback: (resolverId: string) => void;
}

const reliabilityConfig = {
  high: { label: 'High', color: 'text-success', bgColor: 'bg-success/10' },
  medium: { label: 'Medium', color: 'text-warning', bgColor: 'bg-warning/10' },
  low: { label: 'Low', color: 'text-muted-foreground', bgColor: 'bg-muted' }
};

export function ResolverOptionsList({
  resolvers,
  selectedPrimary,
  selectedFallback,
  onSelectPrimary,
  onSelectFallback
}: ResolverOptionsListProps) {
  if (resolvers.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No resolver sources found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Primary Resolver */}
      <div className="space-y-3">
        <div>
          <Label className="text-base font-semibold flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Primary Resolver
          </Label>
          <p className="text-sm text-muted-foreground mt-1">
            Select the primary data source for auto-resolution
          </p>
        </div>

        <RadioGroup value={selectedPrimary || ''} onValueChange={onSelectPrimary}>
          <div className="space-y-2">
            {resolvers.map((resolver) => {
              const reliability = reliabilityConfig[resolver.reliability_rating || 'medium'];
              const isSelected = selectedPrimary === resolver.id;

              return (
                <Card
                  key={resolver.id}
                  className={`cursor-pointer transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/50'
                      : 'border-border hover:border-primary/50'
                  }`}
                  onClick={() => onSelectPrimary(resolver.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <RadioGroupItem value={resolver.id} id={`primary-${resolver.id}`} className="mt-1" />
                      <div className="flex-1 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Label
                              htmlFor={`primary-${resolver.id}`}
                              className="text-base font-semibold cursor-pointer"
                            >
                              {resolver.source_name}
                            </Label>
                            {resolver.description && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {resolver.description}
                              </p>
                            )}
                          </div>
                          <Badge variant="outline" className={`${reliability.color} ${reliability.bgColor}`}>
                            {reliability.label}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Zap className="h-3 w-3" />
                            <span>{resolver.data_method || resolver.source_type.toUpperCase()}</span>
                          </div>
                          {resolver.endpoint_url && (
                            <a
                              href={resolver.endpoint_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 hover:text-primary transition-colors"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>View Source</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </RadioGroup>
      </div>

      {/* Fallback Resolver (Optional) */}
      {resolvers.length > 1 && (
        <div className="space-y-3">
          <div>
            <Label className="text-base font-semibold flex items-center gap-2">
              Fallback Resolver (Optional)
            </Label>
            <p className="text-sm text-muted-foreground mt-1">
              If primary source fails, fallback will be used
            </p>
          </div>

          <RadioGroup value={selectedFallback || ''} onValueChange={onSelectFallback}>
            <div className="space-y-2">
              {resolvers
                .filter(r => r.id !== selectedPrimary)
                .map((resolver) => {
                  const reliability = reliabilityConfig[resolver.reliability_rating || 'medium'];
                  const isSelected = selectedFallback === resolver.id;

                  return (
                    <Card
                      key={resolver.id}
                      className={`cursor-pointer transition-all ${
                        isSelected
                          ? 'border-secondary bg-secondary/5 ring-2 ring-secondary/50'
                          : 'border-border hover:border-secondary/50'
                      }`}
                      onClick={() => onSelectFallback(resolver.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <RadioGroupItem value={resolver.id} id={`fallback-${resolver.id}`} className="mt-1" />
                          <div className="flex-1 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <Label
                                  htmlFor={`fallback-${resolver.id}`}
                                  className="text-base font-semibold cursor-pointer"
                                >
                                  {resolver.source_name}
                                </Label>
                                {resolver.description && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {resolver.description}
                                  </p>
                                )}
                              </div>
                              <Badge variant="outline" className={`${reliability.color} ${reliability.bgColor}`}>
                                {reliability.label}
                              </Badge>
                            </div>

                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Zap className="h-3 w-3" />
                                <span>{resolver.data_method || resolver.source_type.toUpperCase()}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          </RadioGroup>
        </div>
      )}
    </div>
  );
}
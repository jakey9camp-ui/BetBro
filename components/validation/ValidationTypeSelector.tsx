import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Trophy, Cloud, TrendingUp } from 'lucide-react';
import type { ValidationType } from '@/types';

interface ValidationTypeSelectorProps {
  value: ValidationType | null;
  onChange: (type: ValidationType) => void;
}

const validationTypes = [
  {
    value: 'sports' as ValidationType,
    label: 'Sports / Event',
    description: 'Link to sports game results',
    icon: Trophy,
    examples: ['Utah Jazz vs Lakers Feb 10', 'Super Bowl 2026', 'BYU vs Utah basketball']
  },
  {
    value: 'weather' as ValidationType,
    label: 'Weather',
    description: 'Link to weather observation data',
    icon: Cloud,
    examples: ['Snowbird snowfall 14 inches (24h)', 'Salt Lake City temp over 90°F']
  },
  {
    value: 'other' as ValidationType,
    label: 'Other Stats',
    description: 'Other verifiable data sources',
    icon: TrendingUp,
    examples: ['Stock price', 'Crypto price', 'Election results']
  }
];

export function ValidationTypeSelector({ value, onChange }: ValidationTypeSelectorProps) {
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-base font-semibold">Choose Validation Type</Label>
        <p className="text-sm text-muted-foreground mt-1">
          Select the type of data your bet will link to
        </p>
      </div>

      <RadioGroup value={value || ''} onValueChange={(v) => onChange(v as ValidationType)}>
        <div className="grid gap-3">
          {validationTypes.map((type) => {
            const Icon = type.icon;
            const isSelected = value === type.value;
            
            return (
              <Card
                key={type.value}
                className={`cursor-pointer transition-all ${
                  isSelected
                    ? 'border-accent bg-accent/5 ring-2 ring-accent/50'
                    : 'border-border hover:border-accent/50'
                }`}
                onClick={() => onChange(type.value)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <RadioGroupItem value={type.value} id={type.value} className="mt-1" />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <Icon className={`h-5 w-5 ${isSelected ? 'text-accent' : 'text-muted-foreground'}`} />
                        <Label
                          htmlFor={type.value}
                          className="text-base font-semibold cursor-pointer"
                        >
                          {type.label}
                        </Label>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {type.description}
                      </p>
                      <div className="pt-1">
                        <p className="text-xs text-muted-foreground font-medium mb-1">Examples:</p>
                        <ul className="text-xs text-muted-foreground space-y-0.5">
                          {type.examples.map((example, idx) => (
                            <li key={idx}>• {example}</li>
                          ))}
                        </ul>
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
  );
}
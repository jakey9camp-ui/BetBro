import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles } from 'lucide-react';

interface ValidationToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

export function ValidationToggle({ enabled, onChange }: ValidationToggleProps) {
  return (
    <Card className="border-accent/20 bg-card/50">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
              <Sparkles className="h-5 w-5 text-accent" />
            </div>
            <div className="space-y-0.5">
              <Label htmlFor="ai-validation" className="text-base font-semibold">
                Validate with AI
              </Label>
              <p className="text-sm text-muted-foreground">
                Link to official stats so it can auto-resolve
              </p>
            </div>
          </div>
          <Switch
            id="ai-validation"
            checked={enabled}
            onCheckedChange={onChange}
          />
        </div>
      </CardContent>
    </Card>
  );
}
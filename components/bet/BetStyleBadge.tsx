import { Zap, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { BetStyle } from '@/types';

interface BetStyleBadgeProps {
  betStyle: BetStyle;
  className?: string;
}

export function BetStyleBadge({ betStyle, className }: BetStyleBadgeProps) {
  if (betStyle === 'FLASH') {
    return (
      <Badge variant="default" className={`bg-primary text-primary-foreground ${className}`}>
        <Zap className="w-3 h-3 mr-1" />
        Flash
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className={`bg-secondary text-secondary-foreground ${className}`}>
      <Play className="w-3 h-3 mr-1" />
      Play
    </Badge>
  );
}

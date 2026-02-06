import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import type { ValidationStatus } from '@/types';

interface ValidationBadgeProps {
  status: ValidationStatus;
  className?: string;
}

const statusConfig = {
  validated: {
    icon: CheckCircle2,
    label: 'AI Validated',
    tooltip: 'AI Validated (Auto-resolvable)',
    className: 'bg-success/10 text-success border-success/20'
  },
  pending: {
    icon: Clock,
    label: 'Pending',
    tooltip: 'Validation Pending (Creator hasn\'t finished setup)',
    className: 'bg-muted text-muted-foreground border-border'
  },
  failed: {
    icon: AlertTriangle,
    label: 'Failed',
    tooltip: 'Validation Failed (Resolver unreachable) → Needs manual fallback',
    className: 'bg-warning/10 text-warning border-warning/20'
  }
};

export function ValidationBadge({ status, className = '' }: ValidationBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant="outline" className={`${config.className} ${className}`}>
            <Icon className="h-3 w-3 mr-1" />
            {config.label}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">{config.tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
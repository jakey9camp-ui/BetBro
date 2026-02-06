import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Award, Gem, Medal, Wand2 } from 'lucide-react';

type RankType = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond' | 'Wizard';

interface BroMeterBadgeProps {
  score: number;
  rank?: RankType;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const rankConfig: Record<RankType, { color: string; icon: JSX.Element }> = {
  Bronze: { color: 'bg-amber-700 text-amber-100', icon: <Medal className="w-3 h-3" /> },
  Silver: { color: 'bg-gray-400 text-gray-900', icon: <Medal className="w-3 h-3" /> },
  Gold: { color: 'bg-yellow-500 text-yellow-900', icon: <Award className="w-3 h-3" /> },
  Platinum: { color: 'bg-cyan-400 text-cyan-900', icon: <Gem className="w-3 h-3" /> },
  Diamond: { color: 'bg-blue-500 text-blue-100', icon: <Gem className="w-3 h-3" /> },
  Wizard: { color: 'bg-gradient-primary text-white', icon: <Wand2 className="w-3 h-3" /> },
};

export function BroMeterBadge({ score, rank = 'Bronze', size = 'md', showLabel = true }: BroMeterBadgeProps) {
  const config = rankConfig[rank];
  
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-3 py-1',
    lg: 'text-base px-4 py-1.5',
  };

  const getScoreColor = () => {
    if (score >= 900) return 'text-secondary';
    if (score >= 750) return 'text-primary';
    if (score >= 500) return 'text-accent';
    if (score >= 250) return 'text-warning';
    return 'text-destructive';
  };

  return (
    <div className="flex items-center gap-2">
      <Badge className={cn(config.color, sizeClasses[size], 'font-bold')}>
        <span className="mr-1">{config.icon}</span>
        <span className={getScoreColor()}>{score}</span>
      </Badge>
      {showLabel && (
        <span className="text-xs text-muted-foreground">{rank}</span>
      )}
    </div>
  );
}

import { Award, Gem, Medal, Trophy, Wand2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface TrophyDisplayProps {
  seasonTrophies: number;
  lifetimeTrophies: number;
  rank: string;
}

const rankColors: Record<string, string> = {
  Bronze: 'bg-orange-700 text-white',
  Silver: 'bg-gray-400 text-gray-900',
  Gold: 'bg-yellow-500 text-yellow-900',
  Platinum: 'bg-cyan-400 text-cyan-900',
  Diamond: 'bg-blue-400 text-blue-900',
  Wizard: 'bg-purple-500 text-white',
};

const rankIcons: Record<string, JSX.Element> = {
  Bronze: <Medal className="w-4 h-4" />,
  Silver: <Medal className="w-4 h-4" />,
  Gold: <Award className="w-4 h-4" />,
  Platinum: <Gem className="w-4 h-4" />,
  Diamond: <Gem className="w-4 h-4" />,
  Wizard: <Wand2 className="w-4 h-4" />,
};

export function TrophyDisplay({ seasonTrophies, lifetimeTrophies, rank }: TrophyDisplayProps) {
  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`;
    }
    return num.toString();
  };

  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        <Trophy className="w-5 h-5 text-warning" />
        <span className="text-lg font-bold">{seasonTrophies}</span>
      </div>
      
      <Badge className={rankColors[rank] || rankColors.Bronze}>
        <span className="mr-1">{rankIcons[rank]}</span>
        {rank}
      </Badge>

      <div className="text-xs text-muted-foreground">
        Lifetime: {formatNumber(lifetimeTrophies)}
      </div>
    </div>
  );
}

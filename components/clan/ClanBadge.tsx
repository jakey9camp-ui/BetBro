import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';

interface ClanBadgeProps {
  clanId: string;
  clanTag: string;
  clanName: string;
  iconUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ClanBadge({ clanId, clanTag, clanName, iconUrl, size = 'md' }: ClanBadgeProps) {
  const navigate = useNavigate();

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  };

  return (
    <Badge
      variant="secondary"
      className={`cursor-pointer hover:bg-primary/20 transition-colors flex items-center gap-1.5 ${sizeClasses[size]}`}
      onClick={(e) => {
        e.stopPropagation();
        navigate(`/clan/${clanId}`);
      }}
    >
      {iconUrl ? (
        <img src={iconUrl} alt={clanTag} className="w-4 h-4 rounded-full" />
      ) : (
        <Shield className="w-3 h-3" />
      )}
      <span className="font-bold">[{clanTag}]</span>
      <span className="font-normal">{clanName}</span>
    </Badge>
  );
}

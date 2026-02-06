import { useState } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, MessageCircle, Share2, Clock, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import type { BetWithCreator } from '@/types';
import { formatDistanceToNow } from 'date-fns';

interface BetCardProps {
  bet: BetWithCreator;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
}

export function BetCard({ bet, onLike, onComment, onShare }: BetCardProps) {
  const navigate = useNavigate();
  const [isLiked, setIsLiked] = useState(false);

  const timeRemaining = new Date(bet.end_time).getTime() - Date.now();
  const isLive = bet.status === 'live' && timeRemaining > 0;
  const isPendingVote = bet.status === 'ended_pending_vote';
  const isClosed = bet.status.startsWith('closed_');

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    onLike?.();
  };

  const handleComment = (e: React.MouseEvent) => {
    e.stopPropagation();
    onComment?.();
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    onShare?.();
  };

  const getStatusBadge = () => {
    if (isClosed) return <Badge variant="outline" className="bg-secondary/20 text-secondary border-secondary">Closed</Badge>;
    if (isPendingVote) return <Badge variant="outline" className="bg-warning/20 text-warning border-warning">Voting</Badge>;
    if (isLive) return <Badge variant="outline" className="bg-primary/20 text-primary border-primary">Live</Badge>;
    return null;
  };

  const getTypeBadge = () => {
    const colors = {
      flash: 'bg-accent/20 text-accent border-accent',
      play: 'bg-primary/20 text-primary border-primary',
      challenge: 'bg-secondary/20 text-secondary border-secondary',
    };
    return (
      <Badge variant="outline" className={colors[bet.type]}>
        {bet.type.toUpperCase()}
      </Badge>
    );
  };

  return (
    <GlassCard
      className="overflow-hidden border-border cursor-pointer hover:border-primary/50 transition-all"
      onClick={() => navigate(`/bet/${bet.id}`)}
    >
      {bet.video_url && (
        <div className="relative aspect-[9/16] bg-muted">
          <video
            src={bet.video_url}
            poster={bet.thumbnail_url}
            className="w-full h-full object-cover"
            muted
            loop
            playsInline
          />
          <div className="absolute top-3 left-3 flex gap-2">
            {getStatusBadge()}
            {getTypeBadge()}
          </div>
        </div>
      )}

      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 flex-1">
            <Avatar className="w-10 h-10 border-2 border-primary/20">
              <AvatarImage src={bet.creator?.avatar_url} />
              <AvatarFallback>{bet.creator?.username?.[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{bet.creator?.username}</p>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <span className="font-medium text-primary">{bet.creator?.broameter_score}</span>
                <span>Bro Meter</span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-bold text-lg line-clamp-2">{bet.title}</h3>
          {bet.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{bet.description}</p>
          )}
        </div>

        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1">
            <TrendingUp className="w-4 h-4 text-secondary" />
            <span className="font-semibold">{bet.total_pot}</span>
            <span className="text-muted-foreground">BroBucks</span>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>{formatDistanceToNow(new Date(bet.end_time), { addSuffix: true })}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {bet.options.slice(0, 2).map((option) => (
            <Button
              key={option.id}
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/bet/${bet.id}`);
              }}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="flex items-center gap-4">
            <button
              onClick={handleLike}
              className={cn(
                'flex items-center gap-1 text-sm transition-colors',
                isLiked ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Heart className={cn('w-5 h-5', isLiked && 'fill-current')} />
              <span>{bet.interactions?.likes || 0}</span>
            </button>
            <button
              onClick={handleComment}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              <span>{bet.interactions?.comments || 0}</span>
            </button>
          </div>
          <button
            onClick={handleShare}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </GlassCard>
  );
}

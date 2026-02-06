import { GlassCard, GlassCardContent } from '@/components/ui/glass-card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, Clock, TrendingUp, Play, Zap, MapPin, Trophy, XCircle, RefreshCw, AlertTriangle, Target } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { ValidationBadge } from '@/components/validation/ValidationBadge';
import { SocialActions } from '@/components/feed/SocialActions';
import { CommentSheet } from '@/components/feed/CommentSheet';
import { ShareSheet } from '@/components/feed/ShareSheet';
import { useState, useEffect } from 'react';
import { socialApi } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { BetWithCreator } from '@/types';

interface BetCardProps {
  bet: BetWithCreator;
  showRepostBanner?: boolean;
  reposterName?: string;
  showDistance?: boolean;
  distance?: number;
}

export function BetCard({ bet, showRepostBanner, reposterName, showDistance, distance }: BetCardProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [isReposted, setIsReposted] = useState(false);
  const [isReposting, setIsReposting] = useState(false);

  useEffect(() => {
    if (user) {
      socialApi.isReposted(bet.id, user.id).then(setIsReposted).catch(console.error);
    }
  }, [bet.id, user]);

  const handleRepost = async () => {
    if (!user || isReposting) return;
    
    setIsReposting(true);
    try {
      const result = await socialApi.toggleRepost(bet.id, user.id);
      setIsReposted(result.reposted);
      toast({
        title: result.reposted ? 'Reposted!' : 'Unreposted',
        description: result.reposted 
          ? 'Bet added to your profile' 
          : 'Bet removed from your profile',
      });
    } catch (error) {
      console.error('Failed to toggle repost:', error);
      toast({
        title: 'Error',
        description: 'Failed to repost bet. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsReposting(false);
    }
  };

  // Check if bet is in "past" state
  const isPastBet = ['closed_success', 'closed_failed_dispute', 'closed_failed_timeout', 'canceled'].includes(bet.status);

  // Get outcome information
  const getOutcomeInfo = () => {
    if (!isPastBet) return null;

    // Canceled/Refunded
    if (bet.status === 'canceled') {
      return {
        type: 'refunded',
        label: 'Refunded',
        icon: RefreshCw,
        color: 'bg-muted text-muted-foreground',
      };
    }

    // Disputed
    if (bet.status === 'closed_failed_dispute') {
      return {
        type: 'disputed',
        label: 'Disputed',
        icon: AlertTriangle,
        color: 'bg-warning/20 text-warning border-warning',
      };
    }

    // Failed/Timeout
    if (bet.status === 'closed_failed_timeout') {
      return {
        type: 'failed',
        label: 'Failed',
        icon: XCircle,
        color: 'bg-destructive/20 text-destructive border-destructive',
      };
    }

    // Resolved successfully - check if user won or lost
    if (bet.status === 'closed_success') {
      if (bet.my_participation && bet.winning_option_id) {
        const userWon = bet.my_participation.side_chosen === bet.winning_option_id;
        const payout = bet.my_participation.payout || 0;
        
        if (userWon) {
          return {
            type: 'won',
            label: 'Won',
            icon: Trophy,
            color: 'bg-secondary/20 text-secondary border-secondary',
            payout,
          };
        } else {
          return {
            type: 'lost',
            label: 'Lost',
            icon: XCircle,
            color: 'bg-destructive/20 text-destructive border-destructive',
          };
        }
      }

      // Resolved but user didn't participate
      if (bet.winning_option_id) {
        const winningOption = bet.options.find(opt => opt.id === bet.winning_option_id);
        return {
          type: 'resolved',
          label: 'Resolved',
          icon: Trophy,
          color: 'bg-primary/20 text-primary border-primary',
          winningOption: winningOption?.label,
        };
      }
    }

    return null;
  };

  const outcomeInfo = getOutcomeInfo();

  const getTimeStatus = () => {
    const now = new Date();
    const startTime = new Date(bet.start_time);
    const endTime = new Date(bet.end_time);

    if (bet.status === 'live') {
      if (now < startTime) {
        return {
          label: `Starts ${formatDistanceToNow(startTime, { addSuffix: true })}`,
          color: 'text-blue-400',
        };
      } else if (now < endTime) {
        return {
          label: `Ends ${formatDistanceToNow(endTime, { addSuffix: true })}`,
          color: 'text-primary',
        };
      }
    }

    if (bet.status.startsWith('ended_')) {
      return {
        label: 'Voting',
        color: 'text-yellow-400',
      };
    }

    if (bet.status.startsWith('closed_')) {
      return {
        label: 'Ended',
        color: 'text-muted-foreground',
      };
    }

    return {
      label: 'Draft',
      color: 'text-muted-foreground',
    };
  };

  const timeStatus = getTimeStatus();

  const getBetTypeIcon = () => {
    if (bet.type === 'flash') {
      return <Zap className="w-3 h-3" />;
    }
    return <Play className="w-3 h-3" />;
  };

  const getBetTypeLabel = () => {
    return bet.type === 'flash' ? 'Flash' : 'Play';
  };

  return (
    <>
      <GlassCard 
        className="overflow-hidden hover:border-primary/50 transition-colors cursor-pointer"
        onClick={() => navigate(`/bet/${bet.id}`)}
      >
        {showRepostBanner && reposterName && (
          <div className="bg-muted px-3 py-1.5 text-xs text-muted-foreground flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Reposted by @{reposterName}
          </div>
        )}

        <GlassCardContent className="p-4 space-y-3">
          {/* Header: Creator info */}
          <div className="flex items-center gap-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={bet.creator?.avatar_url} />
              <AvatarFallback>{bet.creator?.username?.[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-sm truncate">@{bet.creator?.username}</p>
                {bet.creator?.is_verified && (
                  <Badge variant="secondary" className="text-xs px-1 py-0">✓</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(bet.created_at), { addSuffix: true })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="flex items-center gap-1">
                {getBetTypeIcon()}
                {getBetTypeLabel()}
              </Badge>
              {bet.validation_enabled && bet.validation_status && (
                <ValidationBadge status={bet.validation_status} />
              )}
            </div>
          </div>

          {/* Outcome Banner - Shows for past bets */}
          {outcomeInfo && (
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${outcomeInfo.color}`}>
              <outcomeInfo.icon className="w-5 h-5" />
              <div className="flex-1">
                <p className="font-bold text-sm">{outcomeInfo.label}</p>
                {outcomeInfo.payout !== undefined && (
                  <p className="text-xs opacity-90">+{outcomeInfo.payout} BB</p>
                )}
                {outcomeInfo.winningOption && (
                  <p className="text-xs opacity-90">Winner: {outcomeInfo.winningOption}</p>
                )}
              </div>
            </div>
          )}

          {/* Video thumbnail or live badge */}
          {bet.thumbnail_url ? (
            <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
              <img 
                src={bet.thumbnail_url} 
                alt={bet.title}
                className="w-full h-full object-cover"
              />
              {bet.status === 'live' && (
                <div className="absolute top-2 left-2">
                  <Badge className="bg-red-500 text-white">
                    <span className="w-2 h-2 bg-white rounded-full mr-1 animate-pulse" />
                    LIVE
                  </Badge>
                </div>
              )}
            </div>
          ) : (
            <div className="aspect-video rounded-lg bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
              <div className="text-center">
                <Target className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                {bet.status === 'live' && (
                  <Badge className="bg-red-500 text-white">
                    <span className="w-2 h-2 bg-white rounded-full mr-1 animate-pulse" />
                    LIVE
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Title */}
          <h3 className="font-bold text-lg line-clamp-2">{bet.title}</h3>

          {/* Stats row */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              <span className="font-semibold text-primary">{bet.total_pot}</span>
              <span>BB</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{bet.participant_count}</span>
            </div>
            <div className={`flex items-center gap-1 ${timeStatus.color}`}>
              <Clock className="w-4 h-4" />
              <span>{timeStatus.label}</span>
            </div>
            {showDistance && distance !== undefined && (
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{distance.toFixed(1)} mi</span>
              </div>
            )}
          </div>

          {/* Social Actions - Bottom Left */}
          <SocialActions
            betId={bet.id}
            likeCount={bet.like_count || 0}
            commentCount={bet.comment_count || 0}
            onCommentClick={() => setShowComments(true)}
            onShareClick={() => setShowShare(true)}
            onRepostClick={handleRepost}
            isReposted={isReposted}
            isReposting={isReposting}
          />

          {/* Action button */}
          <Button 
            className="w-full"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/bet/${bet.id}`);
            }}
          >
            {isPastBet ? 'View Results' : bet.status === 'live' ? 'Join Bet' : bet.status.startsWith('ended_') ? 'Vote Now' : 'View Bet'}
          </Button>
        </GlassCardContent>
      </GlassCard>

      {/* Comment Sheet */}
      <CommentSheet
        open={showComments}
        onOpenChange={setShowComments}
        betId={bet.id}
        betTitle={bet.title}
      />

      {/* Share Sheet */}
      <ShareSheet
        open={showShare}
        onOpenChange={setShowShare}
        betId={bet.id}
        betTitle={bet.title}
      />
    </>
  );
}

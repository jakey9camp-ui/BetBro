import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Send, Repeat2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { socialApi } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface SocialActionsProps {
  betId: string;
  likeCount: number;
  commentCount: number;
  onCommentClick: () => void;
  onShareClick: () => void;
  onRepostClick: () => void;
  isReposted?: boolean;
  isReposting?: boolean;
  className?: string;
}

export function SocialActions({
  betId,
  likeCount: initialLikeCount,
  commentCount,
  onCommentClick,
  onShareClick,
  onRepostClick,
  isReposted = false,
  isReposting = false,
  className,
}: SocialActionsProps) {
  const { user } = useAuth();
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user) {
      socialApi.isLiked(betId, user.id).then(setIsLiked).catch(console.error);
    }
  }, [betId, user]);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || isLoading) return;

    setIsLoading(true);
    try {
      const result = await socialApi.toggleLike(betId, user.id);
      setIsLiked(result.liked);
      setLikeCount(prev => result.liked ? prev + 1 : Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to toggle like:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleComment = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCommentClick();
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    onShareClick();
  };

  const handleRepost = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRepostClick();
  };

  return (
    <div className={cn("flex items-center gap-4", className)}>
      {/* Like Button */}
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "flex items-center gap-1.5 px-2 h-8",
          isLiked && "text-primary"
        )}
        onClick={handleLike}
        disabled={isLoading}
      >
        <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
        {likeCount > 0 && (
          <span className="text-xs font-medium">{likeCount}</span>
        )}
      </Button>

      {/* Comment Button */}
      <Button
        variant="ghost"
        size="sm"
        className="flex items-center gap-1.5 px-2 h-8"
        onClick={handleComment}
      >
        <MessageCircle className="w-4 h-4" />
        {commentCount > 0 && (
          <span className="text-xs font-medium">{commentCount}</span>
        )}
      </Button>

      {/* Share Button */}
      <Button
        variant="ghost"
        size="sm"
        className="flex items-center gap-1.5 px-2 h-8"
        onClick={handleShare}
      >
        <Send className="w-4 h-4" />
      </Button>

      {/* Repost Button */}
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "flex items-center gap-1.5 px-2 h-8 ml-auto",
          isReposted && "text-secondary"
        )}
        onClick={handleRepost}
        disabled={isReposting}
      >
        <Repeat2 className={cn("w-4 h-4", isReposting && "animate-spin")} />
      </Button>
    </div>
  );
}

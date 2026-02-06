import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Copy, MessageCircle, Share2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ShareSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  betId: string;
  betTitle: string;
}

export function ShareSheet({ open, onOpenChange, betId, betTitle }: ShareSheetProps) {
  const { toast } = useToast();

  const shareUrl = `${window.location.origin}/bet/${betId}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    toast({
      title: 'Link copied!',
      description: 'Bet link copied to clipboard',
    });
    onOpenChange(false);
  };

  const handleShareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: betTitle,
          text: `Check out this bet: ${betTitle}`,
          url: shareUrl,
        });
        onOpenChange(false);
      } catch (error) {
        // User cancelled or error occurred
        console.error('Share failed:', error);
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-auto">
        <SheetHeader>
          <SheetTitle>Share Bet</SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-3">
          <Button
            variant="outline"
            className="w-full justify-start gap-3 h-14"
            onClick={handleCopyLink}
          >
            <Copy className="w-5 h-5" />
            <div className="text-left">
              <p className="font-semibold">Copy Link</p>
              <p className="text-xs text-muted-foreground">Share via any app</p>
            </div>
          </Button>

          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <Button
              variant="outline"
              className="w-full justify-start gap-3 h-14"
              onClick={handleShareNative}
            >
              <Share2 className="w-5 h-5" />
              <div className="text-left">
                <p className="font-semibold">Share</p>
                <p className="text-xs text-muted-foreground">Share to other apps</p>
              </div>
            </Button>
          )}

          <Button
            variant="outline"
            className="w-full justify-start gap-3 h-14"
            onClick={() => {
              // TODO: Implement DM functionality
              toast({
                title: 'Coming soon',
                description: 'Direct messaging will be available soon',
              });
            }}
          >
            <MessageCircle className="w-5 h-5" />
            <div className="text-left">
              <p className="font-semibold">Send to Friend</p>
              <p className="text-xs text-muted-foreground">Share via DM</p>
            </div>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

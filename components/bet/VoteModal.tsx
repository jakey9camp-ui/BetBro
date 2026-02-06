import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { storageApi } from '@/db/api';
import { Upload, X, Image as ImageIcon, Video, Clock, Users } from 'lucide-react';
import type { BetOption } from '@/types';

interface VoteModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (optionId: string, mediaUrl?: string, notes?: string) => Promise<void>;
  options: BetOption[];
  betId: string;
  userId: string;
  betTitle: string;
  voteCloseTime?: string;
  voteCount?: number;
  participantCount?: number;
}

export function VoteModal({ 
  open, 
  onClose, 
  onSubmit, 
  options, 
  betId, 
  userId, 
  betTitle,
  voteCloseTime,
  voteCount = 0,
  participantCount = 0
}: VoteModalProps) {
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const { toast } = useToast();

  // Countdown timer
  useEffect(() => {
    if (!voteCloseTime) return;

    const updateTimer = () => {
      const now = new Date().getTime();
      const closeTime = new Date(voteCloseTime).getTime();
      const diff = closeTime - now;

      if (diff <= 0) {
        setTimeRemaining('Voting closed');
        return;
      }

      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeRemaining(`${minutes}m ${seconds}s remaining`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [voteCloseTime]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: 'Error', description: 'File size must be less than 10MB', variant: 'destructive' });
        return;
      }

      // Validate file type
      const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
      if (!validTypes.includes(file.type)) {
        toast({ title: 'Error', description: 'Invalid file type. Please upload an image or video.', variant: 'destructive' });
        return;
      }

      setMediaFile(file);
      const url = URL.createObjectURL(file);
      setMediaPreview(url);
    }
  };

  const handleRemoveMedia = () => {
    setMediaFile(null);
    if (mediaPreview) {
      URL.revokeObjectURL(mediaPreview);
      setMediaPreview(null);
    }
  };

  const handleSubmit = async () => {
    if (!selectedOption) {
      toast({ title: 'Error', description: 'Please select an outcome', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      let mediaUrl: string | undefined;

      // Upload media if provided
      if (mediaFile) {
        setUploading(true);
        if (mediaFile.type.startsWith('image/')) {
          mediaUrl = await storageApi.uploadImage(userId, mediaFile);
        } else {
          mediaUrl = await storageApi.uploadVideo(userId, mediaFile);
        }
        setUploading(false);
      }

      await onSubmit(selectedOption, mediaUrl, notes.trim() || undefined);
      
      // Clean up
      handleRemoveMedia();
      setNotes('');
      setSelectedOption('');
      onClose();
      
      toast({ title: 'Success', description: 'Your vote has been submitted!' });
    } catch (error) {
      console.error('Failed to submit vote:', error);
      toast({ title: 'Error', description: 'Failed to submit vote', variant: 'destructive' });
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Vote on Bet Outcome</DialogTitle>
          <DialogDescription>
            "{betTitle}" - Select the outcome and optionally submit evidence
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Voting Progress */}
          <div className="p-4 bg-muted rounded-lg space-y-3">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                <span className="font-medium">Voting Progress</span>
              </div>
              <span className="text-muted-foreground">
                {voteCount}/{participantCount} voted
              </span>
            </div>
            <Progress value={(voteCount / Math.max(participantCount, 1)) * 100} className="h-2" />
            {voteCloseTime && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>{timeRemaining}</span>
              </div>
            )}
          </div>

          {/* Vote Options */}
          <div className="space-y-3">
            <Label>Select Outcome *</Label>
            <RadioGroup value={selectedOption} onValueChange={setSelectedOption}>
              {options.map((option) => (
                <div
                  key={option.id}
                  className="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer hover:bg-accent"
                >
                  <RadioGroupItem value={option.id} id={option.id} />
                  <Label htmlFor={option.id} className="flex-1 cursor-pointer font-medium">
                    {option.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Media Upload */}
          <div className="space-y-2">
            <Label>Evidence (Optional)</Label>
            {!mediaFile ? (
              <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer">
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="vote-media-upload"
                />
                <label htmlFor="vote-media-upload" className="cursor-pointer">
                  <Upload className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm font-medium mb-1">Upload evidence</p>
                  <p className="text-xs text-muted-foreground">Image or video (max 10MB)</p>
                </label>
              </div>
            ) : (
              <div className="relative border rounded-lg overflow-hidden">
                {mediaFile.type.startsWith('image/') ? (
                  <img src={mediaPreview!} alt="Preview" className="w-full h-48 object-cover" />
                ) : (
                  <video src={mediaPreview!} className="w-full h-48 object-cover" controls />
                )}
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                  onClick={handleRemoveMedia}
                >
                  <X className="w-4 h-4" />
                </Button>
                <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                  {mediaFile.type.startsWith('image/') ? (
                    <ImageIcon className="w-3 h-3" />
                  ) : (
                    <Video className="w-3 h-3" />
                  )}
                  {mediaFile.name}
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="vote-notes">Notes (Optional)</Label>
            <Textarea
              id="vote-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any additional notes or context..."
              rows={3}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground">{notes.length}/500</p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose} className="flex-1" disabled={submitting || uploading}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} className="flex-1" disabled={submitting || uploading || !selectedOption}>
              {uploading ? 'Uploading...' : submitting ? 'Submitting...' : 'Submit Vote'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

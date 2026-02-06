import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { storageApi } from '@/db/api';
import { Upload, X, Image as ImageIcon, Video } from 'lucide-react';

interface EndBetModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (mediaUrl?: string, notes?: string) => Promise<void>;
  betId: string;
  userId: string;
}

export function EndBetModal({ open, onClose, onSubmit, betId, userId }: EndBetModalProps) {
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const { toast } = useToast();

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

      await onSubmit(mediaUrl, notes.trim() || undefined);
      
      // Clean up
      handleRemoveMedia();
      setNotes('');
      onClose();
    } catch (error) {
      console.error('Failed to end bet:', error);
      toast({ title: 'Error', description: 'Failed to end bet', variant: 'destructive' });
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>End Bet</DialogTitle>
          <DialogDescription>
            You can optionally add media evidence and notes before ending this bet.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Media Upload */}
          <div className="space-y-2">
            <Label>Media Evidence (Optional)</Label>
            {!mediaFile ? (
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer">
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="media-upload"
                />
                <label htmlFor="media-upload" className="cursor-pointer">
                  <Upload className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-sm font-medium mb-1">Click to upload media</p>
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
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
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
            <Button onClick={handleSubmit} className="flex-1" disabled={submitting || uploading}>
              {uploading ? 'Uploading...' : submitting ? 'Ending Bet...' : 'End Bet'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

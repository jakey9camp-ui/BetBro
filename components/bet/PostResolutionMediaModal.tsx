import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { storageApi } from '@/db/api';
import { Upload, X, Image as ImageIcon, Video, Loader2 } from 'lucide-react';

interface PostResolutionMediaModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (mediaUrl: string) => Promise<void>;
  betId: string;
  userId: string;
  betTitle: string;
}

export function PostResolutionMediaModal({
  open,
  onClose,
  onSubmit,
  betId,
  userId,
  betTitle,
}: PostResolutionMediaModalProps) {
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 50MB for post-resolution media)
    if (file.size > 50 * 1024 * 1024) {
      toast({
        title: 'Error',
        description: 'File size must be less than 50MB',
        variant: 'destructive',
      });
      return;
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
    if (!validTypes.includes(file.type)) {
      toast({
        title: 'Error',
        description: 'Please upload an image (JPEG, PNG, GIF, WebP) or video (MP4, WebM)',
        variant: 'destructive',
      });
      return;
    }

    setMediaFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setMediaPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveMedia = () => {
    setMediaFile(null);
    setMediaPreview(null);
  };

  const handleSubmit = async () => {
    if (!mediaFile) {
      toast({
        title: 'Error',
        description: 'Please select a media file to upload',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    setUploading(true);

    try {
      // Upload media
      const mediaUrl = await storageApi.uploadBetMedia(mediaFile, betId, userId);

      // Submit
      await onSubmit(mediaUrl);

      // Clean up
      handleRemoveMedia();
      onClose();

      toast({
        title: 'Success',
        description: 'Post-resolution media uploaded successfully!',
      });
    } catch (error) {
      console.error('Failed to upload media:', error);
      toast({
        title: 'Error',
        description: 'Failed to upload media. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Highlights / Recap</DialogTitle>
          <DialogDescription>
            Upload media to share highlights or recap for "{betTitle}"
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Media Upload */}
          <div className="space-y-3">
            <Label>Upload Media (Image or Video)</Label>
            {!mediaPreview ? (
              <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary transition-colors">
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="post-media-upload"
                />
                <label htmlFor="post-media-upload" className="cursor-pointer">
                  <Upload className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-1">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Image or Video (max 50MB)
                  </p>
                </label>
              </div>
            ) : (
              <div className="relative border rounded-lg overflow-hidden">
                {mediaFile?.type.startsWith('video/') ? (
                  <div className="relative bg-black aspect-video">
                    <video src={mediaPreview} controls className="w-full h-full" />
                    <div className="absolute top-2 left-2 bg-black/70 px-2 py-1 rounded flex items-center gap-1">
                      <Video className="w-4 h-4 text-white" />
                      <span className="text-xs text-white">Video</span>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <img src={mediaPreview} alt="Preview" className="w-full" />
                    <div className="absolute top-2 left-2 bg-black/70 px-2 py-1 rounded flex items-center gap-1">
                      <ImageIcon className="w-4 h-4 text-white" />
                      <span className="text-xs text-white">Image</span>
                    </div>
                  </div>
                )}
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                  onClick={handleRemoveMedia}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-3 bg-muted rounded-lg text-sm text-muted-foreground">
            <p>
              Tip: This media will be displayed on the bet page as a highlight or recap of the
              outcome. Great for sharing memorable moments!
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose} className="flex-1" disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} className="flex-1" disabled={submitting || !mediaFile}>
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                'Upload Media'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

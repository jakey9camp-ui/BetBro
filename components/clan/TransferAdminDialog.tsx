import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { clansApi } from '@/db/api';
import type { ClanMember } from '@/types';

interface TransferAdminDialogProps {
  clanId: string;
  clanName: string;
  members: ClanMember[];
  currentAdminId: string;
  onTransfer: () => void;
}

export function TransferAdminDialog({
  clanId,
  clanName,
  members,
  currentAdminId,
  onTransfer,
}: TransferAdminDialogProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [confirmationText, setConfirmationText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTransfer = async () => {
    if (!selectedMemberId) {
      toast({
        title: 'No Member Selected',
        description: 'Please select a member to transfer admin role to',
        variant: 'destructive',
      });
      return;
    }

    if (confirmationText !== clanName) {
      toast({
        title: 'Confirmation Failed',
        description: 'Please type the clan name exactly to confirm',
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);
      const result = await clansApi.transferAdmin(clanId, currentAdminId, selectedMemberId);

      if (result.success) {
        toast({
          title: 'Admin Transferred',
          description: 'Admin role has been transferred successfully',
        });
        setOpen(false);
        setSelectedMemberId('');
        setConfirmationText('');
        onTransfer();
      } else {
        toast({
          title: 'Transfer Failed',
          description: result.error || 'Failed to transfer admin role',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Failed to transfer admin:', error);
      toast({
        title: 'Error',
        description: 'Failed to transfer admin role',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setSelectedMemberId('');
      setConfirmationText('');
    }
    setOpen(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="destructive">Transfer Admin Role</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer Admin Role</DialogTitle>
          <DialogDescription>
            Transfer the admin role to another member. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            You will become a regular member after transferring admin role.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="member">Select New Admin</Label>
            <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
              <SelectTrigger id="member">
                <SelectValue placeholder="Choose a member" />
              </SelectTrigger>
              <SelectContent>
                {members.map((member) => (
                  <SelectItem key={member.id} value={member.user_id}>
                    <div className="flex items-center gap-2">
                      {member.profile?.avatar_url && (
                        <img
                          src={member.profile.avatar_url}
                          alt={member.profile.username}
                          className="w-6 h-6 rounded-full"
                        />
                      )}
                      <span>{member.profile?.username}</span>
                      <span className="text-xs text-muted-foreground capitalize">
                        ({member.role})
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmation">
              Type <span className="font-bold">{clanName}</span> to confirm
            </Label>
            <Input
              id="confirmation"
              value={confirmationText}
              onChange={(e) => setConfirmationText(e.target.value)}
              placeholder="Type clan name"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleTransfer}
            disabled={loading || !selectedMemberId || confirmationText !== clanName}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Transferring...
              </>
            ) : (
              'Transfer Admin'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

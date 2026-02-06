import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { bribeApi, betTagApi } from '@/db/api';
import { DollarSign, Users, Loader2 } from 'lucide-react';
import type { Profile } from '@/types';

interface BribeSectionProps {
  betId: string;
  betOptions: Array<{ id: string; label: string }>;
  taggedUsers: Array<{ tagged_user_id: string; profiles: Profile }>;
  onUpdate?: () => void;
}

export function BribeSection({ betId, betOptions, taggedUsers, onUpdate }: BribeSectionProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [bribing, setBribing] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [bribeAmount, setBribeAmount] = useState<string>('');

  const handleBribe = async () => {
    if (!user || !selectedOption || !bribeAmount) {
      toast({ title: 'Error', description: 'Please select an option and enter an amount', variant: 'destructive' });
      return;
    }

    const amount = parseInt(bribeAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({ title: 'Error', description: 'Please enter a valid amount', variant: 'destructive' });
      return;
    }

    setBribing(true);
    try {
      await bribeApi.createBribe({
        bet_id: betId,
        briber_id: user.id,
        target_option_id: selectedOption,
        amount,
        tagged_users_only: true,
      });

      toast({ 
        title: 'Bribe placed', 
        description: `${amount} BroBucks offered to tagged users to vote for ${betOptions.find(o => o.id === selectedOption)?.label}` 
      });
      
      setSelectedOption('');
      setBribeAmount('');
      onUpdate?.();
    } catch (error) {
      console.error('Failed to place bribe:', error);
      toast({ title: 'Error', description: 'Failed to place bribe', variant: 'destructive' });
    } finally {
      setBribing(false);
    }
  };

  if (taggedUsers.length === 0) {
    return null;
  }

  return (
    <Card className="border-accent/50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-accent" />
          Bribe Tagged Users
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Tagged Users List */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Tagged Users ({taggedUsers.length})
          </Label>
          <div className="flex flex-wrap gap-2">
            {taggedUsers.map((tag) => (
              <Badge key={tag.tagged_user_id} variant="secondary" className="flex items-center gap-2">
                <Avatar className="w-4 h-4">
                  <AvatarImage src={tag.profiles.avatar_url} />
                  <AvatarFallback>{tag.profiles.username[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                {tag.profiles.username}
              </Badge>
            ))}
          </div>
        </div>

        {/* Bribe Form */}
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="bribe-option">Target Option</Label>
            <select
              id="bribe-option"
              className="w-full px-3 py-2 rounded-md border border-input bg-background"
              value={selectedOption}
              onChange={(e) => setSelectedOption(e.target.value)}
            >
              <option value="">Select an option...</option>
              {betOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bribe-amount">Bribe Amount (BroBucks)</Label>
            <Input
              id="bribe-amount"
              type="number"
              placeholder="Enter amount..."
              value={bribeAmount}
              onChange={(e) => setBribeAmount(e.target.value)}
              min="1"
            />
          </div>

          <Button
            className="w-full"
            onClick={handleBribe}
            disabled={bribing || !selectedOption || !bribeAmount}
          >
            {bribing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Placing Bribe...
              </>
            ) : (
              <>
                <DollarSign className="w-4 h-4 mr-2" />
                Place Bribe
              </>
            )}
          </Button>

          <p className="text-xs text-muted-foreground">
            Bribes are only visible to tagged users. If your chosen option loses, the bribe will be refunded.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

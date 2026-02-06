import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { punishmentApi } from '@/db/api';
import { CheckCircle, XCircle, Clock, AlertTriangle, Loader2 } from 'lucide-react';
import type { PunishmentWithVotes } from '@/types';

interface PunishmentSectionProps {
  punishment: PunishmentWithVotes;
  betId: string;
  isParticipant: boolean;
  isLoser?: boolean;
  onUpdate?: () => void;
}

export function PunishmentSection({ punishment, betId, isParticipant, isLoser, onUpdate }: PunishmentSectionProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [voting, setVoting] = useState(false);
  const [marking, setMarking] = useState(false);

  const totalFairnessVotes = punishment.fair_votes + punishment.not_fair_votes;
  const fairPercentage = totalFairnessVotes > 0 ? (punishment.fair_votes / totalFairnessVotes) * 100 : 0;

  const totalCompletionVotes = punishment.completed_votes + punishment.not_completed_votes;
  const completedPercentage = totalCompletionVotes > 0 ? (punishment.completed_votes / totalCompletionVotes) * 100 : 0;

  const handleFairnessVote = async (vote: 'fair' | 'not_fair') => {
    if (!user) return;
    
    setVoting(true);
    try {
      await punishmentApi.voteFairness(punishment.id, vote);
      toast({ title: 'Vote recorded', description: 'Your fairness vote has been recorded' });
      onUpdate?.();
    } catch (error) {
      console.error('Failed to vote:', error);
      toast({ title: 'Error', description: 'Failed to record vote', variant: 'destructive' });
    } finally {
      setVoting(false);
    }
  };

  const handleCompletionVote = async (vote: 'completed' | 'not_completed') => {
    if (!user) return;
    
    setVoting(true);
    try {
      await punishmentApi.voteCompletion(punishment.id, vote);
      toast({ title: 'Vote recorded', description: 'Your completion vote has been recorded' });
      onUpdate?.();
    } catch (error) {
      console.error('Failed to vote:', error);
      toast({ title: 'Error', description: 'Failed to record vote', variant: 'destructive' });
    } finally {
      setVoting(false);
    }
  };

  const handleMarkCompleted = async () => {
    if (!user) return;
    
    setMarking(true);
    try {
      await punishmentApi.markCompleted(punishment.id);
      await punishmentApi.startCompletionVote(punishment.id);
      toast({ 
        title: 'Marked as completed', 
        description: 'Community voting has started to verify completion' 
      });
      onUpdate?.();
    } catch (error) {
      console.error('Failed to mark completed:', error);
      toast({ title: 'Error', description: 'Failed to mark as completed', variant: 'destructive' });
    } finally {
      setMarking(false);
    }
  };

  const getStatusBadge = () => {
    switch (punishment.status) {
      case 'pending':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending Vote</Badge>;
      case 'active':
        return <Badge variant="default" className="bg-warning text-warning-foreground"><AlertTriangle className="w-3 h-3 mr-1" />Active</Badge>;
      case 'completed':
        return <Badge variant="default" className="bg-success text-white"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Failed</Badge>;
      case 'rejected':
        return <Badge variant="outline"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return null;
    }
  };

  const isFairnessVoteActive = punishment.fairness_vote_started_at && !punishment.fairness_vote_ended_at;
  const isCompletionVoteActive = punishment.completion_vote_started_at && !punishment.completion_vote_ended_at;

  return (
    <Card className="border-warning/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Punishment</CardTitle>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Punishment Details */}
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <p className="font-semibold mb-1">{punishment.punishment_text}</p>
            <p className="text-xs text-muted-foreground">
              Applies to: <span className="font-medium">{punishment.applies_to}</span>
              {punishment.due_time && (
                <> • Due: {new Date(punishment.due_time).toLocaleDateString()}</>
              )}
            </p>
          </AlertDescription>
        </Alert>

        {/* Fairness Vote Section */}
        {punishment.status === 'pending' && isFairnessVoteActive && isParticipant && (
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-semibold mb-2">Is this punishment fair?</h4>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="border-success text-success hover:bg-success hover:text-white"
                  onClick={() => handleFairnessVote('fair')}
                  disabled={voting}
                >
                  {voting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" />}
                  Fair
                </Button>
                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:bg-destructive hover:text-white"
                  onClick={() => handleFairnessVote('not_fair')}
                  disabled={voting}
                >
                  {voting ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />}
                  Not Fair
                </Button>
              </div>
            </div>

            {totalFairnessVotes > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Fair: {punishment.fair_votes}</span>
                  <span>Not Fair: {punishment.not_fair_votes}</span>
                </div>
                <Progress value={fairPercentage} className="h-2" />
              </div>
            )}
          </div>
        )}

        {/* Mark Completed Section */}
        {punishment.status === 'active' && isLoser && !punishment.marked_completed_at && (
          <Button
            className="w-full"
            onClick={handleMarkCompleted}
            disabled={marking}
          >
            {marking ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Marking...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Mark as Completed
              </>
            )}
          </Button>
        )}

        {/* Completion Vote Section */}
        {punishment.marked_completed_at && isCompletionVoteActive && isParticipant && (
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-semibold mb-2">Has the punishment been completed?</h4>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="border-success text-success hover:bg-success hover:text-white"
                  onClick={() => handleCompletionVote('completed')}
                  disabled={voting}
                >
                  {voting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" />}
                  Completed
                </Button>
                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:bg-destructive hover:text-white"
                  onClick={() => handleCompletionVote('not_completed')}
                  disabled={voting}
                >
                  {voting ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />}
                  Not Completed
                </Button>
              </div>
            </div>

            {totalCompletionVotes > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Completed: {punishment.completed_votes}</span>
                  <span>Not Completed: {punishment.not_completed_votes}</span>
                </div>
                <Progress value={completedPercentage} className="h-2" />
              </div>
            )}
          </div>
        )}

        {/* Status Messages */}
        {punishment.marked_completed_at && !isCompletionVoteActive && punishment.status === 'active' && (
          <Alert>
            <Clock className="h-4 w-4" />
            <AlertDescription>
              Marked as completed. Waiting for community verification.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

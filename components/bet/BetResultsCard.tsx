import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Clock, TrendingUp, TrendingDown } from 'lucide-react';
import type { Bet } from '@/types';

interface BetResultsCardProps {
  bet: Bet;
  myBroameterChange?: number;
}

export function BetResultsCard({ bet, myBroameterChange }: BetResultsCardProps) {
  const isClosed = bet.status.startsWith('closed_');
  
  if (!isClosed) return null;

  const getResolutionInfo = () => {
    switch (bet.resolution_type) {
      case 'consensus':
        return {
          icon: <CheckCircle2 className="w-6 h-6 text-secondary" />,
          title: 'Consensus Reached',
          description: 'All participants agreed on the outcome. Payouts have been distributed.',
          color: 'text-secondary',
          bgColor: 'bg-secondary/10',
          borderColor: 'border-secondary',
        };
      case 'dispute':
        return {
          icon: <XCircle className="w-6 h-6 text-destructive" />,
          title: 'Dispute — Money Returned',
          description: 'Participants disagreed on the outcome. All stakes have been refunded.',
          color: 'text-destructive',
          bgColor: 'bg-destructive/10',
          borderColor: 'border-destructive',
        };
      case 'timeout':
        return {
          icon: <Clock className="w-6 h-6 text-muted-foreground" />,
          title: 'Timed Out — Money Returned',
          description: 'Voting window expired without all votes. All stakes have been refunded.',
          color: 'text-muted-foreground',
          bgColor: 'bg-muted',
          borderColor: 'border-muted-foreground',
        };
      default:
        return null;
    }
  };

  const info = getResolutionInfo();
  if (!info) return null;

  return (
    <Card className={`${info.borderColor} border-2 ${info.bgColor}`}>
      <CardHeader>
        <div className="flex items-center gap-3">
          {info.icon}
          <div className="flex-1">
            <CardTitle className={`text-lg ${info.color}`}>{info.title}</CardTitle>
          </div>
          <Badge variant="outline" className={info.color}>
            {bet.status.replace('closed_', '').replace('_', ' ').toUpperCase()}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">{info.description}</p>
        
        {bet.winning_option_id && (
          <div className="p-3 bg-background rounded-lg border">
            <p className="text-xs text-muted-foreground mb-1">Winning Outcome</p>
            <p className="font-semibold">
              {bet.options.find(o => o.id === bet.winning_option_id)?.label || 'Unknown'}
            </p>
          </div>
        )}

        {myBroameterChange !== undefined && myBroameterChange !== 0 && (
          <div className="flex items-center gap-2 p-3 bg-background rounded-lg border">
            {myBroameterChange > 0 ? (
              <TrendingUp className="w-5 h-5 text-secondary" />
            ) : (
              <TrendingDown className="w-5 h-5 text-destructive" />
            )}
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Your Broameter Change</p>
              <p className={`font-semibold ${myBroameterChange > 0 ? 'text-secondary' : 'text-destructive'}`}>
                {myBroameterChange > 0 ? '+' : ''}{myBroameterChange} points
              </p>
            </div>
          </div>
        )}

        {bet.resolved_at && (
          <p className="text-xs text-muted-foreground">
            Resolved {new Date(bet.resolved_at).toLocaleString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

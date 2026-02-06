import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VoteData {
  user_id: string;
  vote_option_id: string;
}

interface ParticipantData {
  user_id: string;
  amount: number;
  side_chosen: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { betId } = await req.json();

    if (!betId) {
      throw new Error('betId is required');
    }

    // Get bet details
    const { data: bet, error: betError } = await supabaseClient
      .from('bets')
      .select('*')
      .eq('id', betId)
      .single();

    if (betError || !bet) {
      throw new Error('Bet not found');
    }

    // Only resolve bets in ended_pending_vote status
    if (bet.status !== 'ended_pending_vote') {
      throw new Error('Bet is not in voting status');
    }

    // Get all participants
    const { data: participants, error: participantsError } = await supabaseClient
      .from('bet_participations')
      .select('user_id, amount, side_chosen')
      .eq('bet_id', betId);

    if (participantsError) throw participantsError;

    const participantCount = participants?.length || 0;

    // Get all votes
    const { data: votes, error: votesError } = await supabaseClient
      .from('votes')
      .select('user_id, vote_option_id')
      .eq('bet_id', betId);

    if (votesError) throw votesError;

    const voteCount = votes?.length || 0;

    // Check if voting window has expired (1 hour)
    const voteCloseTime = new Date(bet.vote_close_time);
    const now = new Date();
    const isTimeout = now > voteCloseTime;

    // Check if all participants have voted
    const allVoted = voteCount === participantCount && participantCount > 0;

    // Determine if we should resolve now
    if (!allVoted && !isTimeout) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Voting still in progress',
          voteCount,
          participantCount,
          timeRemaining: Math.max(0, voteCloseTime.getTime() - now.getTime())
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // CASE C: Timeout with missing votes
    if (isTimeout && !allVoted) {
      await resolveTimeout(supabaseClient, betId, participants, votes);
      return new Response(
        JSON.stringify({ success: true, resolution: 'timeout' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check for consensus or disagreement
    const voteCounts: Record<string, number> = {};
    votes?.forEach((vote: VoteData) => {
      voteCounts[vote.vote_option_id] = (voteCounts[vote.vote_option_id] || 0) + 1;
    });

    const uniqueOutcomes = Object.keys(voteCounts);
    const isConsensus = uniqueOutcomes.length === 1;

    if (isConsensus) {
      // CASE A: Consensus - everyone agrees
      const winningOption = uniqueOutcomes[0];
      await resolveConsensus(supabaseClient, betId, bet, participants, winningOption);
      return new Response(
        JSON.stringify({ success: true, resolution: 'consensus', winningOption }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      // CASE B: Disagreement
      await resolveDisagreement(supabaseClient, betId, bet, participants, votes, voteCounts);
      return new Response(
        JSON.stringify({ success: true, resolution: 'dispute' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('Error resolving bet:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});

// CASE A: Consensus Resolution
async function resolveConsensus(
  supabase: any,
  betId: string,
  bet: any,
  participants: ParticipantData[],
  winningOption: string
) {
  // Calculate winners and losers
  const winners = participants.filter(p => p.side_chosen === winningOption);
  const losers = participants.filter(p => p.side_chosen !== winningOption);

  const totalWinningStakes = winners.reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);
  const totalLosingStakes = losers.reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

  // Process payouts
  const transactions = [];
  for (const winner of winners) {
    const stake = parseFloat(winner.amount.toString());
    const winnings = totalLosingStakes > 0 ? (stake / totalWinningStakes) * totalLosingStakes : 0;
    const payout = stake + winnings;

    // Credit winner's wallet
    await supabase.rpc('add_to_wallet', {
      user_id_param: winner.user_id,
      amount_param: payout
    });

    // Record transaction
    transactions.push({
      user_id: winner.user_id,
      bet_id: betId,
      type: 'payout',
      amount: payout,
      created_at: new Date().toISOString()
    });
  }

  if (transactions.length > 0) {
    await supabase.from('transactions').insert(transactions);
  }

  // Update Broameter scores
  // All participants: +1
  for (const participant of participants) {
    await supabase.rpc('update_broameter', {
      user_id_param: participant.user_id,
      change_param: 1
    });
  }

  // Creator: additional +4
  await supabase.rpc('update_broameter', {
    user_id_param: bet.creator_id,
    change_param: 4
  });

  // Update bet status
  await supabase
    .from('bets')
    .update({
      status: 'closed_success',
      resolution_type: 'consensus',
      resolved_at: new Date().toISOString(),
      winning_option_id: winningOption
    })
    .eq('id', betId);
}

// CASE B: Disagreement Resolution
async function resolveDisagreement(
  supabase: any,
  betId: string,
  bet: any,
  participants: ParticipantData[],
  votes: VoteData[],
  voteCounts: Record<string, number>
) {
  const participantCount = participants.length;

  // Find majority outcome
  let majorityOutcome = '';
  let maxVotes = 0;
  for (const [outcome, count] of Object.entries(voteCounts)) {
    if (count > maxVotes) {
      maxVotes = count;
      majorityOutcome = outcome;
    }
  }

  // Identify standout voters (only if N >= 4)
  const standoutVoters: string[] = [];
  if (participantCount >= 4) {
    votes?.forEach((vote: VoteData) => {
      if (vote.vote_option_id !== majorityOutcome) {
        standoutVoters.push(vote.user_id);
      }
    });
  }

  // Refund all participants
  for (const participant of participants) {
    const refundAmount = parseFloat(participant.amount.toString());
    
    await supabase.rpc('add_to_wallet', {
      user_id_param: participant.user_id,
      amount_param: refundAmount
    });

    await supabase.from('transactions').insert({
      user_id: participant.user_id,
      bet_id: betId,
      type: 'refund',
      amount: refundAmount,
      created_at: new Date().toISOString()
    });
  }

  // Apply Broameter penalties
  // All participants: -1
  for (const participant of participants) {
    let penalty = -1;

    // Standout voter: additional -3
    if (standoutVoters.includes(participant.user_id)) {
      penalty -= 3;
    }

    // Creator: additional -1
    if (participant.user_id === bet.creator_id) {
      penalty -= 1;
    }

    await supabase.rpc('update_broameter', {
      user_id_param: participant.user_id,
      change_param: penalty
    });
  }

  // Update bet status
  await supabase
    .from('bets')
    .update({
      status: 'closed_failed_dispute',
      resolution_type: 'dispute',
      resolved_at: new Date().toISOString()
    })
    .eq('id', betId);
}

// CASE C: Timeout Resolution
async function resolveTimeout(
  supabase: any,
  betId: string,
  participants: ParticipantData[],
  votes: VoteData[]
) {
  // Get bet creator
  const { data: bet } = await supabase
    .from('bets')
    .select('creator_id')
    .eq('id', betId)
    .single();

  // Identify who voted and who didn't
  const votedUserIds = new Set(votes?.map((v: VoteData) => v.user_id) || []);

  // Refund all participants
  for (const participant of participants) {
    const refundAmount = parseFloat(participant.amount.toString());
    
    await supabase.rpc('add_to_wallet', {
      user_id_param: participant.user_id,
      amount_param: refundAmount
    });

    await supabase.from('transactions').insert({
      user_id: participant.user_id,
      bet_id: betId,
      type: 'refund',
      amount: refundAmount,
      created_at: new Date().toISOString()
    });
  }

  // Apply Broameter penalties
  for (const participant of participants) {
    let penalty = -1; // All participants: -1

    // Late voters (didn't vote): additional -1
    if (!votedUserIds.has(participant.user_id)) {
      penalty -= 1;
    }

    // Creator: additional -1
    if (participant.user_id === bet?.creator_id) {
      penalty -= 1;
    }

    await supabase.rpc('update_broameter', {
      user_id_param: participant.user_id,
      change_param: penalty
    });
  }

  // Update bet status
  await supabase
    .from('bets')
    .update({
      status: 'closed_failed_timeout',
      resolution_type: 'timeout',
      resolved_at: new Date().toISOString()
    })
    .eq('id', betId);
}

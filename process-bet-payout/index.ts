import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PayoutRequest {
  betId: string;
  winningOptionId: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { betId, winningOptionId }: PayoutRequest = await req.json();

    if (!betId || !winningOptionId) {
      return new Response(
        JSON.stringify({ error: 'Missing betId or winningOptionId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get bet details
    const { data: bet, error: betError } = await supabase
      .from('bets')
      .select('*')
      .eq('id', betId)
      .single();

    if (betError || !bet) {
      return new Response(
        JSON.stringify({ error: 'Bet not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get all participations
    const { data: participations, error: participationsError } = await supabase
      .from('bet_participations')
      .select('*')
      .eq('bet_id', betId);

    if (participationsError) {
      throw participationsError;
    }

    // Calculate payouts
    const winners = participations.filter((p) => p.side_chosen === winningOptionId);
    const losers = participations.filter((p) => p.side_chosen !== winningOptionId);

    const totalWinningStakes = winners.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    const totalLosingStakes = losers.reduce((sum, p) => sum + parseFloat(p.amount), 0);

    // Process payouts for winners
    for (const winner of winners) {
      const stake = parseFloat(winner.amount);
      const payout = stake + (stake / totalWinningStakes) * totalLosingStakes;

      // Update participation with payout
      await supabase
        .from('bet_participations')
        .update({ payout })
        .eq('id', winner.id);

      // Get current wallet balance
      const { data: wallet } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', winner.user_id)
        .single();

      if (wallet) {
        const newBalance = parseFloat(wallet.bro_bucks_balance) + payout;
        const newTotalMoved = parseFloat(wallet.total_money_moved) + payout;

        // Update wallet
        await supabase
          .from('wallets')
          .update({
            bro_bucks_balance: newBalance,
            total_money_moved: newTotalMoved,
          })
          .eq('user_id', winner.user_id);

        // Create transaction record
        await supabase.from('transactions').insert({
          user_id: winner.user_id,
          bet_id: betId,
          type: 'payout',
          amount: payout,
          balance_after: newBalance,
        });

        // Create notification
        await supabase.from('notifications').insert({
          user_id: winner.user_id,
          type: 'payout',
          title: 'You Won! 🎉',
          message: `You won ${payout.toFixed(0)} BroBucks from "${bet.title}"`,
          data: { betId, payout },
        });
      }
    }

    // Process refunds for losers (they already lost their stake, just notify)
    for (const loser of losers) {
      await supabase.from('notifications').insert({
        user_id: loser.user_id,
        type: 'bet_update',
        title: 'Bet Resolved',
        message: `"${bet.title}" has been resolved. Better luck next time!`,
        data: { betId },
      });
    }

    // Update bet status
    await supabase
      .from('bets')
      .update({
        status: 'resolved',
        winning_option_id: winningOptionId,
      })
      .eq('id', betId);

    // Update Bro Meter for participants (+1 for participants, +4 for creator)
    for (const participant of participations) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('bro_meter')
        .eq('id', participant.user_id)
        .single();

      if (profile) {
        const newBroMeter = Math.min(1000, profile.bro_meter + 1);
        await supabase
          .from('profiles')
          .update({ bro_meter: newBroMeter })
          .eq('id', participant.user_id);
      }
    }

    // Update creator's Bro Meter
    const { data: creatorProfile } = await supabase
      .from('profiles')
      .select('bro_meter')
      .eq('id', bet.creator_id)
      .single();

    if (creatorProfile) {
      const newBroMeter = Math.min(1000, creatorProfile.bro_meter + 4);
      await supabase
        .from('profiles')
        .update({ bro_meter: newBroMeter })
        .eq('id', bet.creator_id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        winners: winners.length,
        totalPayout: winners.reduce((sum, w) => {
          const stake = parseFloat(w.amount);
          return sum + stake + (stake / totalWinningStakes) * totalLosingStakes;
        }, 0),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error processing payout:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

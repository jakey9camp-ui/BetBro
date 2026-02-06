import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface StakeBetRequest {
  betId: string;
  userId: string;
  sideChosen: string;
  amount: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { betId, userId, sideChosen, amount }: StakeBetRequest = await req.json();

    if (!betId || !userId || !sideChosen || !amount || amount <= 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid request parameters' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user's wallet
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (walletError || !wallet) {
      return new Response(
        JSON.stringify({ error: 'Wallet not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user has enough balance
    if (parseFloat(wallet.bro_bucks_balance) < amount) {
      return new Response(
        JSON.stringify({ error: 'Insufficient balance' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if bet is still live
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

    if (bet.status !== 'live') {
      return new Response(
        JSON.stringify({ error: 'Bet is not accepting stakes' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user already participated
    const { data: existingParticipation } = await supabase
      .from('bet_participations')
      .select('*')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .single();

    if (existingParticipation) {
      return new Response(
        JSON.stringify({ error: 'You have already joined this bet' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Deduct from wallet
    const newBalance = parseFloat(wallet.bro_bucks_balance) - amount;
    const newTotalMoved = parseFloat(wallet.total_money_moved) + amount;

    await supabase
      .from('wallets')
      .update({
        bro_bucks_balance: newBalance,
        total_money_moved: newTotalMoved,
      })
      .eq('user_id', userId);

    // Create transaction record
    await supabase.from('transactions').insert({
      user_id: userId,
      bet_id: betId,
      type: 'stake',
      amount: -amount,
      balance_after: newBalance,
    });

    // Create participation record
    const { data: participation, error: participationError } = await supabase
      .from('bet_participations')
      .insert({
        bet_id: betId,
        user_id: userId,
        side_chosen: sideChosen,
        amount,
      })
      .select()
      .single();

    if (participationError) {
      // Rollback wallet changes
      await supabase
        .from('wallets')
        .update({
          bro_bucks_balance: wallet.bro_bucks_balance,
          total_money_moved: wallet.total_money_moved,
        })
        .eq('user_id', userId);

      throw participationError;
    }

    // Update bet totals
    const newTotalPot = parseFloat(bet.total_pot) + amount;
    const newParticipantCount = bet.participant_count + 1;

    await supabase
      .from('bets')
      .update({
        total_pot: newTotalPot,
        participant_count: newParticipantCount,
      })
      .eq('id', betId);

    // Create notification for bet creator
    await supabase.from('notifications').insert({
      user_id: bet.creator_id,
      type: 'bet_update',
      title: 'New Participant!',
      message: `Someone joined your bet "${bet.title}" with ${amount} BroBucks`,
      data: { betId, amount },
    });

    return new Response(
      JSON.stringify({
        success: true,
        participation,
        newBalance,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error staking bet:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

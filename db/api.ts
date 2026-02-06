import { supabase } from './supabase';
import type {
  Profile,
  Bet,
  BetWithCreator,
  BetParticipation,
  Wallet,
  Transaction,
  Vote,
  Evidence,
  Achievement,
  UserAchievement,
  Follow,
  Message,
  Notification,
  Interest,
  BetInteraction,
  Clan,
  Deal,
  BetLike,
  BetComment,
  BetRepost,
} from '@/types';

// Profile API
export const profileApi = {
  getProfile: async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data as Profile | null;
  },

  getProfileByUsername: async (username: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', username)
      .maybeSingle();
    if (error) throw error;
    return data as Profile | null;
  },

  updateProfile: async (userId: string, updates: Partial<Profile>) => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as Profile;
  },

  searchProfiles: async (query: string, limit = 20) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .ilike('username', `%${query}%`)
      .eq('is_public', true)
      .order('broameter_score', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data || []) as Profile[];
  },
};

// Bet API
export const betApi = {
  getBets: async (filters?: {
    status?: string;
    type?: string;
    limit?: number;
    offset?: number;
  }) => {
    let query = supabase
      .from('bets')
      .select('*, creator:profiles!bets_creator_id_fkey(*)')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.type) {
      query = query.eq('type', filters.type);
    }
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }
    if (filters?.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 20) - 1);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as BetWithCreator[];
  },

  getBet: async (betId: string) => {
    const { data, error } = await supabase
      .from('bets')
      .select('*, creator:profiles!bets_creator_id_fkey(*)')
      .eq('id', betId)
      .maybeSingle();
    if (error) throw error;
    return data as BetWithCreator | null;
  },

  createBet: async (bet: Partial<Bet>) => {
    const { data, error } = await supabase
      .from('bets')
      .insert(bet)
      .select()
          .maybeSingle();
    if (error) throw error;
    return data as Bet;
  },

  updateBet: async (betId: string, updates: Partial<Bet>) => {
    const { data, error } = await supabase
      .from('bets')
      .update(updates)
      .eq('id', betId)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as Bet;
  },

  endBet: async (betId: string, creatorMediaUrl?: string, creatorNotes?: string) => {
    const now = new Date();
    const voteCloseTime = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now

    const updates: any = {
      status: 'ended_pending_vote',
      actual_end_time: now.toISOString(),
      vote_close_time: voteCloseTime.toISOString(),
    };
    
    if (creatorMediaUrl) {
      updates.creator_media_url = creatorMediaUrl;
    }
    
    if (creatorNotes) {
      updates.creator_notes = creatorNotes;
    }

    const { error } = await (supabase as any)
      .from('bets')
      .update(updates)
      .eq('id', betId);
    if (error) throw error;
  },

  deleteBet: async (betId: string) => {
    const { error } = await supabase.from('bets').delete().eq('id', betId);
    if (error) throw error;
  },

  uploadPostResolutionMedia: async (betId: string, mediaUrl: string) => {
    const { error } = await supabase
      .from('bets')
      .update({
        post_resolution_media_url: mediaUrl,
        post_resolution_media_uploaded_at: new Date().toISOString(),
      })
      .eq('id', betId);
    if (error) throw error;
  },

  canUploadPostResolutionMedia: (bet: any): boolean => {
    // Must be closed
    if (!bet.status.startsWith('closed_')) return false;
    
    // Must have resolved_at timestamp
    if (!bet.resolved_at) return false;
    
    // Must be at least 3 days after resolution
    const resolvedDate = new Date(bet.resolved_at);
    const threeDaysLater = new Date(resolvedDate.getTime() + 3 * 24 * 60 * 60 * 1000);
    const now = new Date();
    
    return now >= threeDaysLater;
  },

  getMyBets: async (userId: string) => {
    const { data, error } = await supabase
      .from('bets')
      .select('*, creator:profiles!bets_creator_id_fkey(*)')
      .eq('creator_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as BetWithCreator[];
  },

  resolveBet: async (betId: string) => {
    const { data, error } = await supabase.functions.invoke('resolve-bet', {
      body: { betId },
    });

    if (error) {
      const errorText = await error.context?.text?.();
      throw new Error(errorText || error.message);
    }

    return data;
  },

  checkAndResolveBet: async (betId: string) => {
    // This will be called after each vote to check if bet should be resolved
    try {
      const result = await betApi.resolveBet(betId);
      return result;
    } catch (error) {
      console.error('Failed to resolve bet:', error);
      return null;
    }
  },

  createPunishment: async (data: {
    bet_id: string;
    punishment_text: string;
    applies_to: 'loser' | 'winner' | 'all';
    due_time?: string;
  }) => {
    return punishmentApi.createPunishment(data);
  },

  tagUserInBet: async (betId: string, userId: string) => {
    return betTagApi.tagUserInBet(betId, userId);
  },
};

// Bet Participation API
export const participationApi = {
  joinBet: async (participation: Partial<BetParticipation>) => {
    // Use Edge Function for secure transaction handling
    const { data, error } = await supabase.functions.invoke('stake-bet', {
      body: {
        betId: participation.bet_id,
        userId: participation.user_id,
        sideChosen: participation.side_chosen,
        amount: participation.amount,
      },
    });

    if (error) {
      const errorText = await error.context?.text?.();
      throw new Error(errorText || error.message);
    }

    return data.participation as BetParticipation;
  },

  getParticipations: async (betId: string) => {
    const { data, error } = await supabase
      .from('bet_participations')
      .select('*, user:profiles!bet_participations_user_id_fkey(*)')
      .eq('bet_id', betId)
      .order('joined_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  getMyParticipation: async (betId: string, userId: string) => {
    const { data, error } = await supabase
      .from('bet_participations')
      .select('*')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data as BetParticipation | null;
  },

  getMyParticipations: async (userId: string) => {
    const { data, error } = await supabase
      .from('bet_participations')
      .select('*, bet:bets!bet_participations_bet_id_fkey(*, creator:profiles!bets_creator_id_fkey(*))')
      .eq('user_id', userId)
      .order('joined_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
};

// Wallet API
export const walletApi = {
  getWallet: async (userId: string) => {
    const { data, error } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data as Wallet | null;
  },

  getTransactions: async (userId: string, limit = 50) => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data || []) as Transaction[];
  },
};

// Vote API
export const voteApi = {
  submitVote: async (vote: Partial<Vote>) => {
    const { data, error } = await supabase
      .from('votes')
      .insert(vote)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as Vote;
  },

  submitVoteWithEvidence: async (
    betId: string,
    userId: string,
    optionId: string,
    mediaUrl?: string,
    notes?: string
  ) => {
    // Submit vote
    const vote = await voteApi.submitVote({
      bet_id: betId,
      user_id: userId,
      vote_option_id: optionId,
      voted_at: new Date().toISOString(),
      is_late: false,
    });

    // Submit evidence if media provided
    if (mediaUrl) {
      await evidenceApi.submitEvidence({
        bet_id: betId,
        uploader_id: userId,
        media_url: mediaUrl,
        notes: notes || undefined,
        uploaded_at: new Date().toISOString(),
      });
    }

    // Check if bet should be resolved (all voted or timeout)
    setTimeout(() => {
      betApi.checkAndResolveBet(betId);
    }, 1000);

    return vote;
  },

  getVotes: async (betId: string) => {
    const { data, error } = await supabase
      .from('votes')
      .select('*')
      .eq('bet_id', betId);
    if (error) throw error;
    return (data || []) as Vote[];
  },

  getMyVote: async (betId: string, userId: string) => {
    const { data, error } = await supabase
      .from('votes')
      .select('*')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data as Vote | null;
  },
};

// Evidence API
export const evidenceApi = {
  submitEvidence: async (evidence: Partial<Evidence>) => {
    const { data, error } = await supabase
      .from('evidence')
      .insert(evidence)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as Evidence;
  },

  getEvidence: async (betId: string) => {
    const { data, error } = await supabase
      .from('evidence')
      .select('*, uploader:profiles!evidence_uploader_id_fkey(*)')
      .eq('bet_id', betId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
};

// Achievement API
export const achievementApi = {
  getAchievements: async () => {
    const { data, error } = await supabase
      .from('achievements')
      .select('*')
      .order('trophy_value', { ascending: false });
    if (error) throw error;
    return (data || []) as Achievement[];
  },

  getUserAchievements: async (userId: string) => {
    const { data, error } = await supabase
      .from('user_achievements')
      .select('*, achievement:achievements!user_achievements_achievement_id_fkey(*)')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
};

// Follow API
export const followApi = {
  follow: async (followerId: string, followingId: string) => {
    const { data, error } = await supabase
      .from('follows')
      .insert({ follower_id: followerId, following_id: followingId })
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as Follow;
  },

  unfollow: async (followerId: string, followingId: string) => {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', followingId);
    if (error) throw error;
  },

  getFollowers: async (userId: string) => {
    const { data, error } = await supabase
      .from('follows')
      .select('*, follower:profiles!follows_follower_id_fkey(*)')
      .eq('following_id', userId);
    if (error) throw error;
    return data || [];
  },

  getFollowing: async (userId: string) => {
    const { data, error } = await supabase
      .from('follows')
      .select('*, following:profiles!follows_following_id_fkey(*)')
      .eq('follower_id', userId);
    if (error) throw error;
    return data || [];
  },

  isFollowing: async (followerId: string, followingId: string) => {
    const { data, error } = await supabase
      .from('follows')
      .select('id')
      .eq('follower_id', followerId)
      .eq('following_id', followingId)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  },
};

// Message API
export const messageApi = {
  sendMessage: async (message: Partial<Message>) => {
    const { data, error } = await supabase
      .from('messages')
      .insert(message)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as Message;
  },

  getConversation: async (userId1: string, userId2: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`and(sender_id.eq.${userId1},receiver_id.eq.${userId2}),and(sender_id.eq.${userId2},receiver_id.eq.${userId1})`)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data || []) as Message[];
  },

  getConversations: async (userId: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*, sender:profiles!messages_sender_id_fkey(*), receiver:profiles!messages_receiver_id_fkey(*)')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  markAsRead: async (messageId: string) => {
    const { error } = await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('id', messageId);
    if (error) throw error;
  },
};

// Notification API
export const notificationApi = {
  getNotifications: async (userId: string, limit = 50) => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data || []) as Notification[];
  },

  getUnreadNotifications: async (userId: string) => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .eq('is_read', false)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as Notification[];
  },

  markAsRead: async (notificationId: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);
    if (error) throw error;
  },

  markAllAsRead: async (userId: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    if (error) throw error;
  },
};

// Interest API
export const interestApi = {
  getInterests: async () => {
    const { data, error } = await supabase
      .from('interests')
      .select('*')
      .order('name');
    if (error) throw error;
    return (data || []) as Interest[];
  },

  getUserInterests: async (userId: string) => {
    const { data, error } = await supabase
      .from('user_interests')
      .select('*, interest:interests!user_interests_interest_id_fkey(*)')
      .eq('user_id', userId);
    if (error) throw error;
    return data || [];
  },

  addUserInterest: async (userId: string, interestId: string) => {
    const { error } = await supabase
      .from('user_interests')
      .insert({ user_id: userId, interest_id: interestId });
    if (error) throw error;
  },

  removeUserInterest: async (userId: string, interestId: string) => {
    const { error } = await supabase
      .from('user_interests')
      .delete()
      .eq('user_id', userId)
      .eq('interest_id', interestId);
    if (error) throw error;
  },
};

// Bet Interaction API
export const interactionApi = {
  addInteraction: async (interaction: Partial<BetInteraction>) => {
    const { data, error } = await supabase
      .from('bet_interactions')
      .insert(interaction)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as BetInteraction;
  },

  removeInteraction: async (betId: string, userId: string, type: string) => {
    const { error } = await supabase
      .from('bet_interactions')
      .delete()
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .eq('type', type);
    if (error) throw error;
  },

  getInteractions: async (betId: string) => {
    const { data, error } = await supabase
      .from('bet_interactions')
      .select('*')
      .eq('bet_id', betId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as BetInteraction[];
  },

  hasUserLiked: async (betId: string, userId: string) => {
    const { data, error } = await supabase
      .from('bet_interactions')
      .select('id')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .eq('type', 'like')
      .maybeSingle();
    if (error) throw error;
    return !!data;
  },
};

// Clan API
export const clanApi = {
  getClans: async () => {
    const { data, error } = await supabase
      .from('clans')
      .select('*')
      .order('trophy_total', { ascending: false });
    if (error) throw error;
    return (data || []) as Clan[];
  },

  getClan: async (clanId: string) => {
    const { data, error } = await supabase
      .from('clans')
      .select('*')
      .eq('id', clanId)
      .maybeSingle();
    if (error) throw error;
    return data as Clan | null;
  },

  getClanMembers: async (clanId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('clan_id', clanId)
      .order('broameter_score', { ascending: false });
    if (error) throw error;
    return (data || []) as Profile[];
  },

  joinClan: async (userId: string, clanId: string) => {
    const { error } = await supabase
      .from('profiles')
      .update({ clan_id: clanId })
      .eq('id', userId);
    if (error) throw error;
  },

  leaveClan: async (userId: string, clanId: string) => {
    const { error } = await supabase
      .from('profiles')
      .update({ clan_id: null })
      .eq('id', userId)
      .eq('clan_id', clanId);
    if (error) throw error;
  },
};

// Storage API
export const storageApi = {
  uploadVideo: async (userId: string, file: File) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;
    const { data, error } = await supabase.storage
      .from('app-9blw7gu5z4sh_videos')
      .upload(fileName, file);
    if (error) throw error;
    const { data: { publicUrl } } = supabase.storage
      .from('app-9blw7gu5z4sh_videos')
      .getPublicUrl(fileName);
    return publicUrl;
  },

  uploadImage: async (userId: string, file: File) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;
    const { data, error } = await supabase.storage
      .from('app-9blw7gu5z4sh_images')
      .upload(fileName, file);
    if (error) throw error;
    const { data: { publicUrl } } = supabase.storage
      .from('app-9blw7gu5z4sh_images')
      .getPublicUrl(fileName);
    return publicUrl;
  },

  uploadBetMedia: async (file: File, betId: string, userId: string) => {
    const isVideo = file.type.startsWith('video/');
    const bucket = isVideo ? 'app-9blw7gu5z4sh_videos' : 'app-9blw7gu5z4sh_images';
    const fileExt = file.name.split('.').pop();
    const fileName = `bets/${betId}/${userId}_${Date.now()}.${fileExt}`;
    
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file);
    
    if (error) throw error;
    
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);
    
    return publicUrl;
  },
};

// Deal API
export const dealApi = {
  getDeals: async (filters?: { category?: string; minBroMeter?: number }) => {
    let query = supabase
      .from('deals')
      .select('*')
      .eq('is_active', true)
      .order('min_broameter_score', { ascending: true });

    if (filters?.category) {
      query = query.eq('category', filters.category);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as Deal[];
  },

  getDeal: async (dealId: string) => {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .eq('id', dealId)
      .maybeSingle();
    if (error) throw error;
    return data as Deal | null;
  },

  redeemDeal: async (dealId: string, userId: string) => {
    // Check if user has enough Bro Meter
    const { data: profile } = await supabase
      .from('profiles')
      .select('broameter_score')
      .eq('id', userId)
      .maybeSingle();

    const { data: deal } = await supabase
      .from('deals')
      .select('*')
      .eq('id', dealId)
      .maybeSingle();

    if (!profile || !deal) {
      throw new Error('Profile or deal not found');
    }

    if (profile.broameter_score < deal.min_broameter_score) {
      throw new Error(`Requires Bro Meter ${deal.min_broameter_score} or higher`);
    }

    // Check if already redeemed
    const { data: existing } = await supabase
      .from('deal_redemptions')
      .select('*')
      .eq('deal_id', dealId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      throw new Error('You have already redeemed this deal');
    }

    // Create redemption
    const redemptionCode = `BB-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    
    const { data, error } = await supabase
      .from('deal_redemptions')
      .insert({
        deal_id: dealId,
        user_id: userId,
        redemption_code: redemptionCode,
        status: 'active',
      })
      .select()
      .maybeSingle();

    if (error) throw error;

    // Update deal redemption count
    await supabase
      .from('deals')
      .update({ times_redeemed: deal.times_redeemed + 1 })
      .eq('id', dealId);

    // Create notification
    await supabase.from('notifications').insert({
      user_id: userId,
      type: 'deal_redeemed',
      title: 'Deal Redeemed',
      message: `You've redeemed "${deal.title}". Check your inbox for details.`,
      data: { dealId, redemptionCode },
    });

    return data;
  },

  getUserRedemptions: async (userId: string) => {
    const { data, error } = await supabase
      .from('deal_redemptions')
      .select('*, deal:deals!deal_redemptions_deal_id_fkey(*)')
      .eq('user_id', userId)
      .order('redeemed_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
};

// Repost API
export const repostApi = {
  repostBet: async (betId: string, userId: string) => {
    const { data, error } = await supabase
      .from('bet_reposts')
      .insert({ bet_id: betId, user_id: userId })
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  unrepostBet: async (betId: string, userId: string) => {
    const { error } = await supabase
      .from('bet_reposts')
      .delete()
      .eq('bet_id', betId)
      .eq('user_id', userId);
    if (error) throw error;
  },

  getUserReposts: async (userId: string) => {
    const { data, error } = await supabase
      .from('bet_reposts')
      .select('*, bet:bets!bet_reposts_bet_id_fkey(*, creator:profiles!bets_creator_id_fkey(*))')
      .eq('user_id', userId)
      .order('reposted_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  checkRepost: async (betId: string, userId: string) => {
    const { data, error } = await supabase
      .from('bet_reposts')
      .select('*')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  },
};

// Tag API
export const tagApi = {
  tagUser: async (betId: string, taggedUserId: string, taggedByUserId: string) => {
    const { data, error } = await supabase
      .from('bet_tags')
      .insert({
        bet_id: betId,
        tagged_user_id: taggedUserId,
        tagged_by_user_id: taggedByUserId,
      })
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  getUserTaggedBets: async (userId: string) => {
    const { data, error } = await supabase
      .from('bet_tags')
      .select('*, bet:bets!bet_tags_bet_id_fkey(*, creator:profiles!bets_creator_id_fkey(*))')
      .eq('tagged_user_id', userId)
      .eq('hidden_by_user', false)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  hideTag: async (tagId: string) => {
    const { error } = await supabase
      .from('bet_tags')
      .update({ hidden_by_user: true })
      .eq('id', tagId);
    if (error) throw error;
  },
};

// Trophy API
export const trophyApi = {
  getActiveSeason: async () => {
    const { data, error } = await supabase
      .from('seasons')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  awardTrophy: async (
    userId: string,
    betId: string,
    type: 'roller' | 'sharp',
    trophiesEarned: number,
    betAmount?: number,
    oddsPercentage?: number
  ) => {
    const season = await trophyApi.getActiveSeason();
    if (!season) throw new Error('No active season');

    const { data, error } = await supabase
      .from('trophy_events')
      .insert({
        user_id: userId,
        bet_id: betId,
        season_id: season.id,
        type,
        trophies_earned: trophiesEarned,
        bet_amount: betAmount,
        odds_percentage: oddsPercentage,
      })
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  getUserTrophies: async (userId: string, seasonId?: string) => {
    let query = supabase
      .from('trophy_events')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (seasonId) {
      query = query.eq('season_id', seasonId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  calculateRollerTrophies: (betAmount: number): number => {
    if (betAmount >= 100) return 12;
    if (betAmount >= 50) return 8;
    if (betAmount >= 25) return 5;
    if (betAmount >= 10) return 3;
    return 1;
  },

  calculateSharpTrophies: (oddsPercentage: number): number => {
    if (oddsPercentage <= 1) return 15;
    if (oddsPercentage <= 2) return 12;
    if (oddsPercentage <= 5) return 8;
    if (oddsPercentage <= 10) return 5;
    if (oddsPercentage <= 20) return 3;
    return 1;
  },
};

// Feed API
export const feedApi = {
  // Live feed: events happening now or soon
  getLiveFeed: async (limit = 20, cursor?: string) => {
    const now = new Date().toISOString();
    let query = supabase
      .from('bets')
      .select('*, creator:profiles!bets_creator_id_fkey(*), event:events(*)')
      .eq('status', 'live')
      .lte('start_time', now)
      .order('start_time', { ascending: true })
      .limit(limit);

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as BetWithCreator[];
  },

  // Friends feed: bets from followed users + reposts
  getFriendsFeed: async (userId: string, filter: 'all' | 'posted' | 'reposts' | 'clan', limit = 20, cursor?: string) => {
    // Get user's following list
    const { data: following } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', userId);

    const followingIds = following?.map(f => f.following_id) || [];

    if (filter === 'reposts') {
      // Get reposts from friends
      let query = supabase
        .from('bet_reposts')
        .select('*, bet:bets!bet_reposts_bet_id_fkey(*, creator:profiles!bets_creator_id_fkey(*)), reposter:profiles!bet_reposts_user_id_fkey(*)')
        .in('user_id', followingIds)
        .order('reposted_at', { ascending: false })
        .limit(limit);

      if (cursor) {
        query = query.lt('reposted_at', cursor);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }

    if (filter === 'clan') {
      // Get user's clan
      const { data: profile } = await supabase
        .from('profiles')
        .select('clan_id')
        .eq('id', userId)
        .maybeSingle();

      if (!profile?.clan_id) return [];

      // Get clan members
      const { data: clanMembers } = await supabase
        .from('profiles')
        .select('id')
        .eq('clan_id', profile.clan_id);

      const clanMemberIds = clanMembers?.map(m => m.id) || [];

      let query = supabase
        .from('bets')
        .select('*, creator:profiles!bets_creator_id_fkey(*)')
        .in('creator_id', clanMemberIds)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (cursor) {
        query = query.lt('created_at', cursor);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as BetWithCreator[];
    }

    // All or posted: bets from followed users
    if (followingIds.length === 0) return [];

    let query = supabase
      .from('bets')
      .select('*, creator:profiles!bets_creator_id_fkey(*)')
      .in('creator_id', followingIds)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as BetWithCreator[];
  },

  // Trending feed: most popular bets
  getTrendingFeed: async (window: 'today' | 'week' | 'month', filters?: { type?: string; category?: string }, limit = 20, cursor?: string) => {
    const now = new Date();
    let startDate = new Date();
    
    if (window === 'today') {
      startDate.setHours(0, 0, 0, 0);
    } else if (window === 'week') {
      startDate.setDate(now.getDate() - 7);
    } else {
      startDate.setDate(now.getDate() - 30);
    }

    let query = supabase
      .from('bets')
      .select('*, creator:profiles!bets_creator_id_fkey(*)')
      .gte('created_at', startDate.toISOString())
      .order('participant_count', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(limit);

    if (filters?.type) {
      query = query.eq('type', filters.type);
    }

    if (filters?.category) {
      query = query.eq('category', filters.category);
    }

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as BetWithCreator[];
  },

  // Sports feed: browse by league/sport
  getSportsFeed: async (league?: string, status?: 'live' | 'upcoming' | 'finished', limit = 20, cursor?: string) => {
    let query = supabase
      .from('events')
      .select('*, bets:bets!bets_event_id_fkey(*, creator:profiles!bets_creator_id_fkey(*))')
      .order('start_time', { ascending: true })
      .limit(limit);

    if (league) {
      query = query.eq('league', league);
    }

    if (status) {
      query = query.eq('status', status);
    }

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  // Local feed: bets near user location
  getLocalFeed: async (lat: number, lng: number, radiusMiles: number, limit = 20, cursor?: string) => {
    // Calculate bounding box
    const latDelta = radiusMiles / 69; // 1 degree latitude ≈ 69 miles
    const lngDelta = radiusMiles / (69 * Math.cos(lat * Math.PI / 180));

    let query = supabase
      .from('bets')
      .select('*, creator:profiles!bets_creator_id_fkey(*)')
      .gte('latitude', lat - latDelta)
      .lte('latitude', lat + latDelta)
      .gte('longitude', lng - lngDelta)
      .lte('longitude', lng + lngDelta)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as BetWithCreator[];
  },

  // Search bets
  searchBets: async (query: string, filters?: { type?: string; category?: string; timeRange?: string }, limit = 20) => {
    let dbQuery = supabase
      .from('bets')
      .select('*, creator:profiles!bets_creator_id_fkey(*)')
      .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (filters?.type) {
      dbQuery = dbQuery.eq('type', filters.type);
    }

    if (filters?.category) {
      dbQuery = dbQuery.eq('category', filters.category);
    }

    if (filters?.timeRange) {
      const now = new Date();
      let startDate = new Date();
      
      if (filters.timeRange === 'today') {
        startDate.setHours(0, 0, 0, 0);
      } else if (filters.timeRange === 'week') {
        startDate.setDate(now.getDate() - 7);
      } else if (filters.timeRange === 'month') {
        startDate.setDate(now.getDate() - 30);
      }

      dbQuery = dbQuery.gte('created_at', startDate.toISOString());
    }

    const { data, error } = await dbQuery;
    if (error) throw error;
    return (data || []) as BetWithCreator[];
  },

  // Search users
  searchUsers: async (query: string, limit = 20) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .or(`username.ilike.%${query}%,bio.ilike.%${query}%`)
      .order('broameter_score', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []) as Profile[];
  },
};

// Events API
export const eventsApi = {
  getEvent: async (eventId: string) => {
    const { data, error } = await supabase
      .from('events')
      .select('*, bets:bets!bets_event_id_fkey(*, creator:profiles!bets_creator_id_fkey(*))')
      .eq('id', eventId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  getLiveEvents: async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*, bets:bets!bets_event_id_fkey(*, creator:profiles!bets_creator_id_fkey(*))')
      .eq('status', 'live')
      .order('start_time', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  getUpcomingEvents: async (range: 'today' | 'week') => {
    const now = new Date();
    const endDate = new Date();
    
    if (range === 'today') {
      endDate.setHours(23, 59, 59, 999);
    } else {
      endDate.setDate(now.getDate() + 7);
    }

    const { data, error } = await supabase
      .from('events')
      .select('*, bets:bets!bets_event_id_fkey(*, creator:profiles!bets_creator_id_fkey(*))')
      .eq('status', 'scheduled')
      .gte('start_time', now.toISOString())
      .lte('start_time', endDate.toISOString())
      .order('start_time', { ascending: true });
    if (error) throw error;
    return data || [];
  },
};

// Repost API (new table)
export const repostApiNew = {
  createRepost: async (betId: string, userId: string) => {
    const { data, error } = await supabase
      .from('reposts')
      .insert({ bet_id: betId, user_id: userId })
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  deleteRepost: async (betId: string, userId: string) => {
    const { error } = await supabase
      .from('reposts')
      .delete()
      .eq('bet_id', betId)
      .eq('user_id', userId);
    if (error) throw error;
  },

  checkRepost: async (betId: string, userId: string) => {
    const { data, error } = await supabase
      .from('reposts')
      .select('*')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  },
};

// Clans API v1.0
export const clansApi = {
  // Create clan
  createClan: async (clanData: {
    name: string;
    tag: string;
    description: string;
    privacy: 'public' | 'private';
    ownerId: string;
    photoUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    bio?: string;
  }) => {
    const { data, error } = await supabase.rpc('create_clan_with_owner', {
      p_name: clanData.name,
      p_tag: clanData.tag.toUpperCase(),
      p_description: clanData.description,
      p_privacy: clanData.privacy,
      p_owner_id: clanData.ownerId,
    });
    if (error) throw error;
    
    const clanId = data as string;
    
    // Update customization fields if provided
    if (clanData.photoUrl || clanData.primaryColor || clanData.secondaryColor || clanData.bio) {
      const updates: Record<string, any> = {};
      if (clanData.photoUrl) updates.photo_url = clanData.photoUrl;
      if (clanData.primaryColor) updates.primary_color = clanData.primaryColor;
      if (clanData.secondaryColor) updates.secondary_color = clanData.secondaryColor;
      if (clanData.bio) updates.bio = clanData.bio;
      
      await supabase
        .from('clans')
        .update(updates)
        .eq('id', clanId);
    }
    
    return clanId;
  },

  // Get clan by ID
  getClan: async (clanId: string) => {
    const { data, error } = await supabase
      .from('clans')
      .select('*, owner:profiles!clans_owner_id_fkey(*), members:clan_members(*, user:profiles!clan_members_user_id_fkey(*))')
      .eq('id', clanId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  // Search clans
  searchClans: async (query: string, privacy?: 'public' | 'private') => {
    let dbQuery = supabase
      .from('clans')
      .select('*, owner:profiles!clans_owner_id_fkey(*), member_count:clan_members(count)')
      .or(`name.ilike.%${query}%,tag.ilike.%${query}%`)
      .order('created_at', { ascending: false })
      .limit(20);

    if (privacy) {
      dbQuery = dbQuery.eq('privacy', privacy);
    }

    const { data, error } = await dbQuery;
    if (error) throw error;
    return data || [];
  },

  // Get recommended clans
  getRecommendedClans: async (limit = 10) => {
    const { data, error } = await supabase
      .from('clans')
      .select('*, owner:profiles!clans_owner_id_fkey(*), member_count:clan_members(count)')
      .eq('privacy', 'public')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  },

  // Join clan (public only)
  joinClan: async (clanId: string, userId: string) => {
    const { data, error } = await supabase.rpc('join_clan', {
      p_clan_id: clanId,
      p_user_id: userId,
    });
    if (error) throw error;
    return data as boolean;
  },

  // Request to join (private clans)
  requestJoin: async (clanId: string, userId: string, message?: string) => {
    const { data, error } = await supabase
      .from('clan_join_requests')
      .insert({
        clan_id: clanId,
        user_id: userId,
        message,
        status: 'pending',
      })
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  // Join by invite code
  joinByInviteCode: async (inviteCode: string, userId: string) => {
    // Get clan by invite code
    const { data: clan, error: clanError } = await supabase
      .from('clans')
      .select('id, privacy')
      .eq('invite_code', inviteCode)
      .maybeSingle();

    if (clanError || !clan) throw new Error('Invalid invite code');

    // Join directly
    const { data, error } = await supabase.rpc('join_clan', {
      p_clan_id: clan.id,
      p_user_id: userId,
    });

    if (error) throw error;
    return clan.id;
  },

  // Leave clan
  leaveClan: async (clanId: string, userId: string) => {
    const { data, error } = await supabase.rpc('leave_clan', {
      p_clan_id: clanId,
      p_user_id: userId,
    });
    if (error) throw error;
    return data as { success: boolean; error?: string; clan_deleted?: boolean };
  },

  // Transfer ownership
  transferOwnership: async (clanId: string, currentOwnerId: string, newOwnerId: string) => {
    const { data, error } = await supabase.rpc('transfer_clan_ownership', {
      p_clan_id: clanId,
      p_current_owner_id: currentOwnerId,
      p_new_owner_id: newOwnerId,
    });
    if (error) throw error;
    return data as boolean;
  },

  // Kick member
  kickMember: async (clanId: string, kickerId: string, kickedId: string) => {
    const { data, error } = await supabase.rpc('kick_clan_member', {
      p_clan_id: clanId,
      p_kicker_id: kickerId,
      p_kicked_id: kickedId,
    });
    if (error) throw error;
    return data as boolean;
  },

  // Update clan
  updateClan: async (clanId: string, updates: {
    name?: string;
    description?: string;
    icon_url?: string;
    photo_url?: string;
    primary_color?: string;
    secondary_color?: string;
    bio?: string;
    is_private?: boolean;
  }) => {
    const { data, error } = await supabase
      .from('clans')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', clanId)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  // Regenerate invite code
  regenerateInviteCode: async (clanId: string) => {
    const { data, error } = await supabase.rpc('generate_clan_invite_code');
    if (error) throw error;
    const newCode = data as string;

    const { error: updateError } = await supabase
      .from('clans')
      .update({ invite_code: newCode })
      .eq('id', clanId);
    if (updateError) throw updateError;

    return newCode;
  },

  // Get join requests
  getJoinRequests: async (clanId: string) => {
    const { data, error } = await supabase
      .from('clan_join_requests')
      .select('*, user:profiles!clan_join_requests_user_id_fkey(*)')
      .eq('clan_id', clanId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  // Approve join request
  approveRequest: async (requestId: string, clanId: string, userId: string) => {
    // Update request status
    const { error: updateError } = await supabase
      .from('clan_join_requests')
      .update({ status: 'approved', updated_at: new Date().toISOString() })
      .eq('id', requestId);
    if (updateError) throw updateError;

    // Add member
    const { error: memberError } = await supabase
      .from('clan_members')
      .insert({ clan_id: clanId, user_id: userId, role: 'member' });
    if (memberError) throw memberError;

    // Update profile
    await supabase
      .from('profiles')
      .update({ clan_id: clanId })
      .eq('id', userId);

    // Initialize read tracking
    await supabase
      .from('clan_message_reads')
      .insert({ clan_id: clanId, user_id: userId });

    // Send notification
    await supabase.from('notifications').insert({
      user_id: userId,
      type: 'clan_approved',
      title: 'Join Request Approved',
      message: 'Your request to join the clan was approved.',
      data: { clanId },
    });

    return true;
  },

  // Deny join request
  denyRequest: async (requestId: string) => {
    const { error } = await supabase
      .from('clan_join_requests')
      .update({ status: 'denied', updated_at: new Date().toISOString() })
      .eq('id', requestId);
    if (error) throw error;
    return true;
  },

  // Get user's clan
  getUserClan: async (userId: string) => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('clan_id')
      .eq('id', userId)
      .maybeSingle();

    if (!profile?.clan_id) return null;

    return clansApi.getClan(profile.clan_id);
  },

  // Check if user is member
  isMember: async (clanId: string, userId: string) => {
    const { data, error } = await supabase
      .from('clan_members')
      .select('role')
      .eq('clan_id', clanId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data ? { isMember: true, role: data.role } : { isMember: false, role: null };
  },

  // Promote to admin
  promoteToAdmin: async (clanId: string, userId: string) => {
    const { error } = await supabase
      .from('clan_members')
      .update({ role: 'admin' })
      .eq('clan_id', clanId)
      .eq('user_id', userId);
    if (error) throw error;
    return true;
  },

  // Demote from admin
  demoteFromAdmin: async (clanId: string, userId: string) => {
    const { error } = await supabase
      .from('clan_members')
      .update({ role: 'member' })
      .eq('clan_id', clanId)
      .eq('user_id', userId);
    if (error) throw error;
    return true;
  },

  // Transfer admin role
  transferAdmin: async (clanId: string, currentAdminId: string, newAdminId: string) => {
    const { data, error } = await supabase.rpc('transfer_clan_admin', {
      p_clan_id: clanId,
      p_current_admin_id: currentAdminId,
      p_new_admin_id: newAdminId,
    });
    if (error) throw error;
    return data as { success: boolean; error?: string };
  },

  // Handle admin leaving (with auto-promote)
  handleAdminLeave: async (clanId: string, adminId: string) => {
    const { data, error } = await supabase.rpc('handle_admin_leave', {
      p_clan_id: clanId,
      p_admin_id: adminId,
    });
    if (error) throw error;
    return data as { success: boolean; promoted?: boolean; new_admin_id?: string; clan_deleted?: boolean };
  },

  // Appoint counselor
  appointCounselor: async (clanId: string, adminId: string, targetUserId: string) => {
    const { data, error } = await supabase.rpc('manage_counselor', {
      p_clan_id: clanId,
      p_admin_id: adminId,
      p_target_user_id: targetUserId,
      p_action: 'appoint',
    });
    if (error) throw error;
    return data as { success: boolean; error?: string; action?: string };
  },

  // Remove counselor
  removeCounselor: async (clanId: string, adminId: string, targetUserId: string) => {
    const { data, error } = await supabase.rpc('manage_counselor', {
      p_clan_id: clanId,
      p_admin_id: adminId,
      p_target_user_id: targetUserId,
      p_action: 'remove',
    });
    if (error) throw error;
    return data as { success: boolean; error?: string; action?: string };
  },

  // Kick member (updated to use new function)
  kickMemberNew: async (clanId: string, adminId: string, targetUserId: string) => {
    const { data, error } = await supabase.rpc('kick_clan_member', {
      p_clan_id: clanId,
      p_admin_id: adminId,
      p_target_user_id: targetUserId,
    });
    if (error) throw error;
    return data as { success: boolean; error?: string };
  },

  // Get clan members with roles
  getClanMembersWithRoles: async (clanId: string) => {
    const { data, error } = await supabase
      .from('clan_members')
      .select('*, profile:profiles!clan_members_user_id_fkey(*)')
      .eq('clan_id', clanId)
      .order('role', { ascending: true })
      .order('joined_at', { ascending: true });
    if (error) throw error;
    return (data || []) as any[];
  },
};

// Clan Chat API
export const clanChatApi = {
  // Get messages
  getMessages: async (clanId: string, limit = 50, cursor?: string) => {
    let query = supabase
      .from('clan_messages')
      .select('*, user:profiles!clan_messages_user_id_fkey(*), bet:bets!clan_messages_bet_id_fkey(*)')
      .eq('clan_id', clanId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).reverse(); // Reverse to show oldest first
  },

  // Send message
  sendMessage: async (clanId: string, userId: string, content: string, type: 'text' | 'bet_share' | 'image' = 'text', betId?: string, mediaUrl?: string) => {
    const { data, error } = await supabase
      .from('clan_messages')
      .insert({
        clan_id: clanId,
        user_id: userId,
        type,
        content,
        bet_id: betId,
        media_url: mediaUrl,
      })
      .select('*, user:profiles!clan_messages_user_id_fkey(*)')
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  // Delete message (admin only)
  deleteMessage: async (messageId: string) => {
    const { error } = await supabase
      .from('clan_messages')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', messageId);
    if (error) throw error;
    return true;
  },

  // Mark as read
  markAsRead: async (clanId: string, userId: string, messageId: string) => {
    const { error } = await supabase
      .from('clan_message_reads')
      .upsert({
        clan_id: clanId,
        user_id: userId,
        last_read_message_id: messageId,
        last_read_at: new Date().toISOString(),
      });
    if (error) throw error;
    return true;
  },

  // Get unread count
  getUnreadCount: async (clanId: string, userId: string) => {
    const { data, error } = await supabase.rpc('get_clan_unread_count', {
      p_clan_id: clanId,
      p_user_id: userId,
    });
    if (error) throw error;
    return data as number;
  },

  // Get clan thread preview (for Inbox)
  getClanThreadPreview: async (clanId: string, userId: string) => {
    // Get clan info
    const { data: clan } = await supabase
      .from('clans')
      .select('id, name, tag, icon_url')
      .eq('id', clanId)
      .maybeSingle();

    if (!clan) return null;

    // Get last message
    const { data: lastMessage } = await supabase
      .from('clan_messages')
      .select('content, created_at, user:profiles!clan_messages_user_id_fkey(username)')
      .eq('clan_id', clanId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // Get unread count
    const unreadCount = await clanChatApi.getUnreadCount(clanId, userId);

    return {
      clan,
      lastMessage,
      unreadCount,
    };
  },
};

// Punishment API
export const punishmentApi = {
  async createPunishment(data: {
    bet_id: string;
    punishment_text: string;
    applies_to: 'loser' | 'winner' | 'all';
    due_time?: string;
  }) {
    const { data: punishment, error } = await supabase
      .from('punishments')
      .insert(data)
      .select()
      .single();

    if (error) throw error;
    return punishment;
  },

  async getPunishmentForBet(betId: string) {
    const { data, error } = await supabase
      .rpc('get_bet_punishment', { p_bet_id: betId })
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async voteFairness(punishmentId: string, vote: 'fair' | 'not_fair') {
    const { error } = await supabase
      .from('punishment_fairness_votes')
      .insert({
        punishment_id: punishmentId,
        user_id: (await supabase.auth.getUser()).data.user?.id,
        vote,
      });

    if (error) throw error;
  },

  async voteCompletion(punishmentId: string, vote: 'completed' | 'not_completed') {
    const { error } = await supabase
      .from('punishment_completion_votes')
      .insert({
        punishment_id: punishmentId,
        user_id: (await supabase.auth.getUser()).data.user?.id,
        vote,
      });

    if (error) throw error;
  },

  async markCompleted(punishmentId: string) {
    const userId = (await supabase.auth.getUser()).data.user?.id;
    const { error } = await supabase
      .from('punishments')
      .update({
        marked_completed_at: new Date().toISOString(),
        marked_completed_by: userId,
      })
      .eq('id', punishmentId);

    if (error) throw error;
  },

  async startFairnessVote(punishmentId: string) {
    const { error } = await supabase
      .from('punishments')
      .update({
        fairness_vote_started_at: new Date().toISOString(),
        fairness_vote_ended_at: new Date(Date.now() + 3600000).toISOString(), // 1 hour
      })
      .eq('id', punishmentId);

    if (error) throw error;
  },

  async startCompletionVote(punishmentId: string) {
    const { error } = await supabase
      .from('punishments')
      .update({
        completion_vote_started_at: new Date().toISOString(),
        completion_vote_ended_at: new Date(Date.now() + 3600000).toISOString(), // 1 hour
      })
      .eq('id', punishmentId);

    if (error) throw error;
  },

  async updateStatus(punishmentId: string, status: 'pending' | 'active' | 'completed' | 'failed' | 'rejected') {
    const { error } = await supabase
      .from('punishments')
      .update({ status })
      .eq('id', punishmentId);

    if (error) throw error;
  },
};

// Bet Tag API
export const betTagApi = {
  async tagUserInBet(betId: string, userId: string) {
    const { error } = await supabase
      .from('bet_tags')
      .insert({
        bet_id: betId,
        tagged_user_id: userId,
      });

    if (error) throw error;
  },

  async getTaggedUsers(betId: string) {
    const { data, error } = await supabase
      .from('bet_tags')
      .select('tagged_user_id, profiles!bet_tags_tagged_user_id_fkey(id, username, avatar_url)')
      .eq('bet_id', betId);

    if (error) throw error;
    return data || [];
  },

  async removeTag(betId: string, userId: string) {
    const { error } = await supabase
      .from('bet_tags')
      .delete()
      .eq('bet_id', betId)
      .eq('tagged_user_id', userId);

    if (error) throw error;
  },

  async isUserTagged(betId: string, userId: string) {
    const { data } = await supabase
      .rpc('is_user_tagged_in_bet', { p_bet_id: betId, p_user_id: userId });

    return data || false;
  },
};

// Bribe API updates
export const bribeApi = {
  async createBribe(data: {
    bet_id: string;
    briber_id: string;
    target_option_id: string;
    amount: number;
    tagged_users_only?: boolean;
  }) {
    const { data: bribe, error } = await supabase
      .from('bribes')
      .insert(data)
      .select()
      .single();

    if (error) throw error;
    return bribe;
  },

  async getBribesForBet(betId: string) {
    const { data, error } = await supabase
      .from('bribes')
      .select('*, briber:profiles!bribes_briber_id_fkey(username, avatar_url)')
      .eq('bet_id', betId)
      .eq('status', 'active');

    if (error) throw error;
    return data || [];
  },

  async updateBribeStatus(bribeId: string, status: 'active' | 'paid' | 'refunded') {
    const { error } = await supabase
      .from('bribes')
      .update({ status })
      .eq('id', bribeId);

    if (error) throw error;
  },
};

// Broameter API
export const broameterApi = {
  async applyDelta(userId: string, delta: number, reason: string, refType: string, refId?: string) {
    const { error } = await supabase
      .rpc('apply_broameter_delta', {
        p_user_id: userId,
        p_delta: delta,
        p_reason: reason,
        p_ref_type: refType,
        p_ref_id: refId,
      });

    if (error) throw error;
  },

  async getChanges(userId: string, limit = 50) {
    const { data, error } = await supabase
      .from('broameter_changes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },
};

// Social Interactions API
export const socialApi = {
  // Likes
  toggleLike: async (betId: string, userId: string) => {
    // Check if already liked
    const { data: existing } = await supabase
      .from('bet_likes')
      .select('id')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      // Unlike
      const { error } = await supabase
        .from('bet_likes')
        .delete()
        .eq('id', existing.id);
      if (error) throw error;
      return { liked: false };
    } else {
      // Like
      const { error } = await supabase
        .from('bet_likes')
        .insert({ bet_id: betId, user_id: userId });
      if (error) throw error;
      return { liked: true };
    }
  },

  isLiked: async (betId: string, userId: string) => {
    const { data, error } = await supabase
      .from('bet_likes')
      .select('id')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  },

  getLikeCount: async (betId: string) => {
    const { count, error } = await supabase
      .from('bet_likes')
      .select('*', { count: 'exact', head: true })
      .eq('bet_id', betId);
    if (error) throw error;
    return count || 0;
  },

  // Comments
  createComment: async (betId: string, userId: string, text: string) => {
    const { data, error } = await supabase
      .from('bet_comments')
      .insert({ bet_id: betId, user_id: userId, text })
      .select('*, user:profiles!bet_comments_user_id_fkey(*)')
      .single();
    if (error) throw error;
    return data;
  },

  getComments: async (betId: string, limit = 50) => {
    const { data, error } = await supabase
      .from('bet_comments')
      .select('*, user:profiles!bet_comments_user_id_fkey(*)')
      .eq('bet_id', betId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  },

  deleteComment: async (commentId: string) => {
    const { error } = await supabase
      .from('bet_comments')
      .delete()
      .eq('id', commentId);
    if (error) throw error;
  },

  getCommentCount: async (betId: string) => {
    const { count, error } = await supabase
      .from('bet_comments')
      .select('*', { count: 'exact', head: true })
      .eq('bet_id', betId);
    if (error) throw error;
    return count || 0;
  },

  // Reposts
  toggleRepost: async (betId: string, userId: string) => {
    // Check if already reposted
    const { data: existing } = await supabase
      .from('bet_reposts')
      .select('id')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      // Unrepost
      const { error } = await supabase
        .from('bet_reposts')
        .delete()
        .eq('id', existing.id);
      if (error) throw error;
      return { reposted: false };
    } else {
      // Repost
      const { error } = await supabase
        .from('bet_reposts')
        .insert({ bet_id: betId, user_id: userId });
      if (error) throw error;
      return { reposted: true };
    }
  },

  isReposted: async (betId: string, userId: string) => {
    const { data, error } = await supabase
      .from('bet_reposts')
      .select('id')
      .eq('bet_id', betId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  },

  getUserReposts: async (userId: string, limit = 20) => {
    const { data, error } = await supabase
      .from('bet_reposts')
      .select('*, bet:bets!bet_reposts_bet_id_fkey(*, creator:profiles!bets_creator_id_fkey(*))')
      .eq('user_id', userId)
      .order('reposted_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  },

  getFriendsReposts: async (userId: string, limit = 20) => {
    // Get user's following list
    const { data: following } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', userId);

    if (!following || following.length === 0) return [];

    const followingIds = following.map(f => f.following_id);

    // Get reposts from friends
    const { data, error } = await supabase
      .from('bet_reposts')
      .select('*, bet:bets!bet_reposts_bet_id_fkey(*, creator:profiles!bets_creator_id_fkey(*)), reposter:profiles!bet_reposts_user_id_fkey(*)')
      .in('user_id', followingIds)
      .order('reposted_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },
};

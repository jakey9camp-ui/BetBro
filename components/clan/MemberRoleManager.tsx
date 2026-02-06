import { useState } from 'react';
import { Shield, ShieldCheck, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { clansApi } from '@/db/api';
import type { ClanMember } from '@/types';

interface MemberRoleManagerProps {
  clanId: string;
  members: ClanMember[];
  currentUserId: string;
  onUpdate: () => void;
}

export function MemberRoleManager({ clanId, members, currentUserId, onUpdate }: MemberRoleManagerProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState<string | null>(null);

  const handleAppointCounselor = async (userId: string) => {
    try {
      setLoading(userId);
      const result = await clansApi.appointCounselor(clanId, currentUserId, userId);
      
      if (result.success) {
        toast({
          title: 'Counselor Appointed',
          description: 'Member has been appointed as counselor',
        });
        onUpdate();
      } else {
        toast({
          title: 'Failed',
          description: result.error || 'Failed to appoint counselor',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Failed to appoint counselor:', error);
      toast({
        title: 'Error',
        description: 'Failed to appoint counselor',
        variant: 'destructive',
      });
    } finally {
      setLoading(null);
    }
  };

  const handleRemoveCounselor = async (userId: string) => {
    try {
      setLoading(userId);
      const result = await clansApi.removeCounselor(clanId, currentUserId, userId);
      
      if (result.success) {
        toast({
          title: 'Counselor Removed',
          description: 'Member has been demoted to regular member',
        });
        onUpdate();
      } else {
        toast({
          title: 'Failed',
          description: result.error || 'Failed to remove counselor',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Failed to remove counselor:', error);
      toast({
        title: 'Error',
        description: 'Failed to remove counselor',
        variant: 'destructive',
      });
    } finally {
      setLoading(null);
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return <ShieldCheck className="h-4 w-4" />;
      case 'counselor':
        return <Shield className="h-4 w-4" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin':
        return 'default';
      case 'counselor':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  return (
    <div className="space-y-4">
      {/* Admin */}
      <div>
        <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Admin
        </h3>
        {members
          .filter(m => m.role === 'admin')
          .map(member => (
            <div
              key={member.id}
              className="flex items-center justify-between p-3 rounded-lg border border-border bg-primary/5"
            >
              <div className="flex items-center gap-3">
                {member.profile?.avatar_url && (
                  <img
                    src={member.profile.avatar_url}
                    alt={member.profile.username}
                    className="w-10 h-10 rounded-full"
                  />
                )}
                <div>
                  <p className="font-medium">{member.profile?.username}</p>
                  <Badge variant="default" className="mt-1">
                    <ShieldCheck className="h-3 w-3 mr-1" />
                    Admin
                  </Badge>
                </div>
              </div>
            </div>
          ))}
      </div>

      {/* Counselors */}
      <div>
        <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
          <Shield className="h-4 w-4 text-secondary" />
          Counselors
        </h3>
        <div className="space-y-2">
          {members
            .filter(m => m.role === 'counselor')
            .map(member => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 rounded-lg border border-border"
              >
                <div className="flex items-center gap-3">
                  {member.profile?.avatar_url && (
                    <img
                      src={member.profile.avatar_url}
                      alt={member.profile.username}
                      className="w-10 h-10 rounded-full"
                    />
                  )}
                  <div>
                    <p className="font-medium">{member.profile?.username}</p>
                    <Badge variant="secondary" className="mt-1">
                      <Shield className="h-3 w-3 mr-1" />
                      Counselor
                    </Badge>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRemoveCounselor(member.user_id)}
                  disabled={loading === member.user_id}
                >
                  Remove
                </Button>
              </div>
            ))}
          {members.filter(m => m.role === 'counselor').length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No counselors appointed
            </p>
          )}
        </div>
      </div>

      {/* Regular Members */}
      <div>
        <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          Members
        </h3>
        <div className="space-y-2">
          {members
            .filter(m => m.role === 'member')
            .map(member => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 rounded-lg border border-border"
              >
                <div className="flex items-center gap-3">
                  {member.profile?.avatar_url && (
                    <img
                      src={member.profile.avatar_url}
                      alt={member.profile.username}
                      className="w-10 h-10 rounded-full"
                    />
                  )}
                  <div>
                    <p className="font-medium">{member.profile?.username}</p>
                    <Badge variant="outline" className="mt-1">
                      <User className="h-3 w-3 mr-1" />
                      Member
                    </Badge>
                  </div>
                </div>
                {member.user_id !== currentUserId && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAppointCounselor(member.user_id)}
                    disabled={loading === member.user_id}
                  >
                    Make Counselor
                  </Button>
                )}
              </div>
            ))}
          {members.filter(m => m.role === 'member').length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No regular members
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

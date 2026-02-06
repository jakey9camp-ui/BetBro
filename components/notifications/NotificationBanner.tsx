import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { notificationApi } from '@/db/api';
import { Bell, X } from 'lucide-react';
import type { Notification } from '@/types';

export function NotificationBanner() {
  const [notification, setNotification] = useState<Notification | null>(null);
  const [visible, setVisible] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;

    const checkNotifications = async () => {
      try {
        const notifications = await notificationApi.getUnreadNotifications(user.id);
        const betEndedNotif = notifications.find((n) => n.type === 'bet_ended');
        if (betEndedNotif) {
          setNotification(betEndedNotif);
          setVisible(true);
        }
      } catch (error) {
        console.error('Failed to load notifications:', error);
      }
    };

    checkNotifications();
    const interval = setInterval(checkNotifications, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [user]);

  const handleClick = async () => {
    if (!notification) return;

    try {
      await notificationApi.markAsRead(notification.id);
      if (notification.related_bet_id) {
        navigate(`/bet/${notification.related_bet_id}`);
      }
      setVisible(false);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleDismiss = async () => {
    if (!notification) return;

    try {
      await notificationApi.markAsRead(notification.id);
      setVisible(false);
    } catch (error) {
      console.error('Failed to dismiss notification:', error);
    }
  };

  if (!visible || !notification) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4 animate-in slide-in-from-top">
      <div className="bg-primary text-primary-foreground rounded-lg shadow-lg p-4 flex items-start gap-3">
        <Bell className="w-5 h-5 mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">{notification.title}</p>
          <p className="text-xs opacity-90 mt-1">{notification.message}</p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleClick}
            className="h-8 text-xs"
          >
            Vote Now
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleDismiss}
            className="h-8 w-8 hover:bg-primary-foreground/20"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

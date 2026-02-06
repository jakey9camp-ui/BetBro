import { ReactNode } from 'react';
import { BottomNav } from './BottomNav';
import { NotificationBanner } from '@/components/notifications/NotificationBanner';

interface MainLayoutProps {
  children: ReactNode;
  showBottomNav?: boolean;
}

export function MainLayout({ children, showBottomNav = true }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <NotificationBanner />
      <main
        className={cn(
          "w-full mx-auto max-w-[430px] min-h-screen ios-safe",
          showBottomNav && "pb-20"
        )}
      >
        {children}
      </main>
      {showBottomNav && <BottomNav />}
    </div>
  );
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

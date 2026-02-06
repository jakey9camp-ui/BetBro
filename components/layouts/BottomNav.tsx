import { Coins, Home, Inbox, Plus, UserCircle2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
  icon?: LucideIcon;
  label: string;
  path: string;
  isSpecial?: boolean;
}

const navItems: NavItem[] = [
  { icon: Home, label: 'Home', path: '/' },
  { icon: Coins, label: 'Balance', path: '/wallet' },
  { label: 'Post', path: '/create-bet', isSpecial: true },
  { icon: Inbox, label: 'Inbox', path: '/inbox' },
  { icon: UserCircle2, label: 'Profile', path: '/profile' },
];

export function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/40 backdrop-blur-md">
      <div className="flex items-center justify-around h-16 max-w-[430px] mx-auto px-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;

          if (item.isSpecial) {
            return (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center justify-center w-20 h-16 -mt-6 transition-all hover:scale-105"
              >
                <div className="relative w-16 h-10 post-wavey">
                  {/* Wavy pill (money feel) */}
                  <svg
                    viewBox="0 0 160 100"
                    className="absolute inset-0 w-full h-full drop-shadow-[0_8px_18px_rgba(255,173,255,0.35)]"
                    aria-hidden="true"
                  >
                    <path
                      d="M20,15 C35,5 55,5 70,15 C80,22 95,22 105,15 C125,5 145,8 150,25 C155,45 155,60 150,80 C145,92 125,95 105,85 C95,78 80,78 70,85 C55,95 35,95 20,85 C5,75 5,25 20,15 Z"
                      fill="rgba(255,173,255,0.9)"
                    />
                    <path
                      d="M20,15 C35,5 55,5 70,15 C80,22 95,22 105,15 C125,5 145,8 150,25 C155,45 155,60 150,80 C145,92 125,95 105,85 C95,78 80,78 70,85 C55,95 35,95 20,85 C5,75 5,25 20,15 Z"
                      fill="none"
                      stroke="rgba(255,255,255,0.35)"
                      strokeWidth="2"
                    />
                  </svg>
                  {/* Center plus */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-black/65 border border-white/20 flex items-center justify-center">
                      <Plus className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              </Link>
            );
          }

          const Icon = item.icon!;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-lg transition-colors',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon
                className={cn(
                  "w-5 h-5",
                  isActive ? "fill-current" : "fill-transparent"
                )}
                strokeWidth={2.6}
              />
              <span className="text-xs font-medium">{item.label}</span>
              {isActive && <span className="w-5 h-0.5 bg-primary rounded-full mt-0.5" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

import NewHomePage from './pages/NewHomePage';
import LoginPage from './pages/LoginPage';
import OnboardingPage from './pages/OnboardingPage';
import CreateBetPage from './pages/CreateBetPage';
import BetDetailPage from './pages/BetDetailPage';
import WalletPage from './pages/WalletPage';
import ShopPage from './pages/ShopPage';
import ProfilePage from './pages/ProfilePage';
import InboxPage from './pages/InboxPage';
import FollowersPage from './pages/FollowersPage';
import FollowingPage from './pages/FollowingPage';
import ClanDetailPage from './pages/ClanDetailPage';
import ClanDiscoveryPage from './pages/ClanDiscoveryPage';
import CreateClanPage from './pages/CreateClanPage';
import ClanProfilePage from './pages/ClanProfilePage';
import ClanChatPage from './pages/ClanChatPage';
import ManageClanPage from './pages/ManageClanPage';
import SettingsPage from './pages/SettingsPage';
import AIMarketReviewPage from './pages/AIMarketReviewPage';
import AutoBetsDashboardPage from './pages/AutoBetsDashboardPage';
import type { ReactNode } from 'react';

interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: 'Home',
    path: '/',
    element: <NewHomePage />,
  },
  {
    name: 'Login',
    path: '/login',
    element: <LoginPage />,
  },
  {
    name: 'Onboarding',
    path: '/onboarding',
    element: <OnboardingPage />,
  },
  {
    name: 'Create Bet',
    path: '/create-bet',
    element: <CreateBetPage />,
  },
  {
    name: 'Bet Detail',
    path: '/bet/:id',
    element: <BetDetailPage />,
  },
  {
    name: 'Wallet',
    path: '/wallet',
    element: <WalletPage />,
  },
  {
    name: 'Shop',
    path: '/shop',
    element: <ShopPage />,
  },
  {
    name: 'Profile',
    path: '/profile',
    element: <ProfilePage />,
  },
  {
    name: 'Inbox',
    path: '/inbox',
    element: <InboxPage />,
  },
  {
    name: 'Followers',
    path: '/followers',
    element: <FollowersPage />,
  },
  {
    name: 'Following',
    path: '/following',
    element: <FollowingPage />,
  },
  {
    name: 'Clan Detail',
    path: '/clan/:clanId',
    element: <ClanProfilePage />,
  },
  {
    name: 'Manage Clan',
    path: '/clan/:clanId/manage',
    element: <ManageClanPage />,
  },
  {
    name: 'Clan Chat',
    path: '/clan/:clanId/chat',
    element: <ClanChatPage />,
  },
  {
    name: 'Clan Discovery',
    path: '/clans/discover',
    element: <ClanDiscoveryPage />,
  },
  {
    name: 'Create Clan',
    path: '/clans/create',
    element: <CreateClanPage />,
  },
  {
    name: 'Settings',
    path: '/settings',
    element: <SettingsPage />,
  },
  {
    name: 'AI Market Review',
    path: '/admin/ai-markets',
    element: <AIMarketReviewPage />,
  },
  {
    name: 'Auto Bets Dashboard',
    path: '/admin/auto-bets',
    element: <AutoBetsDashboardPage />,
  },
];

export default routes;

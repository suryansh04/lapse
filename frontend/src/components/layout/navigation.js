import { Users } from 'lucide-react';
import { ClassificationIcon, HomeIcon, ReportsIcon, SettingsIcon } from './icons';

export const NAVIGATION_ITEMS = [
  { name: 'Dashboard', href: '/', icon: HomeIcon },
  { name: 'Items', href: '/items', icon: ClassificationIcon, badgeKey: 'needsAction' },
  { name: 'Alerts', href: '/alerts', icon: ReportsIcon, badgeKey: 'unreadAlerts' },
  { name: 'Team', href: '/team', icon: Users },
  { name: 'Settings', href: '/settings', icon: SettingsIcon },
];

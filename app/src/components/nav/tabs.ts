import type { Href } from 'expo-router';

import type { IconName } from '@/components/browser/Icon';

export type Tab = { name: string; label: string; icon: IconName; href: Href };

// PRD 23.4. Every tab has its own address.
export const customerTabs: Tab[] = [
  { name: 'home', label: 'Home', icon: 'house', href: '/' },
  { name: 'map', label: 'Map', icon: 'map', href: '/map' },
  { name: 'bookings', label: 'Bookings', icon: 'calendar', href: '/bookings' },
  { name: 'notifications', label: 'Notifications', icon: 'bell', href: '/notifications' },
  { name: 'profile', label: 'Profile', icon: 'user', href: '/profile' },
];

export const ownerTabs: Tab[] = [
  { name: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', href: '/owner' },
  { name: 'garages', label: 'Garages', icon: 'warehouse', href: '/owner/garages' },
  { name: 'bookings', label: 'Bookings', icon: 'calendar', href: '/owner/bookings' },
  { name: 'earnings', label: 'Earnings', icon: 'wallet', href: '/owner/earnings' },
  { name: 'profile', label: 'Profile', icon: 'user', href: '/owner/profile' },
];

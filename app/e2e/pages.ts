export type AuditPage = {
  name: string;
  path: string;
  /** Path of a saved sign-in, made with page.context().storageState(). */
  signedInAs?: string;
};

// Add every screen here in the step that builds it.
export const pages: AuditPage[] = [
  { name: 'home', path: '/' },
  { name: 'map', path: '/map' },
  { name: 'bookings', path: '/bookings' },
  { name: 'notifications', path: '/notifications' },
  { name: 'profile', path: '/profile' },
  { name: 'owner-dashboard', path: '/owner' },
  { name: 'owner-garages', path: '/owner/garages' },
  { name: 'owner-bookings', path: '/owner/bookings' },
  { name: 'owner-earnings', path: '/owner/earnings' },
  { name: 'owner-profile', path: '/owner/profile' },
  { name: 'sign-in', path: '/sign-in' },
  { name: 'not-found', path: '/no-such-page' },
  // Needs a build made with EXPO_PUBLIC_SHOW_PARTS=1.
  { name: 'parts', path: '/dev/parts' },
];

// Not an import, because this project has no types for Node.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { existsSync, readFileSync } = require('fs');

export type AuditPage = {
  name: string;
  path: string;
  /** Path of a saved sign-in, made with page.context().storageState(). */
  signedInAs?: string;
  /** The button that opens a sheet, which is then checked instead of the page. */
  tap?: string;
};

// Made by make-accounts.mjs. Run it before the audit.
export const customer = 'e2e/.auth/customer.json';
export const owner = 'e2e/.auth/owner.json';
/** Has no garages. */
export const newOwner = 'e2e/.auth/newOwner.json';
/** For tests that add garages, so that they do not change what the audit sees. */
export const testOwner = 'e2e/.auth/testOwner.json';
const data = 'e2e/.auth/data.json';
const { vehicle, garage } = existsSync(data) ? JSON.parse(readFileSync(data, 'utf8')) : { vehicle: 'run-make-accounts-first', garage: 'run-make-accounts-first' };
const formSteps = [1, 2, 3, 4, 5, 6];

// Add every screen here in the step that builds it.
export const pages: AuditPage[] = [
  { name: 'home', path: '/' },
  { name: 'map', path: '/map' },
  { name: 'bookings', path: '/bookings' },
  { name: 'notifications', path: '/notifications' },
  { name: 'profile', path: '/profile' },
  { name: 'owner-dashboard', path: '/owner', signedInAs: owner },
  { name: 'owner-garages', path: '/owner/garages', signedInAs: owner },
  { name: 'owner-garages-none', path: '/owner/garages', signedInAs: newOwner },
  ...formSteps.map((n) => ({ name: `garage-new-${n}`, path: `/owner/garages/new?step=${n}`, signedInAs: newOwner })),
  ...formSteps.map((n) => ({ name: `garage-edit-${n}`, path: `/owner/garages/${garage}/edit?step=${n}`, signedInAs: owner })),
  { name: 'garage-picker', path: '/owner/garages/new?step=3', signedInAs: newOwner, tap: 'Choose the location' },
  { name: 'garage-picker-placed', path: `/owner/garages/${garage}/edit?step=3`, signedInAs: owner, tap: 'Change the location' },
  { name: 'garage-districts', path: '/owner/garages/new?step=2', signedInAs: newOwner, tap: 'District: Choose' },
  { name: 'garage-missing', path: '/owner/garages/00000000-0000-0000-0000-000000000000/edit', signedInAs: owner },
  { name: 'owner-bookings', path: '/owner/bookings', signedInAs: owner },
  { name: 'owner-earnings', path: '/owner/earnings', signedInAs: owner },
  { name: 'owner-profile', path: '/owner/profile', signedInAs: owner },
  { name: 'sign-in', path: '/sign-in' },
  { name: 'register', path: '/register' },
  { name: 'forgot-password', path: '/forgot-password' },
  { name: 'reset-password-no-link', path: '/reset-password' },
  { name: 'reset-password-old-link', path: '/reset-password#error=access_denied&error_code=otp_expired' },
  { name: 'confirm-no-link', path: '/confirm' },
  { name: 'confirm-old-link', path: '/confirm#error=access_denied&error_code=otp_expired' },
  { name: 'confirm-done', path: '/confirm', signedInAs: customer },
  { name: 'terms', path: '/terms' },
  { name: 'privacy', path: '/privacy' },
  { name: 'customer-bookings', path: '/bookings', signedInAs: customer },
  { name: 'customer-notifications', path: '/notifications', signedInAs: customer },
  { name: 'customer-profile', path: '/profile', signedInAs: customer },
  { name: 'vehicles', path: '/vehicles', signedInAs: customer },
  { name: 'vehicle-new', path: '/vehicles/new', signedInAs: customer },
  { name: 'vehicle-edit', path: `/vehicles/${vehicle}`, signedInAs: customer },
  { name: 'vehicle-missing', path: '/vehicles/00000000-0000-0000-0000-000000000000', signedInAs: customer },
  { name: 'account-edit', path: '/account/edit', signedInAs: customer },
  { name: 'account-settings', path: '/account/settings', signedInAs: customer },
  { name: 'account-password', path: '/account/password', signedInAs: customer },
  { name: 'not-found', path: '/no-such-page' },
  // Needs a build made with EXPO_PUBLIC_SHOW_PARTS=1.
  { name: 'parts', path: '/dev/parts' },
];

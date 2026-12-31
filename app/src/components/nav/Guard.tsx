import { usePathname, useUnstableGlobalHref, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';

import { withNext } from '@/lib/next';
import { homeOf, useSession, type Role } from '@/lib/session';
import { toast } from '@/lib/toast';

import { GoTo } from './GoTo';
import { LoadingPage } from './LoadingPage';

/** Sends a guest to sign-in and back here afterwards. */
export function ToSignIn() {
  const session = useSession();
  const here = useUnstableGlobalHref();
  // Someone who chose to sign out is not asked to come back.
  return <GoTo href={withNext('/sign-in', session.status === 'guest' && session.why === 'left' ? undefined : here)} />;
}

/** For a page that this kind of account does not have. */
export function WrongRole({ role, quiet = false }: { role: Role; quiet?: boolean }) {
  useEffect(() => {
    if (!quiet) toast.error('You do not have permission to access this page');
  }, [quiet]);
  return <GoTo href={homeOf(role)} />;
}

/**
 * Shows its pages only to people who are signed in, and with `role` only to that role.
 * This is for convenience. What keeps data safe is the same check in the services.
 */
export function Guard({ role, children }: { role?: Role; children: ReactNode }) {
  const session = useSession();
  if (session.status === 'loading') return <LoadingPage />;
  if (session.status === 'guest') return <ToSignIn />;
  if (role && session.role !== role) return <WrongRole role={session.role} />;
  return children;
}

/** Customer pages are open to guests. Owners have their own versions of the first page and the profile. */
export function CustomerGuard({ children }: { children: ReactNode }) {
  const session = useSession();
  return session.status === 'user' && session.role === 'owner' ? <OwnerElsewhere /> : children;
}

function OwnerElsewhere() {
  const now = usePathname();
  const href = useUnstableGlobalHref();
  const [[path, all]] = useState([now, href]); // they change while the router moves
  if (path === '/profile') return <GoTo href="/owner/profile" />;
  // Owners may look at every garage, but without the tabs of a customer.
  if (path === '/map') return <GoTo href={all.replace('/map', '/garages') as Href} />;
  return <WrongRole role="owner" quiet={path === '/'} />;
}

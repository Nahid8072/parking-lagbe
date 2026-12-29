import { Stack, useGlobalSearchParams } from 'expo-router';

import { GoTo } from '@/components/nav/GoTo';
import { LoadingPage } from '@/components/nav/LoadingPage';
import { safeNext } from '@/lib/next';
import { homeOf, useSession } from '@/lib/session';
import { stackOptions } from '@/lib/web';

/** Pages for people who are not signed in. Signing in, also in another tab, leads on from here. */
export default function GuestLayout() {
  const session = useSession();
  const next = safeNext(useGlobalSearchParams<{ next?: string }>().next);
  if (session.status === 'loading') return <LoadingPage narrow />;
  if (session.status === 'user') return <GoTo href={(next ?? homeOf(session.role)) as '/'} />;
  return <Stack screenOptions={stackOptions} />;
}

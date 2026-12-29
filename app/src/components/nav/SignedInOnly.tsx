import { useUnstableGlobalHref } from 'expo-router';
import type { ReactNode } from 'react';

import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import type { IconName } from '@/components/browser/Icon';
import { withNext } from '@/lib/next';
import { useSession } from '@/lib/session';

import { ToSignIn } from './Guard';
import { LoadingPage } from './LoadingPage';

type Props = { title: string; icon: IconName; text: string; children: ReactNode };

/** A tab that guests may open. They are told what it is for and can sign in from there. */
export function SignedInOnly({ title, icon, text, children }: Props) {
  const session = useSession();
  const here = useUnstableGlobalHref();
  if (session.status === 'loading') return <LoadingPage title={title} />;
  if (session.status === 'user') return children;
  if (session.why === 'ended' || session.why === 'suspended') return <ToSignIn />;
  return (
    <Page title={title}>
      <EmptyState icon={icon} title="You are not signed in" text={text} action={{ label: 'Sign in', href: withNext('/sign-in', here) }} />
    </Page>
  );
}

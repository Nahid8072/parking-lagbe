import { useState } from 'react';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ListRow, Rows } from '@/components/ui/ListRow';
import { Page } from '@/components/ui/Page';
import { signOut, useSession } from '@/lib/session';
import { toast } from '@/lib/toast';

export default function SettingsScreen() {
  const session = useSession();
  const [asking, setAsking] = useState<'here' | 'everywhere'>();
  const everywhere = asking === 'everywhere';

  // When it works, the layout of these pages goes to sign-in.
  async function leave() {
    const error = await signOut(everywhere);
    if (error) {
      toast.error('Could not sign out. Check your internet and try again');
      setAsking(undefined);
    }
  }

  return (
    <Page title="Settings" back="/profile" narrow>
      <Rows>
        <ListRow icon="lock" label="Change password" note={session.status === 'user' ? session.email : undefined} href="/account/password" />
      </Rows>
      <Rows>
        <ListRow icon="log-out" label="Sign out" danger onPress={() => setAsking('here')} />
        <ListRow icon="log-out" label="Sign out on all devices" note="Use this if you lost a phone" danger onPress={() => setAsking('everywhere')} />
      </Rows>
      <ConfirmDialog
        open={!!asking}
        onClose={() => setAsking(undefined)}
        title={everywhere ? 'Sign out on all devices?' : 'Sign out?'}
        message={everywhere ? 'Every device, including this one, will need your email and password again. It can take up to an hour.' : 'You will need your email and password to sign in again.'}
        confirmLabel="Sign out"
        onConfirm={leave}
        danger
      />
    </Page>
  );
}

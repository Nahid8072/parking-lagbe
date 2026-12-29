import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { resendConfirmation } from '@/lib/auth';
import { toast } from '@/lib/toast';

type Props = { email: string; next?: string; title?: string; onBack: () => void };

/** Waiting for someone to open the link in the confirmation email. */
export function CheckEmail({ email, next, title = 'Check your email', onBack }: Props) {
  const [error, setError] = useState<string>();
  async function again() {
    const problem = await resendConfirmation(email, next);
    setError(problem);
    if (!problem) toast.success('We sent a new link');
  }
  return (
    <Page title={title} narrow>
      <EmptyState icon="mail" title="Open the link we sent" text={`It went to ${email}. You can open it on any device. If it is not there, look in your spam folder.`} />
      {error && <Notice>{error}</Notice>}
      <Button label="Send the link again" variant="secondary" full onPress={again} />
      <Button label="I have confirmed, sign in" full onPress={onBack} />
    </Page>
  );
}

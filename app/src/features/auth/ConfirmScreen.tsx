import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Form } from '@/components/browser/Form';
import { LoadingPage } from '@/components/nav/LoadingPage';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormInput';
import { EmptyState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { resendConfirmation } from '@/lib/auth';
import { safeNext, withNext } from '@/lib/next';
import { homeOf, useSession } from '@/lib/session';
import { isEmail } from '@/lib/validate';

import { useLink } from './useLink';

const title = 'Confirm your email';

/** The confirmation email leads here, often on another device or inside a mail app. */
export default function ConfirmScreen() {
  const next = safeNext(useLocalSearchParams<{ next?: string }>().next);
  const link = useLink();
  const session = useSession();
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const { control, handleSubmit, formState } = useForm({ defaultValues: { email: '' } });

  const send = handleSubmit(async ({ email }) => {
    setError(undefined);
    const problem = await resendConfirmation(email.trim(), next);
    if (problem) setError(problem);
    else setSentTo(email.trim());
  });

  if (link === 'checking' || session.status === 'loading') return <LoadingPage title={title} narrow />;
  if (link !== 'bad' && session.status === 'user') {
    return (
      <Page title="Email confirmed" narrow>
        <EmptyState
          icon="circle-check"
          title="Your account is ready"
          text={`You are signed in here as ${session.email}. If you started in another app or on another device, you can go back there and sign in.`}
        />
        <Button label="Continue" full onPress={() => router.replace((next ?? homeOf(session.role)) as '/')} />
      </Page>
    );
  }
  return (
    <Page title={title} narrow>
      {sentTo ? (
        <EmptyState icon="mail" title="Check your email" text={`If ${sentTo} still needs confirming, we sent a new link.`} />
      ) : (
        <>
          <EmptyState
            icon={link === 'bad' ? 'clock' : 'mail'}
            title={link === 'bad' ? 'This link no longer works' : 'Open the link from your email'}
            text={link === 'bad' ? 'Links work once, for a short time. If you have opened it before, your email is confirmed: just sign in.' : 'It confirms your address and finishes your account.'}
          />
          <Button label="Go to sign in" full href={withNext('/sign-in', next)} />
          {error && <Notice>{error}</Notice>}
          <Form>
            <FormInput control={control} name="email" label="Need a new link? Enter your email" kind="email" check={isEmail} onSend={send} />
            <Button label="Send a new link" variant="secondary" full onPress={send} loading={formState.isSubmitting} />
          </Form>
        </>
      )}
    </Page>
  );
}

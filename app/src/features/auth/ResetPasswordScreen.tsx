import { router } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { authLink } from '@/components/browser/authLink';
import { Form } from '@/components/browser/Form';
import { LoadingPage } from '@/components/nav/LoadingPage';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormInput';
import { EmptyState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Txt } from '@/components/ui/Txt';
import { minPassword, setPassword } from '@/lib/auth';
import { homeOf, useSession } from '@/lib/session';
import { isNewPassword } from '@/lib/validate';

import { useLink } from './useLink';

const title = 'Choose a new password';

export default function ResetPasswordScreen() {
  const link = useLink();
  const session = useSession();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const { control, handleSubmit, formState } = useForm({ defaultValues: { password: '' } });

  const send = handleSubmit(async ({ password }) => {
    setError(undefined);
    const problem = await setPassword(password);
    if (problem) return setError(problem);
    authLink.done();
    setDone(true);
  });

  if (done) {
    return (
      <Page title="Password changed" narrow>
        <EmptyState icon="circle-check" title="Your new password works now" text="You are signed in here. Use the new password on your other devices." />
        <Button label="Continue" full onPress={() => router.replace(session.status === 'user' ? homeOf(session.role) : '/sign-in')} />
      </Page>
    );
  }
  if (link === 'checking') return <LoadingPage title={title} narrow />;
  if (link !== 'good' || session.status === 'guest') {
    return (
      <Page title={title} narrow>
        <EmptyState
          icon={link === 'bad' ? 'clock' : 'mail'}
          title={link === 'none' ? 'Open the link from your email' : 'This link no longer works'}
          text={link === 'none' ? 'You can choose a new password after opening the link we send you.' : 'Links work once, for a short time. Ask for a new one.'}
        />
        <Button label="Send me a new link" full href="/forgot-password" />
        <Button label="Go to sign in" variant="plain" full href="/sign-in" />
      </Page>
    );
  }
  return (
    <Page title={title} narrow>
      {session.status === 'user' && <Txt color="neutralText">For {session.email}</Txt>}
      {error && <Notice>{error}</Notice>}
      <Form>
        <FormInput control={control} name="password" label="New password" kind="new-password" hint={`At least ${minPassword} characters`} check={isNewPassword} onSend={send} />
        <Button label="Save password" full onPress={send} loading={formState.isSubmitting} />
      </Form>
    </Page>
  );
}

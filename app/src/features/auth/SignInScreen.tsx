import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Form } from '@/components/browser/Form';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormInput';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { signIn } from '@/lib/auth';
import { safeNext, withNext } from '@/lib/next';
import { useSession } from '@/lib/session';
import { isEmail, required } from '@/lib/validate';

import { CheckEmail } from './CheckEmail';

const reasons = { ended: 'Please sign in again', suspended: 'This account is suspended', left: undefined };

export default function SignInScreen() {
  const next = safeNext(useLocalSearchParams<{ next?: string }>().next);
  const session = useSession();
  const [error, setError] = useState<string>();
  const [unconfirmed, setUnconfirmed] = useState<string>();
  const { control, handleSubmit, formState } = useForm({ defaultValues: { email: '', password: '' } });

  // After it works, the layout of these pages sees the session and moves on.
  const send = handleSubmit(async ({ email, password }) => {
    setError(undefined);
    const answer = await signIn(email.trim(), password);
    if (answer.unconfirmed) setUnconfirmed(email.trim());
    setError(answer.error);
  });

  if (unconfirmed) return <CheckEmail email={unconfirmed} next={next} title="Confirm your email first" onBack={() => setUnconfirmed(undefined)} />;

  const reason = session.status === 'guest' && session.why ? reasons[session.why] : undefined;
  return (
    <Page title="Sign in" back="/" narrow>
      {error ? <Notice>{error}</Notice> : reason && <Notice tone="info">{reason}</Notice>}
      <Form>
        <FormInput control={control} name="email" label="Email" kind="email" check={isEmail} onSend={send} />
        <FormInput control={control} name="password" label="Password" kind="current-password" check={required('Enter your password')} onSend={send} />
        <Button label="Sign in" full onPress={send} loading={formState.isSubmitting} />
      </Form>
      <Button label="Forgot password?" variant="plain" full href="/forgot-password" />
      <Button label="Create an account" variant="secondary" full href={withNext('/register', next)} />
    </Page>
  );
}

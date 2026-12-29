import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Form } from '@/components/browser/Form';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormInput';
import { EmptyState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Txt } from '@/components/ui/Txt';
import { sendResetLink } from '@/lib/auth';
import { isEmail } from '@/lib/validate';

export default function ForgotPasswordScreen() {
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const { control, handleSubmit, formState } = useForm({ defaultValues: { email: '' } });

  const send = handleSubmit(async ({ email }) => {
    setError(undefined);
    const problem = await sendResetLink(email.trim());
    if (problem) setError(problem);
    else setSentTo(email.trim());
  });

  return (
    <Page title="Forgot password" back="/sign-in" narrow>
      {sentTo ? (
        <>
          {/* It does not say whether the account exists, because anyone can ask. */}
          <EmptyState icon="mail" title="Check your email" text={`If ${sentTo} has an account, we sent a link to choose a new password. You can open it on any device.`} />
          <Button label="Use another email" variant="secondary" full onPress={() => setSentTo(undefined)} />
        </>
      ) : (
        <>
          <Txt color="neutralText">Enter your email. We will send you a link to choose a new password.</Txt>
          {error && <Notice>{error}</Notice>}
          <Form>
            <FormInput control={control} name="email" label="Email" kind="email" check={isEmail} onSend={send} />
            <Button label="Send the link" full onPress={send} loading={formState.isSubmitting} />
          </Form>
        </>
      )}
    </Page>
  );
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Form } from '@/components/browser/Form';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormInput';
import { Notice } from '@/components/ui/Notice';
import { goBack, Page } from '@/components/ui/Page';
import { changePassword, minPassword } from '@/lib/auth';
import { useSession } from '@/lib/session';
import { toast } from '@/lib/toast';
import { isNewPassword, required } from '@/lib/validate';

export default function ChangePasswordScreen() {
  const session = useSession();
  const [error, setError] = useState<string>();
  const { control, handleSubmit, formState, setError: setFieldError } = useForm({ defaultValues: { current: '', password: '' } });

  const send = handleSubmit(async (v) => {
    if (session.status !== 'user') return;
    setError(undefined);
    const problem = await changePassword(session.email, v.current, v.password);
    if (problem.current) return setFieldError('current', { message: problem.current }, { shouldFocus: true });
    if (problem.error) return setError(problem.error);
    toast.success('Password changed');
    goBack('/account/settings');
  });

  return (
    <Page title="Change password" back="/account/settings" narrow>
      {error && <Notice>{error}</Notice>}
      <Form>
        <FormInput control={control} name="current" label="Current password" kind="current-password" check={required('Enter your current password')} onSend={send} />
        <FormInput control={control} name="password" label="New password" kind="new-password" hint={`At least ${minPassword} characters`} check={isNewPassword} onSend={send} />
        <Button label="Save password" full onPress={send} loading={formState.isSubmitting} />
      </Form>
    </Page>
  );
}

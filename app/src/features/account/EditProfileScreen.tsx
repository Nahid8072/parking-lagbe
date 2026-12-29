import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Form } from '@/components/browser/Form';
import { LoadingPage } from '@/components/nav/LoadingPage';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormInput';
import { ErrorState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { goBack, Page } from '@/components/ui/Page';
import { errorText } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { fullPhone, isPhone, localPhone, required } from '@/lib/validate';

import { useProfile, useSaveProfile, type Profile } from './api';

const title = 'Edit profile';

export default function EditProfileScreen() {
  const { data, error, refetch } = useProfile();
  if (data) return <EditForm profile={data} />;
  if (!error) return <LoadingPage title={title} narrow />;
  return (
    <Page title={title} back="/profile" narrow>
      <ErrorState text={errorText(error)} onRetry={refetch} />
    </Page>
  );
}

function EditForm({ profile }: { profile: Profile }) {
  const save = useSaveProfile();
  const [error, setError] = useState<string>();
  const { control, handleSubmit, formState } = useForm({ defaultValues: { fullName: profile.full_name, phone: localPhone(profile.phone ?? '') } });

  const send = handleSubmit(async (v) => {
    setError(undefined);
    try {
      await save.mutateAsync({ full_name: v.fullName, phone: fullPhone(v.phone) });
    } catch (e) {
      return setError(errorText(e));
    }
    toast.success('Profile saved');
    goBack('/profile');
  });

  return (
    <Page title={title} back="/profile" narrow>
      {error && <Notice>{error}</Notice>}
      <Form>
        <FormInput control={control} name="fullName" label="Full name" autoComplete="name" maxLength={120} check={required('Enter your name')} onSend={send} />
        <FormInput control={control} name="phone" label="Mobile number (optional)" kind="tel" placeholder="01712-345678" check={isPhone} onSend={send} />
        <Button label="Save" full onPress={send} loading={formState.isSubmitting} />
      </Form>
    </Page>
  );
}

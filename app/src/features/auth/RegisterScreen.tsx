import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { Form } from '@/components/browser/Form';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Choices } from '@/components/ui/Choices';
import { FormInput } from '@/components/ui/FormInput';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { minPassword, register } from '@/lib/auth';
import { safeNext, withNext } from '@/lib/next';
import { fullPhone, isEmail, isNewPassword, isPhone, required } from '@/lib/validate';
import { space } from '@/theme';

import { CheckEmail } from './CheckEmail';

const roles = [
  { value: 'user', label: 'Find parking' },
  { value: 'owner', label: 'Rent out my garage' },
] as const;

export default function RegisterScreen() {
  const next = safeNext(useLocalSearchParams<{ next?: string }>().next);
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const { control, handleSubmit, formState } = useForm({
    defaultValues: { fullName: '', email: '', phone: '', password: '', role: 'user' as 'user' | 'owner', consent: false },
  });

  const send = handleSubmit(async (v) => {
    setError(undefined);
    const email = v.email.trim();
    const problem = await register({ fullName: v.fullName.trim(), email, password: v.password, phone: fullPhone(v.phone), role: v.role }, next);
    if (problem) setError(problem);
    else setSentTo(email);
  });

  if (sentTo) return <CheckEmail email={sentTo} next={next} onBack={() => router.replace(withNext('/sign-in', next))} />;

  return (
    <Page title="Create an account" back="/sign-in" narrow>
      <Form>
        <Controller
          control={control}
          name="role"
          render={({ field }) => <Choices label="I want to" options={roles} value={field.value} onChange={field.onChange} hint="You cannot change this later." />}
        />
        <FormInput control={control} name="fullName" label="Full name" autoComplete="name" maxLength={120} check={required('Enter your name')} onSend={send} />
        <FormInput control={control} name="email" label="Email" kind="email" check={isEmail} onSend={send} />
        <FormInput control={control} name="phone" label="Mobile number (optional)" kind="tel" placeholder="01712-345678" check={isPhone} onSend={send} />
        <FormInput control={control} name="password" label="Password" kind="new-password" hint={`At least ${minPassword} characters`} check={isNewPassword} onSend={send} />
        <Controller
          control={control}
          name="consent"
          rules={{ validate: (v) => v || 'Please agree before you continue' }}
          render={({ field, fieldState }) => (
            <Checkbox label="I agree to the terms and the privacy notice" checked={field.value} onChange={field.onChange} error={fieldState.error?.message} />
          )}
        />
        <View style={styles.links}>
          <Button label="Read the terms" variant="plain" href="/terms" />
          <Button label="Read the privacy notice" variant="plain" href="/privacy" />
        </View>
        {error && <Notice>{error}</Notice>}
        <Button label="Create account" full onPress={send} loading={formState.isSubmitting} />
      </Form>
      <Button label="I already have an account" variant="plain" full href={withNext('/sign-in', next)} />
    </Page>
  );
}

const styles = StyleSheet.create({ links: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm } });

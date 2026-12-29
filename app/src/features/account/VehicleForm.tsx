import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { Form } from '@/components/browser/Form';
import { Button } from '@/components/ui/Button';
import { Choices } from '@/components/ui/Choices';
import { FormInput } from '@/components/ui/FormInput';
import { Notice } from '@/components/ui/Notice';
import { goBack } from '@/components/ui/Page';
import { ApiError, errorText } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { required } from '@/lib/validate';

import { useSaveVehicle, vehicleTypes, type Vehicle, type VehicleInput } from './api';

/** For a new vehicle, or to change `vehicle`. */
export function VehicleForm({ vehicle }: { vehicle?: Vehicle }) {
  const save = useSaveVehicle(vehicle?.id);
  const [error, setError] = useState<string>();
  const { control, handleSubmit, formState, setError: setFieldError } = useForm<VehicleInput>({
    defaultValues: {
      vehicle_type: vehicle?.vehicle_type ?? 'car',
      registration_number: vehicle?.registration_number ?? '',
      brand: vehicle?.brand ?? '',
      model: vehicle?.model ?? '',
      color: vehicle?.color ?? '',
    },
  });

  const send = handleSubmit(async (v) => {
    setError(undefined);
    try {
      await save.mutateAsync(v);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'vehicle_exists') return setFieldError('registration_number', { message: e.message }, { shouldFocus: true });
      return setError(errorText(e));
    }
    toast.success(vehicle ? 'Vehicle saved' : 'Vehicle added');
    goBack('/vehicles');
  });

  return (
    <Form>
      <Controller control={control} name="vehicle_type" render={({ field }) => <Choices label="Type" options={vehicleTypes} value={field.value} onChange={field.onChange} />} />
      <FormInput
        control={control}
        name="registration_number"
        label="Registration number"
        placeholder="DHAKA METRO-GA 12-3456"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        maxLength={40}
        check={required('Enter the registration number')}
        onSend={send}
      />
      <FormInput control={control} name="brand" label="Brand (optional)" autoComplete="off" maxLength={60} onSend={send} />
      <FormInput control={control} name="model" label="Model (optional)" autoComplete="off" maxLength={60} onSend={send} />
      <FormInput control={control} name="color" label="Colour (optional)" autoComplete="off" maxLength={60} onSend={send} />
      {error && <Notice>{error}</Notice>}
      <Button label={vehicle ? 'Save' : 'Add vehicle'} full onPress={send} loading={formState.isSubmitting} />
    </Form>
  );
}

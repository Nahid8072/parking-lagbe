import { Stack } from 'expo-router';

import { GarageFormProvider } from '@/features/garage/GarageFormProvider';
import { stackOptions } from '@/lib/web';

export default function NewGarageLayout() {
  return (
    <GarageFormProvider>
      <Stack screenOptions={stackOptions} />
    </GarageFormProvider>
  );
}

import { Stack } from 'expo-router';

import { Guard } from '@/components/nav/Guard';
import { stackOptions } from '@/lib/web';

export default function VehiclesLayout() {
  return (
    <Guard role="user">
      <Stack screenOptions={stackOptions} />
    </Guard>
  );
}

import { Stack } from 'expo-router';

import { Guard } from '@/components/nav/Guard';
import { stackOptions } from '@/lib/web';

export default function OwnerLayout() {
  return (
    <Guard role="owner">
      <Stack screenOptions={stackOptions} />
    </Guard>
  );
}

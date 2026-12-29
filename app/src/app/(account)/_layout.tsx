import { Stack } from 'expo-router';

import { Guard } from '@/components/nav/Guard';
import { stackOptions } from '@/lib/web';

export default function AccountLayout() {
  return (
    <Guard>
      <Stack screenOptions={stackOptions} />
    </Guard>
  );
}

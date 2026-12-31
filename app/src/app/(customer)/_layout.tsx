import { Stack, usePathname } from 'expo-router';

import { CustomerGuard } from '@/components/nav/Guard';
import { useSession } from '@/lib/session';
import { useLiveBookings } from '@/lib/useLiveBookings';
import { stackOptions } from '@/lib/web';

export default function CustomerLayout() {
  const session = useSession();
  const showsBookings = /^\/(bookings|payment)\b/.test(usePathname());
  return (
    <CustomerGuard>
      {session.status === 'user' && showsBookings && <LiveBookings userId={session.id} />}
      <Stack screenOptions={stackOptions} />
    </CustomerGuard>
  );
}

/** One connection for the list and the booking pages together. */
function LiveBookings({ userId }: { userId: string }) {
  useLiveBookings(userId);
  return null;
}

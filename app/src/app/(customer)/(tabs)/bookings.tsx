import { SignedInOnly } from '@/components/nav/SignedInOnly';
import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function BookingsScreen() {
  return (
    <SignedInOnly title="Bookings" icon="calendar" text="Sign in to see your bookings.">
      <Page title="Bookings">
        <EmptyState icon="calendar" title="No bookings yet" text="Your bookings will show here." action={{ label: 'Find parking', href: '/map' }} />
      </Page>
    </SignedInOnly>
  );
}

import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function BookingsScreen() {
  return (
    <Page title="Bookings">
      <EmptyState icon="calendar" title="No bookings yet" text="Your bookings will show here." action={{ label: 'Find parking', href: '/map' }} />
    </Page>
  );
}

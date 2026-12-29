import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function OwnerBookingsScreen() {
  return (
    <Page title="Bookings">
      <EmptyState icon="calendar" title="No bookings yet" text="Bookings for your garages will show here." />
    </Page>
  );
}

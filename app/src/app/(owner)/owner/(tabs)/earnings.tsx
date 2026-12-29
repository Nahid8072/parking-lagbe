import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function EarningsScreen() {
  return (
    <Page title="Earnings">
      <EmptyState icon="wallet" title="No earnings yet" text="Paid bookings will show here." />
    </Page>
  );
}

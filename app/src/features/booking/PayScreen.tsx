import { useLocalSearchParams, type Href } from 'expo-router';

import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

/** Step 9 builds the payment here. */
export default function PayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const booking = `/bookings/${id}` as Href;
  return (
    <Page title="Pay" back={booking} narrow>
      <EmptyState icon="wallet" title="Payment is not ready yet" text="You will be able to pay for your booking here." action={{ label: 'Back to the booking', href: booking }} />
    </Page>
  );
}

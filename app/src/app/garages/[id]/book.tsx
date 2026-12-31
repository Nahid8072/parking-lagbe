import { useLocalSearchParams, type Href } from 'expo-router';

import { Guard } from '@/components/nav/Guard';
import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

// Step 8 builds the booking here. Guests already sign in first and return to the same time.
export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Guard role="user">
      <Page title="Book" back={`/garages/${id}` as Href} narrow>
        <EmptyState icon="calendar" title="Booking is not ready yet" text="You will be able to book this garage here." />
      </Page>
    </Guard>
  );
}

import { SignedInOnly } from '@/components/nav/SignedInOnly';
import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function NotificationsScreen() {
  return (
    <SignedInOnly title="Notifications" icon="bell" text="Sign in to see news about your bookings.">
      <Page title="Notifications">
        <EmptyState icon="bell" title="No notifications yet" text="News about your bookings will show here." />
      </Page>
    </SignedInOnly>
  );
}

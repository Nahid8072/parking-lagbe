import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function NotificationsScreen() {
  return (
    <Page title="Notifications">
      <EmptyState icon="bell" title="No notifications yet" text="News about your bookings will show here." />
    </Page>
  );
}

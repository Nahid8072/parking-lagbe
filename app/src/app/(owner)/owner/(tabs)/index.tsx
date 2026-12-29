import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function DashboardScreen() {
  return (
    <Page title="Dashboard">
      <EmptyState icon="layout-dashboard" title="Nothing to do today" text="Bookings that need you will show here." action={{ label: 'See my garages', href: '/owner/garages' }} />
    </Page>
  );
}

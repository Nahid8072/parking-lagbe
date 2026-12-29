import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function GaragesScreen() {
  return (
    <Page title="Garages">
      <EmptyState icon="warehouse" title="No garages yet" text="Your garages will show here." />
    </Page>
  );
}

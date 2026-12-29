import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';

export default function MapScreen() {
  return (
    <Page title="Map">
      <EmptyState icon="map" title="The map is not ready yet" text="Garages near you will show here." />
    </Page>
  );
}

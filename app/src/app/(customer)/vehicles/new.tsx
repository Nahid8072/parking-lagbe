import { Page } from '@/components/ui/Page';
import { VehicleForm } from '@/features/account/VehicleForm';

export default function NewVehicleScreen() {
  return (
    <Page title="Add a vehicle" back="/vehicles" narrow>
      <VehicleForm />
    </Page>
  );
}

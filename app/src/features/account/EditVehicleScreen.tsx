import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { overlaysClosed } from '@/components/browser/overlays';
import { LoadingPage } from '@/components/nav/LoadingPage';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { goBack, Page } from '@/components/ui/Page';
import { ApiError, errorText } from '@/lib/errors';
import { toast } from '@/lib/toast';

import { useDeleteVehicle, useVehicle, type Vehicle } from './api';
import { VehicleForm } from './VehicleForm';

const title = 'Edit vehicle';

export default function EditVehicleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refetch } = useVehicle(id);
  if (data) return <Edit vehicle={data} />;
  if (!error) return <LoadingPage title={title} narrow />;
  return (
    <Page title={title} back="/vehicles" narrow>
      {error instanceof ApiError && error.status === 404 ? (
        <EmptyState icon="car" title="We could not find this vehicle" text="It may have been deleted." action={{ label: 'My vehicles', href: '/vehicles' }} />
      ) : (
        <ErrorState text={errorText(error)} onRetry={refetch} />
      )}
    </Page>
  );
}

function Edit({ vehicle }: { vehicle: Vehicle }) {
  const [asking, setAsking] = useState(false);
  const remove = useDeleteVehicle(vehicle.id);

  async function confirm() {
    try {
      await remove.mutateAsync();
    } catch (e) {
      toast.error(errorText(e));
      return setAsking(false);
    }
    setAsking(false);
    await overlaysClosed();
    toast.success('Vehicle deleted');
    goBack('/vehicles');
  }

  return (
    <Page title={title} back="/vehicles" narrow>
      <VehicleForm vehicle={vehicle} />
      <Button label="Delete vehicle" variant="plain" full onPress={() => setAsking(true)} />
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        title="Delete this vehicle?"
        message={`${vehicle.registration_number} will be removed from your account. Bookings you made with it stay.`}
        confirmLabel="Delete vehicle"
        onConfirm={confirm}
        danger
      />
    </Page>
  );
}

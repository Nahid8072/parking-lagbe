import { Stack, useLocalSearchParams } from 'expo-router';

import { LoadingPage } from '@/components/nav/LoadingPage';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { ApiError, errorText } from '@/lib/errors';
import { stackOptions } from '@/lib/web';

import { useGarage } from './api';
import { GarageFormProvider } from './GarageFormProvider';

const title = 'Edit garage';

export default function EditGarageLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refetch } = useGarage(id);
  if (data) {
    return (
      <GarageFormProvider key={id} garage={data}>
        <Stack screenOptions={stackOptions} />
      </GarageFormProvider>
    );
  }
  if (!error) return <LoadingPage title={title} narrow />;
  return (
    <Page title={title} back="/owner/garages" narrow>
      {error instanceof ApiError && error.status === 404 ? (
        <EmptyState icon="warehouse" title="You cannot edit this garage" text="It does not exist, or it belongs to another account." action={{ label: 'My garages', href: '/owner/garages' }} />
      ) : (
        <ErrorState text={errorText(error)} onRetry={refetch} />
      )}
    </Page>
  );
}

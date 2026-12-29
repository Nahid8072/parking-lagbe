import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { Txt } from '@/components/ui/Txt';
import { errorText } from '@/lib/errors';
import { space } from '@/theme';

import { useVehicles, vehicleTypeLabel, type Vehicle } from './api';

export default function VehiclesScreen() {
  const { data, error, refetch } = useVehicles();
  return (
    <Page title="My vehicles" back="/profile" narrow>
      {data?.length === 0 && (
        <EmptyState icon="car" title="No vehicles yet" text="Add one, so you can choose it when you book." action={{ label: 'Add a vehicle', href: '/vehicles/new' }} />
      )}
      {data?.map((v) => (
        <VehicleCard key={v.id} vehicle={v} />
      ))}
      {!!data?.length && <Button label="Add a vehicle" icon="plus" full href="/vehicles/new" />}
      {!data && error && <ErrorState text={errorText(error)} onRetry={refetch} />}
      {!data && !error && (
        <Loading>
          <Card>
            <Skeleton width="70%" height={24} />
            <Skeleton width="50%" height={20} />
          </Card>
        </Loading>
      )}
    </Page>
  );
}

function VehicleCard({ vehicle: v }: { vehicle: Vehicle }) {
  const details = [vehicleTypeLabel(v.vehicle_type), [v.brand, v.model].filter(Boolean).join(' '), v.color].filter(Boolean).join(', ');
  return (
    <Card href={`/vehicles/${v.id}`}>
      <View style={styles.row}>
        <View style={styles.words}>
          <Txt variant="cardTitle" numberOfLines={2}>
            {v.registration_number}
          </Txt>
          <Txt variant="small" color="neutralText" numberOfLines={2}>
            {details}
          </Txt>
        </View>
        <Icon name="chevron-right" size={20} color="secondaryText" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  words: { flex: 1, minWidth: 0 },
});

import type { Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { overlaysClosed } from '@/components/browser/overlays';
import { Icon, type IconName } from '@/components/browser/Icon';
import { Photo } from '@/components/browser/Photo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Txt } from '@/components/ui/Txt';
import { vehicleTypeLabel } from '@/features/account/api';
import { errorText } from '@/lib/errors';
import { formatBDT, formatHours } from '@/lib/format';
import { canPay, payLabel } from '@/features/booking/payChoice';
import { ReviewsButton } from '@/features/review/ReviewsButton';
import { toast } from '@/lib/toast';
import { data as attributes } from '@/lib/web';
import { space } from '@/theme';

import { useGarages, useSaveGarage, type Garage } from './api';
import { photoUrl } from './photo';

const add = '/owner/garages/new' as Href;

export default function GaragesScreen() {
  const { data, error, refetch } = useGarages();
  return (
    <Page title="Garages">
      {data?.length === 0 && <EmptyState icon="warehouse" title="No garages yet" text="Add one, and drivers can book its spaces." action={{ label: 'Add a garage', href: add }} />}
      {!!data?.length && (
        <>
          <Button label="Add a garage" icon="plus" full href={add} />
          <View {...attributes({ grid: '' })}>
            {data.map((g) => (
              <GarageCard key={g.id} garage={g} />
            ))}
          </View>
        </>
      )}
      {!data && error && <ErrorState text={errorText(error)} onRetry={refetch} />}
      {!data && !error && (
        <Loading>
          <View {...attributes({ grid: '' })}>
            <Card>
              <Photo alt="" />
              <Skeleton width="70%" height={24} />
              <Skeleton width="90%" height={20} />
              <Skeleton width="50%" height={20} />
            </Card>
          </View>
        </Loading>
      )}
    </Page>
  );
}

function GarageCard({ garage: g }: { garage: Garage }) {
  const [asking, setAsking] = useState(false);
  const save = useSaveGarage(g.id);

  async function setOpen(is_active: boolean) {
    try {
      await save.mutateAsync({ is_active });
    } catch (e) {
      toast.error(errorText(e));
      return setAsking(false);
    }
    setAsking(false);
    await overlaysClosed();
    toast.success(is_active ? `${g.name} is open` : `${g.name} is closed`);
  }

  return (
    <Card>
      <Photo src={g.image_path ? photoUrl(g.image_path, 'small') : undefined} alt={`Photo of ${g.name}`} />
      <StatusBadge status={g.is_suspended ? 'suspended' : g.is_active ? 'open' : 'closed'} label={g.is_suspended ? 'Suspended. Drivers cannot book it' : undefined} />
      <View>
        <Txt variant="cardTitle" headingLevel={2} numberOfLines={2}>
          {g.name}
        </Txt>
        <Txt variant="small" color="neutralText" numberOfLines={2}>
          {[g.address, g.area, g.district].join(', ')}
        </Txt>
      </View>
      <Txt variant="cardTitle">{formatBDT(g.price_per_hour)} per hour</Txt>
      <View style={styles.facts}>
        <Fact icon="car">{`${g.spaces_left} of ${g.total_spaces} ${g.total_spaces === 1 ? 'space' : 'spaces'} free now, for: ${vehicleTypeLabel(g.vehicle_type)}`}</Fact>
        <Fact icon="clock">{formatHours(g.open_time, g.close_time)}</Fact>
        <Fact icon="wallet">{payLabel(g)}</Fact>
        <Fact icon="star">{g.review_count ? `${Number(g.avg_rating).toFixed(1)} from ${g.review_count} ${g.review_count === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}</Fact>
      </View>
      {!canPay(g) && <Notice tone="info">Drivers cannot book this garage, because online payment is not available yet. Edit it and let them pay at the garage.</Notice>}
      <View style={styles.buttons}>
        <Button label="Edit" aria={`Edit ${g.name}`} variant="secondary" icon="pencil" href={`/owner/garages/${g.id}/edit` as Href} />
        <Button label="Bookings" aria={`Bookings of ${g.name}`} variant="secondary" icon="calendar" href={`/owner/bookings?garage=${g.id}` as Href} />
        <ReviewsButton garage={g} named />
        {g.is_active ? (
          <Button label="Close" aria={`Close ${g.name}`} variant="plain" onPress={() => setAsking(true)} />
        ) : (
          <Button label="Open" aria={`Open ${g.name}`} variant="plain" onPress={() => setOpen(true)} />
        )}
      </View>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        title="Close this garage?"
        message={`Drivers cannot book ${g.name} until you open it again. Bookings that they already made stay.`}
        confirmLabel="Close garage"
        onConfirm={() => setOpen(false)}
      />
    </Card>
  );
}

function Fact({ icon, children }: { icon: IconName; children: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={20} color="secondaryText" />
      <Txt variant="small" style={styles.words}>
        {children}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { gap: space.xs },
  fact: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  words: { flex: 1 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingTop: space.xs },
});

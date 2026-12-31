import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Photo } from '@/components/browser/Photo';
import { ActionBar } from '@/components/ui/ActionBar';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Txt } from '@/components/ui/Txt';
import { vehicleTypeLabel } from '@/features/account/api';
import { cannotPay, canPay, payLabel } from '@/features/booking/payChoice';
import { photoUrl } from '@/features/garage/photo';
import { ReviewsButton } from '@/features/review/ReviewsButton';
import { metresBetween } from '@/lib/distance';
import { ApiError, errorText } from '@/lib/errors';
import { formatBDT, formatHours } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import { data as attributes } from '@/lib/web';
import { space } from '@/theme';

import { useDetails, type Details } from './api';
import { distanceLabel, Fact, garageHref, ratingLabel, spacesLabel } from './GarageCard';
import { useCannotBook } from './GarageSheet';
import { lastOrigin } from './origin';
import { hoursLabel, readPeriod, type Period } from './period';
import { PeriodButton } from './PeriodButton';

/** Everything about one garage, for guests too. */
export default function GarageScreen() {
  const { id, day, from, to } = useLocalSearchParams<{ id: string; day?: string; from?: string; to?: string }>();
  const now = useNow();
  const period = now ? readPeriod({ day, from, to }, now) : null;
  const { data: g, error, refetch } = useDetails(id, period);
  if (g && period) return <Loaded garage={g} period={period} now={now} />;
  const gone = error instanceof ApiError && error.status === 404;
  return (
    <Page title="Garage" back="/map" narrow={960}>
      {gone && <EmptyState icon="warehouse" title="This garage is not taking bookings" text="It may be closed for now." action={{ label: 'Find another garage', href: '/map' }} />}
      {error && !gone && <ErrorState text={errorText(error)} onRetry={refetch} />}
      {!error && (
        <Loading>
          <View {...attributes({ grid: '' })}>
            <Photo alt="" />
            <View style={styles.words}>
              <Skeleton width="80%" height={32} />
              <Skeleton width="40%" height={24} />
              <Skeleton width="60%" height={24} />
            </View>
          </View>
        </Loading>
      )}
    </Page>
  );
}

function Loaded({ garage: g, period, now }: { garage: Details; period: Period; now: number }) {
  const why = useCannotBook({ closed: !g.is_open, full: !g.spaces_left, unpayable: !canPay(g) });
  const [origin] = useState(lastOrigin.get);
  const address = [g.address, g.area, g.district, g.postal_code].filter(Boolean).join(', ');
  return (
    <Page
      title={g.name}
      back="/map"
      narrow={960}
      header={<></>}
      bar={<ActionBar total={formatBDT(g.total_price)} note={why ?? `for ${hoursLabel(period)}`} label="Book now" disabled={!!why} href={garageHref(g.id, period, '/book')} />}
    >
      <View {...attributes({ grid: '' })}>
        <Photo src={g.image_path ? photoUrl(g.image_path, 'large') : undefined} alt={`Photo of ${g.name}`} now />
        <View style={styles.words}>
          <Txt variant="title" headingLevel={1}>
            {g.name}
          </Txt>
          <View style={styles.price}>
            <Txt variant="heading">{formatBDT(g.price_per_hour)} per hour</Txt>
            <StatusBadge status={!g.is_open ? 'closed' : g.spaces_left ? 'available' : 'full'} label={g.is_open ? spacesLabel(g.spaces_left) : 'Closed at this time'} />
          </View>
          {!canPay(g) && <Notice tone="info">{cannotPay}</Notice>}
          <PeriodButton period={period} now={now} onChange={(p) => router.setParams(p)} />
          <Fact icon="clock">{formatHours(g.open_time, g.close_time)}</Fact>
          <Fact icon="map-pin">{address}</Fact>
          {g.landmark && <Fact icon="info">{g.landmark}</Fact>}
          {origin && <Fact icon="locate">{distanceLabel(metresBetween(origin.position, g), origin.name)}</Fact>}
          <Fact icon="star">{ratingLabel(g)}</Fact>
          <Fact icon="car">{`${g.total_spaces} ${g.total_spaces === 1 ? 'space' : 'spaces'} in all, for: ${vehicleTypeLabel(g.vehicle_type)}`}</Fact>
          <Fact icon="wallet">{payLabel(g)}</Fact>
          <ReviewsButton garage={g} full />
          <Button
            label="Directions"
            variant="secondary"
            icon="navigation"
            full
            onPress={() => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${g.latitude},${g.longitude}`)}
          />
        </View>
      </View>
      {g.amenities.length > 0 && (
        <View style={styles.words}>
          <Txt variant="heading" headingLevel={2}>
            What it has
          </Txt>
          {g.amenities.map((a) => (
            <Fact key={a} icon="check">
              {a}
            </Fact>
          ))}
        </View>
      )}
      {g.description && (
        <View style={styles.words}>
          <Txt variant="heading" headingLevel={2}>
            About this garage
          </Txt>
          <Txt>{g.description}</Txt>
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  words: { gap: space.sm, minWidth: 0 },
  price: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md },
});

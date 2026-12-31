import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Txt } from '@/components/ui/Txt';
import { useGarages } from '@/features/garage/api';
import { keepInAddress } from '@/lib/address';
import { formatBDT, formatDhaka } from '@/lib/format';
import { space } from '@/theme';

import { paymentText, shortId, timesOf, useOwnerBookings, type OwnerBooking, type OwnerList } from './api';
import { BookingList } from './BookingList';
import { OwnerButtons } from './OwnerButtons';
import { TabRow } from './TabRow';

const tabs: { value: OwnerList; label: string; empty: string }[] = [
  { value: 'upcoming', label: 'Upcoming', empty: 'No upcoming bookings' },
  { value: 'active', label: 'Active', empty: 'Nobody is parked now' },
  { value: 'past', label: 'Past', empty: 'No past bookings' },
];

export default function OwnerBookingsScreen() {
  const params = useLocalSearchParams<{ tab?: string; garage?: string }>();
  const tab = tabs.find((t) => t.value === params.tab) ?? tabs[0];
  const { data: garages } = useGarages();
  const garage = garages?.find((g) => g.id === params.garage)?.id ?? '';
  // Until the garages are here, the address decides, so that nothing is loaded twice.
  const query = useOwnerBookings(tab.value, garages ? garage : (params.garage ?? ''));
  return (
    <Page title="Bookings">
      <TabRow label="Which bookings" tabs={tabs} value={tab.value} onChange={(value) => keepInAddress({ tab: value })} />
      {!!garages && garages.length > 1 && (
        <Select
          label="Garage"
          value={garage}
          onChange={(id) => keepInAddress({ garage: id })}
          options={[{ value: '', label: 'All garages' }, ...garages.map((g) => ({ value: g.id, label: g.name }))]}
        />
      )}
      <BookingList
        query={query}
        card={(b) => <OwnerCard booking={b} />}
        empty={<EmptyState icon="calendar" title={tab.empty} text={tab.value === 'upcoming' ? 'Bookings for your garages will show here.' : undefined} />}
      />
    </Page>
  );
}

/** The driver reads "Pay ৳90 at the garage", and the owner is the one who gets it. */
const ownerPaymentText = (b: OwnerBooking) => (b.payment_method === 'garage' && b.payment_status === 'pending' && (b.status === 'confirmed' || b.status === 'in_progress') ? 'The driver pays you' : paymentText(b));

function arrivalText(b: OwnerBooking) {
  if (b.no_show) return 'You did not record that the driver came, so the space was given free.';
  if (b.arrive_by) return `The space waits until ${formatDhaka(b.arrive_by, 'time')}. Press a button when the driver comes, or it is given free.`;
  return b.arrived ? 'The driver came.' : undefined;
}

function OwnerCard({ booking: b }: { booking: OwnerBooking }) {
  const arrival = arrivalText(b);
  return (
    <Card>
      <StatusBadge status={b.status} />
      <View>
        <Txt variant="cardTitle" headingLevel={2} numberOfLines={2}>
          {b.customer_name}
        </Txt>
        <Txt>{b.vehicle_number ?? 'No vehicle given'}</Txt>
      </View>
      <View>
        <Txt variant="label">{`${formatDhaka(b.start_time, 'date')}, ${timesOf(b)}`}</Txt>
        <Txt variant="small" color="neutralText" numberOfLines={2}>
          {b.garage_name}
        </Txt>
        <Txt variant="small" color="neutralText">{`Booking ID ${shortId(b.id)}`}</Txt>
      </View>
      <View style={styles.row}>
        <Txt variant="cardTitle">{formatBDT(b.total_price)}</Txt>
        <Txt variant="small" color="neutralText">
          {ownerPaymentText(b)}
        </Txt>
      </View>
      {arrival && <Txt variant="small">{arrival}</Txt>}
      <OwnerButtons booking={b} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
});

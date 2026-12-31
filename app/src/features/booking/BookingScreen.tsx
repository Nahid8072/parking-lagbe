import { useLocalSearchParams, type Href } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { ActionBar } from '@/components/ui/ActionBar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Txt } from '@/components/ui/Txt';
import { hours } from '@/features/search/period';
import { ApiError, errorText } from '@/lib/errors';
import { formatBDT, formatDhaka } from '@/lib/format';
import { useSecond } from '@/lib/useNow';
import { space } from '@/theme';

import { canCancel, deadlineHere, paymentLabel, shortId, timesOf, useBooking, type Booking, type BookingStatus } from './api';
import { CancelButton } from './CancelButton';
import { Lines } from './Lines';

const back = '/bookings' as Href;

/** Shown right after booking, and later from the list (PRD 15.8). */
export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refetch, dataUpdatedAt } = useBooking(id);
  if (data) return <Loaded booking={data} loadedAt={dataUpdatedAt} />;
  const missing = error instanceof ApiError && error.status === 404;
  return (
    <Page title="Booking" back={back} narrow>
      {missing && <EmptyState icon="calendar" title="We could not find this booking" action={{ label: 'My bookings', href: back }} />}
      {error && !missing && <ErrorState text={errorText(error)} onRetry={refetch} />}
      {!error && (
        <Loading>
          <View style={styles.loading}>
            <Skeleton height={148} />
            <Skeleton height={300} />
            <Skeleton height={48} />
          </View>
        </Loading>
      )}
    </Page>
  );
}

const titles: Record<BookingStatus, string> = {
  pending_payment: 'Pay to keep your space',
  confirmed: 'Your space is booked',
  in_progress: 'You are parked now',
  completed: 'Completed booking',
  cancelled: 'Cancelled booking',
  expired: 'Expired booking',
};

const next = (b: Booking): string =>
  ({
    pending_payment: '',
    confirmed: `Be there from ${formatDhaka(b.start_time, 'time')} and tell the guard your booking ID.`,
    in_progress: `Your time ends at ${formatDhaka(b.end_time, 'time')}.`,
    completed: 'This booking is over. Thank you for parking with us.',
    cancelled: 'The space was given back. You can book again at any time.',
    expired: 'Payment deadline has passed, so the space was given back.',
  })[b.status];

function Loaded({ booking: b, loadedAt }: { booking: Booking; loadedAt: number }) {
  const pending = b.status === 'pending_payment';
  const over = b.status === 'expired' || b.status === 'cancelled' || b.status === 'completed';
  const minutes = (Date.parse(b.end_time) - Date.parse(b.start_time)) / 60_000;
  const billed = Number(b.billable_hours);
  return (
    <Page
      title={titles[b.status]}
      back={back}
      narrow
      bar={pending && <ActionBar total={formatBDT(b.total_price)} note={`Pay by ${formatDhaka(b.payment_deadline, 'time')}`} label="Pay now" href={`/bookings/${b.id}/pay` as Href} />}
    >
      <Card>
        <StatusBadge status={b.status} />
        {pending ? <TimeLeft until={deadlineHere(b, loadedAt)} /> : <Txt>{next(b)}</Txt>}
      </Card>
      <View>
        <Txt variant="heading" headingLevel={2}>
          {b.garage_name}
        </Txt>
        <Txt color="neutralText">{[b.garage_address, b.garage_area, b.garage_district].join(', ')}</Txt>
      </View>
      {!over && (
        <Button
          label="Directions"
          variant="secondary"
          icon="navigation"
          full
          onPress={() => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`)}
        />
      )}
      <Lines
        lines={[
          ['Booking ID', shortId(b.id)],
          ['Date', formatDhaka(b.start_time, 'date')],
          ['Time', timesOf(b)],
          ['Duration', billed * 60 === minutes ? hours(billed) : `${Math.floor(minutes / 60)} h ${minutes % 60} min, paid as ${hours(billed)}`],
          ['Vehicle', b.vehicle_number],
          ['Price per hour', formatBDT(b.hourly_rate)],
          ['Total', formatBDT(b.total_price)],
          ['Payment', paymentLabel[b.payment_status]],
          ['Pay by', pending ? formatDhaka(b.payment_deadline) : null],
        ]}
      />
      {over && <Button label="Book again" full href={`/garages/${b.garage_id}` as Href} />}
      {canCancel(b) && <CancelButton booking={b} full />}
    </Page>
  );
}

/** Only shows the time. The service ends the booking, and then this page changes. */
function TimeLeft({ until }: { until: number }) {
  const now = useSecond();
  const left = now && Math.max(0, Math.ceil((until - now) / 1000));
  if (now && !left) return <Txt color="dangerText">Payment deadline has passed</Txt>;
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(left / 3600);
  return (
    <View>
      <Txt variant="title" role="timer" aria-label="Time left to pay" style={styles.digits}>
        {now ? `${h ? `${h}:` : ''}${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}` : ' '}
      </Txt>
      <Txt>left to pay. After that the space is free for others.</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { gap: space.lg },
  digits: { fontVariant: ['tabular-nums'] },
});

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
import { usePaymentsOf } from '@/features/payment/api';
import { canReview } from '@/features/review/api';
import { Stars } from '@/features/review/Stars';
import { WriteReview } from '@/features/review/WriteReview';
import { hours } from '@/features/search/period';
import { ApiError, errorText } from '@/lib/errors';
import { formatBDT, formatDhaka } from '@/lib/format';
import { space } from '@/theme';

import { canCancel, deadlineHere, paymentText, shortId, timesOf, useBooking, type Booking, type BookingStatus } from './api';
import { CancelButton } from './CancelButton';
import { Lines } from './Lines';
import { payingOwner } from './payChoice';
import { TimeLeft } from './TimeLeft';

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

const titleOf = (b: Booking) => (b.no_show ? 'Your space was given back' : b.status === 'in_progress' && b.arrive_by ? 'Your space is waiting' : titles[b.status]);

function next(b: Booking): string {
  if (b.no_show) return 'The owner did not record that you came, so the space was given back. If you were there, ask the owner to press “Driver is here”.';
  if (b.arrive_by) {
    const pay = `Pay ${formatBDT(b.total_price)} to the owner with ${payingOwner}.`;
    const until = formatDhaka(b.arrive_by, 'time');
    return b.status === 'confirmed'
      ? `Be there by ${until}, or the space is given to someone else. ${pay}`
      : `Your space waits until ${until}. When you are there, ask the owner to press “Driver is here”. ${pay}`;
  }
  if (b.status === 'completed' && b.payment_method === 'garage' && b.payment_status === 'pending') return 'This booking is over. If you paid, ask the owner to record it. Then you can write a review.';
  return {
    pending_payment: '',
    confirmed: `Be there from ${formatDhaka(b.start_time, 'time')} and tell the guard your booking ID.`,
    in_progress: `Your time ends at ${formatDhaka(b.end_time, 'time')}.`,
    completed: 'This booking is over. Thank you for parking with us.',
    cancelled: 'The space was given back. You can book again at any time.',
    expired: 'Payment deadline has passed, so the space was given back.',
  }[b.status];
}

function Loaded({ booking: b, loadedAt }: { booking: Booking; loadedAt: number }) {
  const pending = b.status === 'pending_payment';
  const over = b.status === 'expired' || b.status === 'cancelled' || b.status === 'completed';
  const minutes = (Date.parse(b.end_time) - Date.parse(b.start_time)) / 60_000;
  const billed = Number(b.billable_hours);
  // Money that came too late, or that a person has to look at, is known only to payment-service.
  const { data } = usePaymentsOf(b.id, b.payment_method === 'online' && b.payment_status === 'pending');
  const payment = data?.payments.some((p) => p.refund === 'started')
    ? 'Refund on its way'
    : data?.payments.some((p) => p.refund === 'done')
      ? 'Refunded'
      : data?.payments.some((p) => p.held)
        ? 'We are checking your payment'
        : paymentText(b);
  return (
    <Page
      title={titleOf(b)}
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
      {canReview(b) && <WriteReview booking={b} full />}
      {b.review_rating !== null && (
        <Card>
          <Txt variant="cardTitle" headingLevel={2}>
            Review submitted
          </Txt>
          <Stars rating={b.review_rating} />
          {b.review_comment && <Txt>{b.review_comment}</Txt>}
        </Card>
      )}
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
          ['Payment', payment],
          ['Be there by', b.arrive_by && formatDhaka(b.arrive_by)],
          ['Pay by', pending ? formatDhaka(b.payment_deadline) : null],
        ]}
      />
      {over && <Button label="Book again" variant={canReview(b) ? 'secondary' : 'primary'} full href={`/garages/${b.garage_id}` as Href} />}
      {canCancel(b) && <CancelButton booking={b} full />}
    </Page>
  );
}

const styles = StyleSheet.create({
  loading: { gap: space.lg },
});

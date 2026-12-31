import { useLocalSearchParams, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { Tick } from '@/components/browser/Tick';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { Txt } from '@/components/ui/Txt';
import { shortId, timesOf, useRefreshBookings, type Booking } from '@/features/booking/api';
import { Lines } from '@/features/booking/Lines';
import { ApiError, errorText } from '@/lib/errors';
import { formatBDT, formatDhaka } from '@/lib/format';
import { colors, radius, space } from '@/theme';

import { usePayment, type Payment } from './api';
import { outcome, type Outcome } from './outcome';
import { TestNotice } from './TestNotice';

const bookings = '/bookings' as Href;

/** Where people return to after the gateway's page, or whenever they open this address again. */
export default function PaymentScreen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const { data, error, refetch } = usePayment(id);
  if (data) return <Loaded payment={data.payment} booking={data.booking} result={outcome(data.payment, data.booking, from, data.waited)} />;
  const missing = error instanceof ApiError && error.status === 404;
  return (
    <Page title="Payment" back={bookings} narrow>
      {missing && <EmptyState icon="wallet" title="We could not find this payment" action={{ label: 'My bookings', href: bookings }} />}
      {error && !missing && <ErrorState text={errorText(error)} onRetry={refetch} />}
      {!error && (
        <Loading>
          <View style={styles.loading}>
            <Skeleton height={140} />
            <Skeleton height={180} />
            <Skeleton height={48} />
          </View>
        </Loading>
      )}
    </Page>
  );
}

const fills = { wait: 'lightLavender', done: 'successFill', info: 'infoFill', bad: 'dangerFill' } as const satisfies Record<Outcome['look'], keyof typeof colors>;

function Loaded({ payment: p, booking: b, result }: { payment: Payment; booking: Booking; result: Outcome }) {
  const refresh = useRefreshBookings();
  // The lists and the booking page were loaded before the payment.
  useEffect(refresh, [p.status, p.refund, b.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const booking = `/bookings/${b.id}` as Href;
  return (
    <Page
      title={result.title}
      back={booking}
      narrow
      header={
        <View role="status" style={styles.result}>
          <View style={[styles.circle, { backgroundColor: colors[fills[result.look]] }]}>
            {result.look === 'wait' && <Spinner size={32} color="deepPurple" />}
            {result.look === 'done' && <Tick size={36} />}
            {result.look === 'info' && <Icon name="info" size={32} color="infoText" />}
            {result.look === 'bad' && <Icon name="triangle-alert" size={32} color="dangerText" />}
          </View>
          <Txt variant="title" headingLevel={1} align="center">
            {result.title}
          </Txt>
          <Txt color="neutralText" align="center">
            {result.text}
          </Txt>
        </View>
      }
    >
      {p.test && <TestNotice />}
      <Lines
        lines={[
          ['Garage', b.garage_name],
          ['Date', formatDhaka(b.start_time, 'date')],
          ['Time', timesOf(b)],
          ['Amount', formatBDT(p.amount)],
          ['Booking ID', shortId(b.id)],
          ['Payment ID', shortId(p.id)],
        ]}
      />
      {result.action === 'pay' && <Button label="Pay again" full href={`/bookings/${b.id}/pay` as Href} />}
      {result.action === 'again' && <Button label="Book again" full href={`/garages/${b.garage_id}` as Href} />}
      <Button label="See the booking" variant={result.action ? 'plain' : 'primary'} full href={booking} />
    </Page>
  );
}

const styles = StyleSheet.create({
  loading: { gap: space.lg },
  result: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
  circle: { width: 72, height: 72, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});

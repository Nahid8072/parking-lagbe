import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { leaveFor } from '@/components/browser/leave';
import { ActionBar } from '@/components/ui/ActionBar';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { Txt } from '@/components/ui/Txt';
import { deadlineHere, refundRule, shortId, timesOf, useBooking, useRefreshBookings, type Booking } from '@/features/booking/api';
import { Lines } from '@/features/booking/Lines';
import { TimeLeft } from '@/features/booking/TimeLeft';
import { ApiError, errorText } from '@/lib/errors';
import { formatBDT, formatDhaka } from '@/lib/format';
import { space } from '@/theme';

import { usePaymentsOf, useStartPayment } from './api';
import { TestNotice } from './TestNotice';

/** The last page before the gateway's own (PRD 16.3). */
export default function PayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const booking = useBooking(id);
  const payments = usePaymentsOf(id);
  const back = `/bookings/${id}` as Href;
  if (booking.data && payments.data) return <Loaded booking={booking.data} loadedAt={booking.dataUpdatedAt} test={payments.data.test} back={back} />;
  const error = booking.error ?? payments.error;
  const missing = error instanceof ApiError && error.status === 404;
  return (
    <Page title="Pay" back={back} narrow>
      {missing && <EmptyState icon="calendar" title="We could not find this booking" action={{ label: 'My bookings', href: '/bookings' as Href }} />}
      {error && !missing && <ErrorState text={errorText(error)} onRetry={() => Promise.all([booking.refetch(), payments.refetch()])} />}
      {!error && (
        <Loading>
          <View style={styles.loading}>
            <Skeleton height={112} />
            <Skeleton height={180} />
            <Skeleton height={48} />
          </View>
        </Loading>
      )}
    </Page>
  );
}

function Loaded({ booking: b, loadedAt, test, back }: { booking: Booking; loadedAt: number; test: boolean; back: Href }) {
  const start = useStartPayment();
  const refresh = useRefreshBookings();
  const [problem, setProblem] = useState('');

  async function pay() {
    setProblem('');
    try {
      const { payment_id, url } = await start.mutateAsync(b.id);
      if (url) await leaveFor(url);
      else router.replace(`/payment/${payment_id}` as Href); // an earlier attempt went through
    } catch (e) {
      setProblem(errorText(e));
    }
    refresh(); // the booking may be over, or paid by the time the person comes back
  }

  if (b.status !== 'pending_payment') {
    const paid = b.payment_status === 'paid';
    const garage = b.payment_method === 'garage';
    return (
      <Page title="Pay" back={back} narrow>
        <EmptyState
          icon={paid ? 'circle-check' : garage ? 'warehouse' : 'clock'}
          title={paid ? 'This booking is paid' : garage ? 'You pay for this booking at the garage' : 'This booking can no longer be paid'}
          text={b.status === 'expired' && !garage ? 'Payment deadline has passed, so the space was given back.' : undefined}
          action={{ label: 'See the booking', href: back }}
        />
      </Page>
    );
  }
  return (
    <Page title="Pay" back={back} narrow bar={<ActionBar total={formatBDT(b.total_price)} note={`Pay by ${formatDhaka(b.payment_deadline, 'time')}`} label="Continue to payment" onPress={pay} />}>
      {problem !== '' && <Notice>{problem}</Notice>}
      {test && <TestNotice />}
      <Card>
        <TimeLeft until={deadlineHere(b, loadedAt)} />
      </Card>
      <Lines
        lines={[
          ['Garage', b.garage_name],
          ['Date', formatDhaka(b.start_time, 'date')],
          ['Time', timesOf(b)],
          ['Booking ID', shortId(b.id)],
          ['Total', formatBDT(b.total_price)],
        ]}
      />
      <Txt color="neutralText">You pay on the secure page of SSLCommerz and then return here. We never see your card or wallet details.</Txt>
      <Txt color="neutralText">{refundRule}</Txt>
    </Page>
  );
}

const styles = StyleSheet.create({
  loading: { gap: space.lg },
});

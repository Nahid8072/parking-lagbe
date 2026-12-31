import { useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Photo } from '@/components/browser/Photo';
import { SignedInOnly } from '@/components/nav/SignedInOnly';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';
import { photoUrl } from '@/features/garage/photo';
import { canReview } from '@/features/review/api';
import { Stars } from '@/features/review/Stars';
import { WriteReview } from '@/features/review/WriteReview';
import { keepInAddress } from '@/lib/address';
import { formatBDT, formatDhaka } from '@/lib/format';
import { space } from '@/theme';

import { canCancel, paymentText, shortId, timesOf, useBookings, type Booking } from './api';
import { BookingList } from './BookingList';
import { CancelButton } from './CancelButton';
import { TabRow } from './TabRow';

// PRD 19.3
const tabs = [
  { value: 'all', label: 'All', status: '' },
  { value: 'pending', label: 'Pending payment', status: 'pending_payment' },
  { value: 'confirmed', label: 'Confirmed', status: 'confirmed' },
  { value: 'active', label: 'Active', status: 'in_progress' },
  { value: 'completed', label: 'Completed', status: 'completed' },
  { value: 'cancelled', label: 'Cancelled', status: 'cancelled' },
  { value: 'expired', label: 'Expired', status: 'expired' },
] as const;

export default function BookingsScreen() {
  return (
    <SignedInOnly title="Bookings" icon="calendar" text="Sign in to see your bookings.">
      <Mine />
    </SignedInOnly>
  );
}

function Mine() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = tabs.find((t) => t.value === params.tab) ?? tabs[0];
  const query = useBookings(tab.status);
  return (
    <Page title="Bookings">
      <TabRow label="Which bookings" tabs={tabs} value={tab.value} onChange={(value) => keepInAddress({ tab: value })} />
      <BookingList
        query={query}
        photos
        card={(b) => <BookingCard booking={b} />}
        empty={
          <EmptyState
            icon="calendar"
            title={tab.status ? `No ${tab.label.toLowerCase()} bookings` : 'No bookings yet'}
            text={tab.status ? undefined : 'Your bookings will show here.'}
            action={{ label: 'Find parking', href: '/map' }}
          />
        }
      />
    </Page>
  );
}

function BookingCard({ booking: b }: { booking: Booking }) {
  const page = `/bookings/${b.id}` as Href;
  const pending = b.status === 'pending_payment';
  return (
    <Card>
      <Tap href={page} style={styles.top}>
        <Photo src={b.image_path ? photoUrl(b.image_path, 'small') : undefined} alt="" square={88} />
        <View style={styles.words}>
          <Txt variant="cardTitle" headingLevel={2} numberOfLines={2}>
            {b.garage_name}
          </Txt>
          <Txt variant="small">{formatDhaka(b.start_time, 'date')}</Txt>
          <Txt variant="small">{timesOf(b)}</Txt>
          <Txt variant="small" color="neutralText">{`Booking ID ${shortId(b.id)}`}</Txt>
        </View>
      </Tap>
      <View style={styles.row}>
        <StatusBadge status={b.status} />
        <Txt variant="cardTitle">{formatBDT(b.total_price)}</Txt>
      </View>
      <Txt variant="small" color={pending ? 'warningText' : 'neutralText'}>
        {pending ? `${paymentText(b)}. Pay by ${formatDhaka(b.payment_deadline, 'time')}` : [paymentText(b), b.arrive_by && `Be there by ${formatDhaka(b.arrive_by, 'time')}`, b.review_rating !== null ? 'Review submitted' : canReview(b) && 'Review pending'].filter(Boolean).join('. ')}
      </Txt>
      {b.review_rating !== null && <Stars rating={b.review_rating} />}
      <View style={styles.buttons}>
        {pending ? (
          <Button label="Pay" aria={`Pay for the booking at ${b.garage_name}`} href={`${page}/pay` as Href} />
        ) : (
          <Button label="View details" aria={`View details of the booking at ${b.garage_name}`} variant="secondary" href={page} />
        )}
        {canReview(b) && <WriteReview booking={b} />}
        {canCancel(b) && <CancelButton booking={b} />}
        {b.status === 'expired' && <Button label="Book again" aria={`Book again at ${b.garage_name}`} variant="plain" href={`/garages/${b.garage_id}` as Href} />}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  words: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingTop: space.xs },
});

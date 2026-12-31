import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Photo } from '@/components/browser/Photo';
import { ActionBar } from '@/components/ui/ActionBar';
import { Button } from '@/components/ui/Button';
import { Choices } from '@/components/ui/Choices';
import { EmptyState, ErrorState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Select } from '@/components/ui/Select';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Txt } from '@/components/ui/Txt';
import { useVehicles, vehicleTypeLabel, type Vehicle } from '@/features/account/api';
import { photoUrl } from '@/features/garage/photo';
import { spacesLabel } from '@/features/search/GarageCard';
import { hours, instant, isPast, readPeriod, type Period } from '@/features/search/period';
import { PeriodFields } from '@/features/search/PeriodFields';
import { keepInAddress } from '@/lib/address';
import { ApiError, errorText } from '@/lib/errors';
import { formatBDT, formatDhaka, formatHours } from '@/lib/format';
import { randomId } from '@/lib/randomId';
import { toast } from '@/lib/toast';
import { useNow } from '@/lib/useNow';
import { space } from '@/theme';

import { useBook, useQuote, useRefreshBookings, type PaymentMethod, type Quote } from './api';
import { Lines } from './Lines';
import { payingOwner, waysToPay } from './payChoice';

const title = 'Book parking';
const payOptions = [
  { value: 'online', label: 'Pay now' },
  { value: 'garage', label: 'Pay at the garage' },
] as const;

/** Every choice is in the address, so Back and a reload lose nothing. */
export default function BookScreen() {
  const { id, day, from, to, vehicle, pay } = useLocalSearchParams<{ id: string; day?: string; from?: string; to?: string; vehicle?: string; pay?: string }>();
  const now = useNow();
  const period = now ? readPeriod({ day, from, to }, now) : null;
  const quote = useQuote(id, period);
  const vehicles = useVehicles();
  const back = `/garages/${id}` as Href;
  const error = quote.error ?? vehicles.error;

  if (quote.data && vehicles.data && period) {
    const started = !!day && !!from && period.from !== from && isPast({ day, from }, now);
    return <Form quote={quote.data} updating={quote.isPlaceholderData} period={period} now={now} started={started} vehicles={vehicles.data} wanted={vehicle} wantedPay={pay} back={back} />;
  }
  const gone = error instanceof ApiError && error.code === 'garage_unavailable';
  return (
    <Page title={title} back={back} narrow>
      {gone && <EmptyState icon="warehouse" title="This garage is not taking bookings" text="It may be closed for now." action={{ label: 'Find another garage', href: '/map' }} />}
      {error && !gone && <ErrorState text={errorText(error)} onRetry={() => Promise.all([quote.refetch(), vehicles.refetch()])} />}
      {!error && (
        <Loading>
          <View style={styles.loading}>
            <View style={styles.garage}>
              <Photo alt="" square={88} />
              <View style={[styles.words, styles.loadingWords]}>
                <Skeleton width="80%" height={20} />
                <Skeleton width="60%" />
              </View>
            </View>
            <Skeleton height={68} />
            <Skeleton height={68} />
            <Skeleton height={74} />
            <Skeleton height={74} />
          </View>
        </Loading>
      )}
    </Page>
  );
}

type Props = { quote: Quote; updating: boolean; period: Period; now: number; started: boolean; vehicles: Vehicle[]; wanted?: string; wantedPay?: string; back: Href };

function Form({ quote: q, updating, period, now, started, vehicles, wanted, wantedPay, back }: Props) {
  const book = useBook();
  const refresh = useRefreshBookings();
  const [problem, setProblem] = useState<{ choice: string; text: string }>();
  // One key for each set of choices: pressing the button again after a lost answer books once,
  // and another time is another booking.
  const sent = useRef({ choice: '', key: '' });

  const kind = vehicleTypeLabel(q.vehicle_type);
  const fitting = vehicles.filter((v) => v.vehicle_type === q.vehicle_type);
  const vehicle = fitting.find((v) => v.id === wanted) ?? fitting[0];
  const { ways, note, none } = waysToPay(q);
  const pay: PaymentMethod = ways.find((w) => w === wantedPay) ?? ways[0] ?? 'online';
  const choice = JSON.stringify([q.garage_id, period, vehicle?.id, pay]);
  const why = updating ? undefined : !q.is_open ? 'Garage is closed during selected time' : !q.spaces_left ? 'No parking is available for this period' : undefined;
  const billed = Number(q.billable_hours);
  const start = instant(period.day, period.from);
  const startsFirst = Date.parse(start) - now < q.hold_minutes * 60_000;

  async function confirm() {
    if (!vehicle) return;
    setProblem(undefined);
    if (sent.current.choice !== choice) sent.current = { choice, key: randomId() };
    try {
      const made = await book.mutateAsync({ key: sent.current.key, garage: q.garage_id, period, vehicle: vehicle.id, pay });
      if (made.total_price !== q.total_price) toast.info(`The price has changed. The total is now ${formatBDT(made.total_price)}`);
      router.replace(`/bookings/${made.id}` as Href);
    } catch (e) {
      const taken = e instanceof ApiError && e.code === 'capacity_unavailable';
      setProblem({ choice, text: taken ? 'This parking space is no longer available. Choose another time' : errorText(e) });
    }
    refresh();
  }

  return (
    <Page
      title={title}
      back={back}
      narrow
      bar={
        <ActionBar
          total={formatBDT(q.total_price)}
          note={updating ? 'Updating…' : none ? 'Cannot be booked now' : why ? (q.is_open ? 'Full at this time' : 'Closed at this time') : !vehicle ? 'Add a vehicle first' : pay === 'garage' ? 'Pay at the garage' : `for ${hours(billed)}`}
          label="Confirm booking"
          loading={updating}
          disabled={!!why || !!none || !vehicle}
          onPress={confirm}
        />
      }
    >
      <View style={styles.garage}>
        <Photo src={q.image_path ? photoUrl(q.image_path, 'small') : undefined} alt="" square={88} now />
        <View style={styles.words}>
          <Txt variant="cardTitle" headingLevel={2} numberOfLines={2}>
            {q.garage_name}
          </Txt>
          <Txt variant="small" color="neutralText" numberOfLines={2}>
            {[q.garage_address, q.garage_area, q.garage_district].join(', ')}
          </Txt>
          <Txt variant="small">{formatHours(q.open_time, q.close_time)}</Txt>
        </View>
      </View>
      {none && <Notice>{none}</Notice>}
      {started && <Notice tone="info">The time you chose has started. This is the next one.</Notice>}
      <PeriodFields value={period} now={now} onChange={keepInAddress} limits={{ open: q.open_time, close: q.close_time, full: updating ? [] : q.full }} />
      {why ? <Notice>{why}</Notice> : <StatusBadge status="available" label={spacesLabel(q.spaces_left)} />}
      {fitting.length > 0 ? (
        <Select
          label="Vehicle"
          value={vehicle.id}
          onChange={(v) => keepInAddress({ vehicle: v })}
          options={vehicles.map((v) => {
            const fits = v.vehicle_type === q.vehicle_type;
            const name = [vehicleTypeLabel(v.vehicle_type), v.brand, v.model].filter(Boolean).join(' ');
            return { value: v.id, label: v.registration_number, note: fits ? name : `${name}. This garage is for: ${kind}`, disabled: !fits };
          })}
        />
      ) : (
        <View style={styles.vehicle}>
          <Txt variant="label">Vehicle</Txt>
          <Txt>{vehicles.length ? `None of your vehicles can park here. This garage is for: ${kind}.` : 'Add the vehicle that you will park, so the garage can recognise it.'}</Txt>
          <Button label="Add a vehicle" variant="secondary" icon="plus" full href="/vehicles/new" />
        </View>
      )}
      {ways.length > 1 && <Choices label="How do you want to pay?" options={payOptions} value={pay} onChange={(value) => keepInAddress({ pay: value })} />}
      {note && <Notice tone="info">{note}</Notice>}
      {ways.length > 0 && pay === 'garage' && (
        <Txt>{`Pay ${formatBDT(q.total_price)} to the owner with ${payingOwner}. Be there by ${formatDhaka(q.arrive_by, 'time')}, or the space is given to someone else. You can cancel free until your time starts.`}</Txt>
      )}
      <Lines
        lines={[
          ['Price per hour', formatBDT(q.hourly_rate)],
          ['Time you pay for', hours(billed)],
          ['Total', formatBDT(q.total_price)],
          ['Pay', pay === 'garage' && ways.length ? 'At the garage' : null],
          ['Be there by', pay === 'garage' && ways.length ? formatDhaka(q.arrive_by, 'time') : null],
          ['Pay by', pay === 'garage' || none ? null : startsFirst ? `${formatDhaka(start, 'time')}, when your time starts` : `${q.hold_minutes} minutes after you book`],
        ]}
      />
      {problem?.choice === choice && <Notice>{problem.text}</Notice>}
    </Page>
  );
}

const styles = StyleSheet.create({
  garage: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  words: { flex: 1, minWidth: 0 },
  loading: { gap: space.lg },
  loadingWords: { gap: space.sm },
  vehicle: { gap: space.sm },
});

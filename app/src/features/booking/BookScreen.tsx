import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Photo } from '@/components/browser/Photo';
import { ActionBar } from '@/components/ui/ActionBar';
import { Button } from '@/components/ui/Button';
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

import { useBook, useQuote, useRefreshBookings, type Quote } from './api';
import { Lines } from './Lines';

const title = 'Book parking';

/** Every choice is in the address, so Back and a reload lose nothing. */
export default function BookScreen() {
  const { id, day, from, to, vehicle } = useLocalSearchParams<{ id: string; day?: string; from?: string; to?: string; vehicle?: string }>();
  const now = useNow();
  const period = now ? readPeriod({ day, from, to }, now) : null;
  const quote = useQuote(id, period);
  const vehicles = useVehicles();
  const back = `/garages/${id}` as Href;
  const error = quote.error ?? vehicles.error;

  if (quote.data && vehicles.data && period) {
    const started = !!day && !!from && period.from !== from && isPast({ day, from }, now);
    return <Form quote={quote.data} updating={quote.isPlaceholderData} period={period} now={now} started={started} vehicles={vehicles.data} wanted={vehicle} back={back} />;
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

type Props = { quote: Quote; updating: boolean; period: Period; now: number; started: boolean; vehicles: Vehicle[]; wanted?: string; back: Href };

function Form({ quote: q, updating, period, now, started, vehicles, wanted, back }: Props) {
  const book = useBook();
  const refresh = useRefreshBookings();
  const [problem, setProblem] = useState<{ choice: string; text: string }>();
  // One key for each set of choices: pressing the button again after a lost answer books once,
  // and another time is another booking.
  const sent = useRef({ choice: '', key: '' });

  const kind = vehicleTypeLabel(q.vehicle_type);
  const fitting = vehicles.filter((v) => v.vehicle_type === q.vehicle_type);
  const vehicle = fitting.find((v) => v.id === wanted) ?? fitting[0];
  const choice = JSON.stringify([q.garage_id, period, vehicle?.id]);
  const why = updating ? undefined : !q.is_open ? 'Garage is closed during selected time' : !q.spaces_left ? 'No parking is available for this period' : undefined;
  const billed = Number(q.billable_hours);
  const start = instant(period.day, period.from);
  const startsFirst = Date.parse(start) - now < q.hold_minutes * 60_000;

  async function confirm() {
    if (!vehicle) return;
    setProblem(undefined);
    if (sent.current.choice !== choice) sent.current = { choice, key: randomId() };
    try {
      const made = await book.mutateAsync({ key: sent.current.key, garage: q.garage_id, period, vehicle: vehicle.id });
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
          note={updating ? 'Updating…' : why ? (q.is_open ? 'Full at this time' : 'Closed at this time') : vehicle ? `for ${hours(billed)}` : 'Add a vehicle first'}
          label="Confirm booking"
          loading={updating}
          disabled={!!why || !vehicle}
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
      <Lines
        lines={[
          ['Price per hour', formatBDT(q.hourly_rate)],
          ['Time you pay for', hours(billed)],
          ['Total', formatBDT(q.total_price)],
          ['Pay by', startsFirst ? `${formatDhaka(start, 'time')}, when your time starts` : `${q.hold_minutes} minutes after you book`],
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

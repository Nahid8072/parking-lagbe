import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { overlaysClosed } from '@/components/browser/overlays';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { FieldGroup } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { Txt } from '@/components/ui/Txt';
import { formatClock } from '@/lib/format';
import { space } from '@/theme';

import { addDays, dayLabel, days, isPast, lasting, nextStart, step, toClock, toMinutes, type Period } from './period';

type Props = { open: boolean; onClose: () => void; value: Period; now: number; onChange: (period: Period) => unknown };

const clocks = Array.from({ length: 1440 / step + 1 }, (_, i) => toClock(i * step));
const timeOption = (value: string) => ({ value, label: value === '24:00' ? `${formatClock(value)} (midnight)` : formatClock(value) });

/** Give it a new `key` each time it opens, so that it starts from `value`. */
export function PeriodSheet({ open, onClose, value, now, onChange }: Props) {
  const [p, setP] = useState(value);
  const length = toMinutes(p.to) - toMinutes(p.from);

  const soon = nextStart(now);
  const starts = [
    { label: 'Now', start: soon },
    { label: 'In 1 hour', start: nextStart(now, 60) },
    { label: 'Tomorrow', start: { day: addDays(days(now)[0], 1), from: p.from } },
  ];
  // The last half hour of a day is the last one that can start.
  const startTimes = clocks.slice(0, -1).filter((from) => !isPast({ day: p.day, from }, now));
  // Ending at midnight must not be lost when the start moves.
  const move = (start: { day: string; from: string }) => setP(lasting(start, length));

  function pickDay(day: string) {
    move({ day, from: isPast({ day, from: p.from }, now) ? soon.from : p.from });
  }

  async function done() {
    // The page may have been open so long that this time is over.
    const chosen = isPast(p, now) ? lasting(nextStart(now), length) : p;
    onClose();
    await overlaysClosed();
    onChange(chosen);
  }

  return (
    <Sheet open={open} onClose={onClose} title="When do you want to park?" footer={<Button label="Use this time" full onPress={done} />}>
      <FieldGroup>
        <Txt variant="label">Start</Txt>
        <View role="group" aria-label="Start" style={styles.row}>
          {starts.map((s) => (
            <Chip key={s.label} label={s.label} selected={s.start.day === p.day && s.start.from === p.from} onPress={() => move(s.start)} />
          ))}
        </View>
      </FieldGroup>
      <FieldGroup>
        <Txt variant="label">How long</Txt>
        <View role="group" aria-label="How long" style={styles.row}>
          {[1, 2, 3].map((h) => (
            <Chip key={h} label={h === 1 ? '1 hour' : `${h} hours`} selected={length === h * 60} disabled={toMinutes(p.from) + h * 60 > 1440} onPress={() => setP(lasting(p, h * 60))} />
          ))}
        </View>
      </FieldGroup>
      <Select label="Day" options={days(now).filter((d) => d >= soon.day).map((d) => ({ value: d, label: dayLabel(d, now) }))} value={p.day} onChange={pickDay} />
      <View style={styles.times}>
        <View style={styles.time}>
          <Select label="From" options={startTimes.map(timeOption)} value={p.from} onChange={(from) => move({ day: p.day, from })} />
        </View>
        <View style={styles.time}>
          <Select label="To" options={clocks.filter((c) => c > p.from).map(timeOption)} value={p.to} onChange={(to) => setP({ ...p, to })} />
        </View>
      </View>
      <Txt variant="small" color="neutralText">
        Times are in Bangladesh. You cannot park past midnight, and a started hour counts as a full hour.
      </Txt>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  times: { flexDirection: 'row', gap: space.md },
  time: { flex: 1, minWidth: 0 },
});

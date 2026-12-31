import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { FieldGroup } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Txt } from '@/components/ui/Txt';
import { formatClock } from '@/lib/format';
import { space } from '@/theme';

import { addDays, blocked, dayLabel, days, isPast, lasting, nextStart, step, toClock, toMinutes, type Limits, type Period } from './period';

type Props = {
  value: Period;
  now: number;
  onChange: (period: Period) => void;
  /** For one garage: times when it is closed or full cannot be chosen, and say why. */
  limits?: Limits;
};

const clocks = Array.from({ length: 1440 / step + 1 }, (_, i) => toClock(i * step));
const timeLabel = (value: string) => (value === '24:00' ? `${formatClock(value)} (midnight)` : formatClock(value));

/** Quick choices first, then the day and exact times. */
export function PeriodFields({ value: p, now, onChange, limits }: Props) {
  const length = toMinutes(p.to) - toMinutes(p.from);
  const soon = nextStart(now);
  const starts = [
    { label: 'Now', start: soon },
    { label: 'In 1 hour', start: nextStart(now, 60) },
    { label: 'Tomorrow', start: { day: addDays(days(now)[0], 1), from: p.from } },
  ];
  // Which times are full is known for the chosen day only.
  const why = (day: string, from: string, to: string) => limits && blocked(from, to, day === p.day ? limits : { ...limits, full: [] });
  const whyStart = (day: string, from: string) => why(day, from, toClock(toMinutes(from) + step));
  const option = (value: string, reason?: string) => ({ value, label: timeLabel(value), note: reason, disabled: !!reason });
  // The last half hour of a day is the last one that can start.
  const startTimes = clocks.slice(0, -1).filter((from) => !isPast({ day: p.day, from }, now));
  // Ending at midnight must not be lost when the start moves.
  const move = (start: { day: string; from: string }) => onChange(lasting(start, length, limits?.close));
  const pickDay = (day: string) => move({ day, from: isPast({ day, from: p.from }, now) ? soon.from : p.from });
  const ending = (hours: number) => toMinutes(p.from) + hours * 60;

  return (
    <>
      <FieldGroup>
        <Txt variant="label">Start</Txt>
        <View role="group" aria-label="Start" style={styles.row}>
          {starts.map((s) => (
            <Chip
              key={s.label}
              label={s.label}
              selected={s.start.day === p.day && s.start.from === p.from}
              disabled={!!whyStart(s.start.day, s.start.from)}
              onPress={() => move(s.start)}
            />
          ))}
        </View>
      </FieldGroup>
      <FieldGroup>
        <Txt variant="label">How long</Txt>
        <View role="group" aria-label="How long" style={styles.row}>
          {[1, 2, 3].map((h) => (
            <Chip
              key={h}
              label={h === 1 ? '1 hour' : `${h} hours`}
              selected={length === h * 60}
              disabled={ending(h) > 1440 || !!why(p.day, p.from, toClock(ending(h)))}
              onPress={() => onChange(lasting(p, h * 60))}
            />
          ))}
        </View>
      </FieldGroup>
      <Select label="Day" options={days(now).filter((d) => d >= soon.day).map((d) => ({ value: d, label: dayLabel(d, now) }))} value={p.day} onChange={pickDay} />
      <View style={styles.times}>
        <View style={styles.time}>
          <Select label="From" options={startTimes.map((t) => option(t, whyStart(p.day, t)))} value={p.from} onChange={(from) => move({ day: p.day, from })} />
        </View>
        <View style={styles.time}>
          <Select label="To" options={clocks.filter((c) => c > p.from).map((t) => option(t, why(p.day, p.from, t)))} value={p.to} onChange={(to) => onChange({ ...p, to })} />
        </View>
      </View>
      <Txt variant="small" color="neutralText">
        Times are in Bangladesh. You cannot park past midnight, and a started hour counts as a full hour.
      </Txt>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  times: { flexDirection: 'row', gap: space.md },
  time: { flex: 1, minWidth: 0 },
});

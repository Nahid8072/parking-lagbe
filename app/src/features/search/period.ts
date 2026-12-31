import { formatClock } from '@/lib/format';

/** A time to park, as clocks in Bangladesh show it. It never passes midnight, which is 24:00. */
export type Period = { day: string; from: string; to: string };

const pad = (n: number) => String(n).padStart(2, '0');
export const toClock = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
export const toMinutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));

export const daysAhead = 14;
export const step = 30;
const dayLength = 1440;

/** Bangladesh is six hours ahead all year, so this needs no time zone data. */
const offset = 6 * 3_600_000;
const dayOf = (at: number) => new Date(at + offset).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);

/** The moment, for the API. */
export const instant = (day: string, clock: string) => new Date(Date.parse(day) - offset + toMinutes(clock) * 60_000).toISOString();

/** The next full or half hour, and what day that is. */
export function nextStart(now: number, later = 0): { day: string; from: string } {
  const length = step * 60_000;
  const at = (Math.floor(now / length) + 1) * length + later * 60_000;
  return { day: dayOf(at), from: new Date(at + offset).toISOString().slice(11, 16) };
}

/** Cut at midnight, because a booking stays within one day, or when the garage closes. */
export const lasting = (start: { day: string; from: string }, minutes: number, close = '24:00'): Period => ({
  ...start,
  to: toClock(Math.min(toMinutes(start.from) + minutes, start.from < close ? toMinutes(close) : dayLength)),
});

/** What one garage allows on the chosen day. `full` holds the half hours without a free space, such as 14:30. */
export type Limits = { open: string; close: string; full: string[] };

/** Why nobody can park there between these two times, or nothing. */
export function blocked(from: string, to: string, { open, close, full }: Limits): 'Closed' | 'Full' | undefined {
  if (from < open || to > close) return 'Closed';
  if (full.some((half) => half < to && toClock(toMinutes(half) + step) > from)) return 'Full';
}

export const defaultPeriod = (now: number) => lasting(nextStart(now), 60);

const isDay = /^\d{4}-\d{2}-\d{2}$/;
const isClock = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;

export const isPast = (p: Pick<Period, 'day' | 'from'>, now: number) => Date.parse(instant(p.day, p.from)) <= now;

/** From an address. One that is missing, broken or over becomes the next hour. */
export function readPeriod(p: Partial<Period>, now: number): Period {
  const { day = '', from = '', to = '' } = p;
  const fine =
    isDay.test(day) && !Number.isNaN(Date.parse(day)) && isClock.test(from) && isClock.test(to) && from < to && !isPast({ day, from }, now) && day <= addDays(dayOf(now), daysAhead);
  return fine ? { day, from, to } : defaultPeriod(now);
}

const shortDay = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });

export function dayLabel(day: string, now: number): string {
  if (day === dayOf(now)) return 'Today';
  if (day === addDays(dayOf(now), 1)) return 'Tomorrow';
  const part = Object.fromEntries(shortDay.formatToParts(new Date(day)).map((p) => [p.type, p.value]));
  return `${part.weekday}, ${part.day} ${part.month}`;
}

export const timesLabel = (p: Period) => `${formatClock(p.from)} – ${formatClock(p.to)}`;

export const days = (now: number) => Array.from({ length: daysAhead + 1 }, (_, i) => addDays(dayOf(now), i));

/** What is paid for: started hours count as full ones. */
export const billedHours = (p: Period) => Math.ceil((toMinutes(p.to) - toMinutes(p.from)) / 60);
export const hours = (n: number) => `${n} ${n === 1 ? 'hour' : 'hours'}`;
export const hoursLabel = (p: Period) => hours(billedHours(p));

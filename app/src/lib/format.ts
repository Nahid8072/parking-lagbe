/**
 * The API sends money as text, such as "1250.00". It stays text here: turning it
 * into a number could change it. Groups follow local use: ৳1,25,000.
 */
export function formatBDT(amount: string): string {
  const parts = /^(-?)0*(\d+)(?:\.(\d{1,2}))?$/.exec(amount);
  if (!parts) throw new Error(`Not an amount from the API: ${amount}`);
  const [, minus, whole, fraction = ''] = parts;
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  const grouped = rest ? `${rest},${whole.slice(-3)}` : whole;
  const paisa = fraction.padEnd(2, '0');
  return `${minus}৳${grouped}${paisa === '00' ? '' : `.${paisa}`}`;
}

/** An hour of the day from the API, such as 23:30. A garage may close at 24:00. */
export function formatClock(time: string): string {
  const [hour, minute] = time.split(':');
  const h = Number(hour) % 24;
  return `${h % 12 || 12}:${minute} ${h < 12 ? 'AM' : 'PM'}`;
}

export const formatHours = (open: string, close: string) =>
  open === '00:00' && close === '24:00' ? 'Open 24 hours' : `${formatClock(open)} – ${formatClock(close)}`;

const timeZone = 'Asia/Dhaka';
const formats = {
  date: new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
  time: new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true }),
};

/**
 * Shows a time in Bangladesh, whatever the phone is set to. Browsers disagree about
 * commas and spaces, so only the parts come from them and the text is put together here.
 */
export function formatDhaka(time: string | Date, show: 'date' | 'time' | 'both' = 'both'): string {
  const at = new Date(time);
  const part = (kind: keyof typeof formats) => Object.fromEntries(formats[kind].formatToParts(at).map((p) => [p.type, p.value]));
  const d = part('date');
  const t = part('time');
  const date = `${d.weekday}, ${d.day} ${d.month} ${d.year}`;
  const clock = `${t.hour}:${t.minute} ${t.dayPeriod.toUpperCase()}`;
  return show === 'date' ? date : show === 'time' ? clock : `${date}, ${clock}`;
}

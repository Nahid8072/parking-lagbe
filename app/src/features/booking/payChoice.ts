import type { PaymentMethod, Quote } from './api';

const missed = 'You missed 2 bookings, so you can only pay online for now';
const unpaid = 'You already have a booking to pay at a garage';

/** The ways this person can pay here, what to say when one is missing, and why nothing works. */
export function waysToPay(q: Pick<Quote, 'pay_online' | 'pay_at_garage' | 'garage_refusal'>): { ways: PaymentMethod[]; note?: string; none?: string } {
  const garage = q.pay_at_garage && !q.garage_refusal;
  const ways: PaymentMethod[] = [...(q.pay_online ? (['online'] as const) : []), ...(garage ? (['garage'] as const) : [])];
  if (garage) return { ways, note: q.pay_online ? undefined : 'Online payment is not available now. You pay at the garage.' };
  if (!q.pay_at_garage) return q.pay_online ? { ways } : { ways, none: cannotPay };
  if (q.garage_refusal === 'no_shows') return q.pay_online ? { ways, note: `${missed}.` } : { ways, none: `${missed}. Online payment is not available yet.` };
  return q.pay_online ? { ways, note: `${unpaid}. Pay for this one online, or finish that one first.` } : { ways, none: `${unpaid}. Finish or cancel that one first.` };
}

export const cannotPay = 'This garage cannot be booked now. It takes only online payment, and that is not available yet.';
export const payingOwner = 'cash, bKash or Nagad';

type Payable = { pay_online: boolean; pay_at_garage: boolean };
export const canPay = (g: Payable) => g.pay_online || g.pay_at_garage;
/** For the page of a garage, before anybody books. */
export const payLabel = (g: Payable) =>
  g.pay_at_garage ? (g.pay_online ? 'Pay online, or at the garage' : `Pay at the garage: ${payingOwner}`) : g.pay_online ? 'Pay online' : 'Online payment only';

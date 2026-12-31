import type { Booking } from '@/features/booking/api';
import { formatBDT, formatDhaka } from '@/lib/format';

import type { Payment } from './api';

export type Outcome = {
  look: 'wait' | 'done' | 'info' | 'bad';
  title: string;
  text: string;
  /** Nothing more will change, so the page stops asking. */
  settled: boolean;
  /** Without one, the page leads to the booking. */
  action?: 'pay' | 'again';
};

/**
 * What to tell somebody about a payment. Only the answers of the services count. `from` is what
 * the gateway's redirect claimed: it may say that a payment was left, but never that it worked.
 */
export function outcome(p: Payment, b: Booking, from?: string, waited = false): Outcome {
  const booked = b.status === 'confirmed' || b.status === 'in_progress' || b.status === 'completed';
  const over = b.status === 'expired' || b.status === 'cancelled';

  if (p.refund) {
    const money =
      p.refund === 'done' ? `${formatBDT(p.amount)} was sent back to you.` : `${formatBDT(p.amount)} is going back to you, the way you paid. Banks can take some days.`;
    if (booked) return { look: 'info', title: 'You paid twice', text: `Your space is booked with the first payment. ${money}`, settled: true };
    if (b.status === 'cancelled') return { look: 'info', title: 'Cancelled booking', text: money, settled: true };
    return { look: 'info', title: 'Booking expired before payment confirmation', text: `The space was already taken by somebody else. ${money}`, settled: true, action: 'again' };
  }
  if (booked && b.paid_payment_id === p.id) {
    return { look: 'done', title: 'Your space is booked', text: `Be there from ${formatDhaka(b.start_time, 'time')} and tell the guard your booking ID.`, settled: true };
  }
  if (p.held) {
    return { look: 'info', title: 'Payment could not be confirmed', text: 'We are looking at this payment ourselves. Please do not pay again.', settled: true };
  }
  if (p.status === 'paid') {
    return { look: 'wait', title: 'Payment is being verified', text: 'Your payment has arrived. We are confirming your space.', settled: false };
  }
  if (booked) {
    return { look: 'done', title: 'Your space is booked', text: 'Another payment for this booking went through. Please do not pay again.', settled: true };
  }
  const gone = b.status === 'cancelled' ? 'This booking was cancelled.' : 'Payment deadline has passed, so the space was given back.';
  if (p.status === 'failed') {
    return { look: 'bad', title: 'Payment failed', text: over ? gone : `Please try again. Your space is kept until ${formatDhaka(b.payment_deadline, 'time')}.`, settled: false, action: over ? 'again' : 'pay' };
  }
  const promise = over ? 'If you did pay, you get your space or your money back.' : 'If you did pay, this page will show it.';
  if (from === 'cancel' || from === 'fail') {
    return { look: 'info', title: 'Payment was not finished', text: `${over ? `${gone} ` : ''}${promise}`, settled: false, action: over ? 'again' : 'pay' };
  }
  if (waited) {
    return { look: 'info', title: 'Payment could not be confirmed', text: `We have not heard about this payment yet, and keep asking. ${over ? `${gone} ` : ''}${promise}`, settled: false, action: over ? 'again' : 'pay' };
  }
  return { look: 'wait', title: 'Payment is being verified', text: 'This takes a few seconds. You may also close this page: nothing is lost.', settled: false };
}

import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { Booking } from '@/features/booking/api';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';

import { outcome } from './outcome';

/** One attempt to pay for a booking. */
export type Payment = {
  id: string;
  booking_id: string;
  amount: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
  /** Made in the sandbox: no real money. */
  test: boolean;
  /** The gateway has money, but something is odd. A person looks at it. */
  held: boolean;
  refund: '' | 'started' | 'done';
};

function useUserId() {
  const session = useSession();
  return session.status === 'user' ? session.id : undefined;
}

/** Without an address there is nothing to pay any more: an earlier attempt went through. */
export const useStartPayment = () =>
  useMutation({ mutationFn: (booking: string) => api<{ payment_id: string; url: string }>('/v1/payments', { method: 'POST', body: { booking_id: booking } }) });

export function usePaymentsOf(booking: string, enabled = true) {
  const user = useUserId();
  return useQuery({
    queryKey: ['bookings', user, 'payments', booking],
    enabled: !!user && enabled,
    queryFn: ({ signal }) => api<{ payments: Payment[]; test: boolean }>(`/v1/payments?${new URLSearchParams({ booking_id: booking })}`, { signal }),
  });
}

/** Asking this often is for the first minute. The service itself asks the gateway less often. */
const often = 3000;
const seldom = 15_000;
const patience = 60_000;

/** A payment and its booking, asked for again until nothing more will change. */
export function usePayment(id: string) {
  const user = useUserId();
  const [opened] = useState(() => Date.now());
  return useQuery({
    queryKey: ['payment', user, id],
    enabled: !!user,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const payment = await api<Payment>(`/v1/payments/${encodeURIComponent(id)}/check`, { method: 'POST', signal });
      const booking = await api<Booking>(`/v1/bookings/${payment.booking_id}`, { signal });
      return { payment, booking, waited: Date.now() - opened > patience };
    },
    refetchInterval: ({ state: { data } }) => {
      if (!data) return false;
      return outcome(data.payment, data.booking).settled ? false : data.waited ? seldom : often;
    },
  });
}

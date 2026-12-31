import { useState } from 'react';

import { overlaysClosed } from '@/components/browser/overlays';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { errorText } from '@/lib/errors';
import { formatBDT, formatDhaka } from '@/lib/format';
import { toast } from '@/lib/toast';

import { timesOf, useCancel, useRefreshBookings, type Booking } from './api';

/** Asks first, and says what happens to the money (PRD 17.2). */
export function CancelButton({ booking: b, full }: { booking: Booking; full?: boolean }) {
  const [asking, setAsking] = useState(false);
  const cancel = useCancel(b.id);
  const refresh = useRefreshBookings();
  const paid = b.payment_status === 'paid';

  async function confirm() {
    let failed: unknown;
    try {
      await cancel.mutateAsync();
    } catch (e) {
      failed = e;
    }
    setAsking(false);
    await overlaysClosed();
    if (failed) toast.error(errorText(failed));
    else toast.success(paid ? 'Booking cancelled. Your refund is on its way' : 'Booking cancelled');
    refresh(); // also after a refusal: then the booking is not what this page shows
  }

  return (
    <>
      <Button label="Cancel" aria={`Cancel the booking at ${b.garage_name}`} variant="plain" full={full} onPress={() => setAsking(true)} />
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        title="Cancel this booking?"
        message={`Are you sure you want to cancel this parking reservation?\n\n${b.garage_name}\n${formatDhaka(b.start_time, 'date')}, ${timesOf(b)}\n${paid ? `You paid ${formatBDT(b.total_price)}. All of it goes back to you, the way you paid. Banks can take some days.` : b.payment_status === 'paid_at_garage' ? `You paid ${formatBDT(b.total_price)} to the owner. We cannot return it, so ask the owner first.` : 'You have not paid anything.'}`}
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        onConfirm={confirm}
        danger
      />
    </>
  );
}

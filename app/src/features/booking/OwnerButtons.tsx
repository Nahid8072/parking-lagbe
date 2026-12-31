import { useState } from 'react';

import { overlaysClosed } from '@/components/browser/overlays';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { errorText } from '@/lib/errors';
import { formatBDT } from '@/lib/format';
import { toast } from '@/lib/toast';

import { shortId, useRecord, useRefreshBookings, type OwnerBooking } from './api';
import { payingOwner } from './payChoice';

/** For a driver who pays at the garage. The service decides again whose booking it is, and whether it is time. */
export function OwnerButtons({ booking: b }: { booking: OwnerBooking }) {
  const [asking, setAsking] = useState(false);
  const record = useRecord(b.id);
  const refresh = useRefreshBookings();
  const amount = formatBDT(b.total_price);

  async function press(what: 'arrival' | 'garage-payment') {
    let failed: unknown;
    try {
      await record.mutateAsync(what);
    } catch (e) {
      failed = e;
    }
    setAsking(false);
    await overlaysClosed();
    if (failed) toast.error(errorText(failed));
    else toast.success(what === 'arrival' ? `Recorded: ${b.customer_name} is here` : `Recorded: ${amount} received`);
    refresh();
  }

  return (
    <>
      {b.can_record_payment && <Button label="Payment received" aria={`Payment received from ${b.customer_name}, booking ${shortId(b.id)}`} full onPress={() => setAsking(true)} />}
      {b.can_record_arrival && (
        <Button label="Driver is here" aria={`Driver is here: ${b.customer_name}, booking ${shortId(b.id)}`} variant="secondary" icon="car" full onPress={() => press('arrival')} />
      )}
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        title={`Did you receive ${amount}?`}
        message={`${b.customer_name} pays you ${amount} with ${payingOwner}. Confirm only when you have the money. You cannot undo this.`}
        confirmLabel={`Yes, I received ${amount}`}
        onConfirm={() => press('garage-payment')}
      />
    </>
  );
}

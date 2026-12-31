import { useState } from 'react';

import { overlaysClosed } from '@/components/browser/overlays';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';

import { isPast, lasting, nextStart, toMinutes, type Period } from './period';
import { PeriodFields } from './PeriodFields';

type Props = { open: boolean; onClose: () => void; value: Period; now: number; onChange: (period: Period) => unknown };

/** Give it a new `key` each time it opens, so that it starts from `value`. */
export function PeriodSheet({ open, onClose, value, now, onChange }: Props) {
  const [p, setP] = useState(value);

  async function done() {
    // The page may have been open so long that this time is over.
    const chosen = isPast(p, now) ? lasting(nextStart(now), toMinutes(p.to) - toMinutes(p.from)) : p;
    onClose();
    await overlaysClosed();
    onChange(chosen);
  }

  return (
    <Sheet open={open} onClose={onClose} title="When do you want to park?" footer={<Button label="Use this time" full onPress={done} />}>
      <PeriodFields value={p} now={now} onChange={setP} />
    </Sheet>
  );
}

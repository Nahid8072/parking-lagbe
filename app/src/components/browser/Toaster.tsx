import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { ToastCard } from '@/components/ui/ToastCard';
import { toasts } from '@/lib/toast';

const never = () => () => {};

/** Mounted once, in the root layout. Show a message with `toast.success('Saved')`. */
export function Toaster() {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  const items = useSyncExternalStore(toasts.subscribe, toasts.get, toasts.get);
  if (!inBrowser) return null;
  return createPortal(
    <div data-toasts="" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} data-toast="">
          <ToastCard {...t} onClose={() => toasts.remove(t.id)} />
        </div>
      ))}
    </div>,
    document.body,
  );
}

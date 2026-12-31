import { router } from 'expo-router';

import { overlaysClosed } from '@/components/browser/overlays';

/** Keeps a choice in the address. A sheet that is closing undoes changes to the address, so this waits for it. */
export async function keepInAddress(change: Record<string, string>) {
  await overlaysClosed();
  router.setParams(change);
}

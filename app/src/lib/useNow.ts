import { useSyncExternalStore } from 'react';

function subscribe(changed: () => void) {
  const timer = setInterval(changed, 15_000);
  return () => clearInterval(timer);
}

/**
 * This minute. Zero on the server and in the first moment of a page, because the server's
 * clock and the phone's could make two different pages.
 */
export const useNow = () =>
  useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 60_000) * 60_000,
    () => 0,
  );

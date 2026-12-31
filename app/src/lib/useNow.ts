import { useSyncExternalStore } from 'react';

const every = (ms: number) => (changed: () => void) => {
  const timer = setInterval(changed, ms);
  return () => clearInterval(timer);
};
const subscribe = every(15_000);
const subscribeSeconds = every(1000);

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

/** This second, to count down. Zero in the first moment, like useNow. */
export const useSecond = () =>
  useSyncExternalStore(
    subscribeSeconds,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => 0,
  );

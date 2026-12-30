import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';

import { followMe, locationAsked, locationPermission, type Position } from '@/components/browser/position';

import { metresBetween } from './distance';

export type MyLocation = {
  /** Off until someone taps "Use my location". */
  on: boolean;
  /** Where the phone is now, for the dot on the map. */
  position: Position | null;
  /** The same, but it only changes after 100 m, so that walking does not start a search at every step. */
  settled: Position | null;
  problem?: { message: string; refused: boolean };
  start: () => void;
  stop: () => void;
};

/**
 * Follows the user only while the screen is open and only after they tapped. The position stays in
 * the memory of this page: it is never stored, and never put into an address.
 */
export function useMyLocation(): MyLocation {
  const focused = useIsFocused();
  const [on, setOn] = useState(false);
  const [state, setState] = useState<Pick<MyLocation, 'position' | 'settled' | 'problem'>>({ position: null, settled: null });

  // They tapped before this page was reloaded, and the browser still allows it.
  useEffect(() => {
    if (!locationAsked.read()) return;
    let here = true;
    void locationPermission().then((p) => here && p === 'granted' && setOn(true));
    return () => {
      here = false;
    };
  }, []);

  useEffect(() => {
    if (!on || !focused) return;
    return followMe(
      (position) => setState((s) => ({ position, settled: s.settled && metresBetween(s.settled, position) < 100 ? s.settled : position })),
      (message, refused) => {
        if (refused) {
          locationAsked.remember(false);
          setOn(false);
        }
        // An older position is still useful, so only the first failure is worth a message.
        setState((s) => (refused || !s.position ? { position: null, settled: null, problem: { message, refused } } : s));
      },
    );
  }, [on, focused]);

  return {
    on,
    ...state,
    start: () => {
      locationAsked.remember(true);
      setState({ position: null, settled: null });
      setOn(true);
    },
    stop: () => {
      locationAsked.remember(false);
      setState({ position: null, settled: null });
      setOn(false);
    },
  };
}

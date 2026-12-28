import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

type State =
  | { status: 'idle' | 'denied' | 'unavailable'; position: null }
  | { status: 'live'; position: { latitude: number; longitude: number } };

/** Follows the user only while the screen is open and only after they tap "Use my location". */
export function useMyLocation() {
  const [state, setState] = useState<State>({ status: 'idle', position: null });
  const watcher = useRef<Location.LocationSubscription | null>(null);

  const start = useCallback(async () => {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return setState({ status: 'denied', position: null });
    try {
      watcher.current?.remove();
      watcher.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 50, timeInterval: 10_000 },
        ({ coords }) =>
          setState({ status: 'live', position: { latitude: coords.latitude, longitude: coords.longitude } }),
      );
    } catch {
      setState({ status: 'unavailable', position: null });
    }
  }, []);

  useEffect(() => () => watcher.current?.remove(), []);
  return { ...state, start };
}

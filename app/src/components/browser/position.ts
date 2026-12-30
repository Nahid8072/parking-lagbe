export type Position = { latitude: number; longitude: number };

// PRD 26.3, by the error codes of the browser.
const messages: Record<number, string> = {
  1: 'Enable location or select manually',
  2: 'Unable to detect location',
  3: 'Location request timed out',
};

/** Where the phone is now. Asks for permission if needed. Never an old position that the phone remembered. */
export function whereAmI(): Promise<Position & { accuracy: number }> {
  return new Promise((found, failed) => {
    if (!navigator.geolocation) return failed(new Error(messages[2]));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => found({ latitude: coords.latitude, longitude: coords.longitude, accuracy: Math.round(coords.accuracy) }),
      (e) => failed(new Error(messages[e.code] ?? messages[2])),
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  });
}

/** `ask` also stands for browsers that cannot say. */
export async function locationPermission(): Promise<'granted' | 'denied' | 'ask'> {
  try {
    const { state } = await navigator.permissions.query({ name: 'geolocation' });
    return state === 'prompt' ? 'ask' : state;
  } catch {
    return 'ask';
  }
}

/** Follows the phone until the returned function is called. A refusal ends it, a lost signal does not. */
export function followMe(onMove: (p: Position) => void, onProblem: (message: string, refused: boolean) => void): () => void {
  if (!navigator.geolocation) {
    onProblem(messages[2], false);
    return () => {};
  }
  const id = navigator.geolocation.watchPosition(
    ({ coords }) => onMove({ latitude: coords.latitude, longitude: coords.longitude }),
    (e) => onProblem(messages[e.code] ?? messages[2], e.code === 1),
    // Close enough to find a garage, and it saves the battery.
    { enableHighAccuracy: false, timeout: 20_000, maximumAge: 30_000 },
  );
  return () => navigator.geolocation.clearWatch(id);
}

// Only that somebody asked for it in this tab, never where they are. Phones reload pages that were
// in the background, and a link from someone else must not start this.
const flag = 'parking-lagbe:use-my-location';
export const locationAsked = {
  remember: (on: boolean) => {
    try {
      if (on) sessionStorage.setItem(flag, '1');
      else sessionStorage.removeItem(flag);
    } catch {
      // Private windows may refuse. Then a reload asks for another tap.
    }
  },
  read: () => {
    try {
      return sessionStorage.getItem(flag) === '1';
    } catch {
      return false;
    }
  },
};

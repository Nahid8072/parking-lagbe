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

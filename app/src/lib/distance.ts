import type { Position } from '@/components/browser/position';

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Metres in a straight line. */
export function metresBetween(a: Position, b: Position): number {
  const h =
    Math.sin(radians(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(radians(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

export const formatDistance = (metres: number) => (metres < 950 ? `${Math.max(50, Math.round(metres / 50) * 50)} m` : `${(metres / 1000).toFixed(1)} km`);

/** About 11 m. More is not needed to search, and less says less about a person. */
export const roundPosition = (p: Position): Position => ({ latitude: Number(p.latitude.toFixed(4)), longitude: Number(p.longitude.toFixed(4)) });

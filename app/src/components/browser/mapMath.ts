import type { Position } from './position';

/** At zoom 0 the whole world is this many pixels wide. */
const world = 256;
const metresPerPixel = (latitude: number, zoom: number) => (156_543.03 * Math.cos((latitude * Math.PI) / 180)) / 2 ** zoom;

/** The closest zoom at which this many metres still fit into this many pixels. */
export const zoomFor = (latitude: number, metres: number, pixels: number) =>
  Math.min(18, Math.max(5, Math.floor(Math.log2((metresPerPixel(latitude, 0) * Math.max(pixels, 1)) / metres) + 0.01)));

/** The point so many pixels below another one. */
export const below = (p: Position, pixels: number, zoom: number): Position => ({ ...p, latitude: p.latitude - (metresPerPixel(p.latitude, zoom) * pixels) / 111_320 });

export type Group<T> = { center: Position; items: T[] };

/** Joins points that would cover each other on the screen. The `alone` one never joins. */
export function group<T extends Position & { id: string }>(points: T[], zoom: number, alone?: string): Group<T>[] {
  const size = world * 2 ** zoom;
  const reach = 40;
  const out: (Group<T> & { x: number; y: number; open: boolean })[] = [];
  // Always in the same order, so that another sorting of the list does not move the groups.
  for (const p of [...points].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const x = ((p.longitude + 180) / 360) * size;
    const y = (0.5 - Math.asinh(Math.tan((p.latitude * Math.PI) / 180)) / (2 * Math.PI)) * size;
    const near = p.id === alone ? undefined : out.find((g) => g.open && Math.hypot(g.x - x, g.y - y) < reach);
    if (near) near.items.push(p);
    else out.push({ x, y, center: { latitude: p.latitude, longitude: p.longitude }, items: [p], open: p.id !== alone });
  }
  return out.map(({ center, items }) => ({ center, items }));
}

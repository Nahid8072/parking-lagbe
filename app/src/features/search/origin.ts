import type { Position } from '@/components/browser/position';

type Origin = { position: Position; name?: string };
let last: Origin | null = null;

/** Where the last search measured from, so that the page of a garage can say how far it is. In memory only. */
export const lastOrigin = {
  set: (origin: Origin) => {
    last = origin;
  },
  get: () => last,
};

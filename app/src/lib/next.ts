import type { Href } from 'expo-router';

/** Where to go after sign-in. Only a path on this site, so a link cannot send people elsewhere. */
export function safeNext(next?: string | string[]): string | undefined {
  return typeof next === 'string' && /^\/(?![/\\])/.test(next) ? next : undefined;
}

/**
 * An address that remembers where to return to, with everything chosen so far:
 * withNext('/sign-in', '/garages/1/book?start=...').
 */
export const withNext = (path: string, next?: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path) as Href;

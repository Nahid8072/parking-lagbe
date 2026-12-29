import { ApiError, generalError } from './errors';
import { supabase } from './supabase';

type Options = {
  method?: string;
  body?: unknown;
  idempotencyKey?: string;
  /** Pass the one from TanStack Query, so a request nobody waits for any more is cancelled. */
  signal?: AbortSignal;
};

const send = (path: string, init: Options, token?: string) =>
  fetch(process.env.EXPO_PUBLIC_API_URL + path, {
    method: init.method ?? 'GET',
    signal: init.signal,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(init.idempotencyKey && { 'Idempotency-Key': init.idempotencyKey }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });

export async function api<T>(path: string, init: Options = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  let res = await send(path, init, data.session?.access_token);
  if (res.status === 401 && data.session) {
    // The token ran out early, for example because the phone's clock is wrong. If the session
    // itself has ended, Supabase says so and the page returns to sign-in.
    const fresh = (await supabase.auth.refreshSession()).data.session;
    if (fresh) {
      res = await send(path, init, fresh.access_token);
      if (res.status === 401) await supabase.auth.signOut({ scope: 'local' });
    }
  }
  if (res.status === 204) return undefined as T;
  // The gateway answers in plain text when no service can.
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.code ?? 'unknown', json?.message ?? generalError);
  return json as T;
}

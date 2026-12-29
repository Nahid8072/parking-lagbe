import { ApiError, generalError } from './errors';
import { supabase } from './supabase';

type Options = {
  method?: string;
  body?: unknown;
  idempotencyKey?: string;
  /** Pass the one from TanStack Query, so a request nobody waits for any more is cancelled. */
  signal?: AbortSignal;
};

export async function api<T>(path: string, init: Options = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(process.env.EXPO_PUBLIC_API_URL + path, {
    method: init.method ?? 'GET',
    signal: init.signal,
    headers: {
      'Content-Type': 'application/json',
      ...(data.session && { Authorization: `Bearer ${data.session.access_token}` }),
      ...(init.idempotencyKey && { 'Idempotency-Key': init.idempotencyKey }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (res.status === 204) return undefined as T;
  // The gateway answers in plain text when no service can.
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.code ?? 'unknown', json?.message ?? generalError);
  return json as T;
}

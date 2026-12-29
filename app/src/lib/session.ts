import type { AuthChangeEvent, Session as Tokens } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';

import { supabase } from './supabase';

export type Role = 'user' | 'owner' | 'admin';

export type Session =
  /** Not known yet. Always so on the server and in the first moment of a page. */
  | { status: 'loading' }
  /** `why` is set when a session ended while this page was open or loading. */
  | { status: 'guest'; why?: 'ended' | 'left' | 'suspended' }
  | { status: 'user'; id: string; email: string; role: Role };

const loading: Session = { status: 'loading' };
let session: Session = loading;
let why: 'left' | 'suspended' | undefined;
const listeners = new Set<() => void>();

/** The database writes the role into the token. It only decides what to show: the services check it again. */
function roleOf(token: string): string {
  try {
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).user_role;
  } catch {
    return 'user';
  }
}

function set(next: Session) {
  // Supabase repeats itself, for example each time the tab comes back into view.
  if (JSON.stringify(next) === JSON.stringify(session)) return;
  session = next;
  listeners.forEach((changed) => changed());
}

function changed(event: AuthChangeEvent, tokens: Tokens | null) {
  if (tokens) {
    const role = roleOf(tokens.access_token);
    if (role === 'suspended') {
      why = 'suspended';
      // Supabase calls this function while it holds its lock, so do not call back into it now.
      setTimeout(() => supabase.auth.signOut({ scope: 'local' }), 0);
      return;
    }
    set({ status: 'user', id: tokens.user.id, email: tokens.user.email ?? '', role: role === 'owner' || role === 'admin' ? role : 'user' });
  } else if (event === 'SIGNED_OUT') {
    set({ status: 'guest', why: why ?? 'ended' });
    why = undefined;
  } else if (session.status !== 'guest') {
    set({ status: 'guest' });
  }
}

if (typeof window !== 'undefined') supabase.auth.onAuthStateChange(changed);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useSession = () =>
  useSyncExternalStore(
    subscribe,
    () => session,
    () => loading,
  );

/** On this device, or on every device. On this device it also works without a connection. */
export async function signOut(everywhere = false) {
  why = 'left';
  const { error } = await supabase.auth.signOut({ scope: everywhere ? 'global' : 'local' });
  // Reached only if nothing was signed out, or the listener has already used it.
  why = undefined;
  return error && session.status === 'user' ? error : null;
}

export const homeOf = (role: Role) => (role === 'owner' ? '/owner' : '/') as '/owner' | '/';

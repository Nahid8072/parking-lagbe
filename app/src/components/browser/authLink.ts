// What a link from an email says. Supabase puts it after the # in the address, where only
// the browser sees it. It is read once, while the page loads, before Supabase clears it.

/** The only pages where a link may sign someone in. Anywhere else it is ignored. */
export const linkPaths = ['/confirm', '/reset-password'];

const resetKey = 'parking-lagbe:reset';
type Link = 'good' | 'bad' | 'none';

const stored = {
  // Some private windows refuse storage. Then a reload needs a new link, nothing worse.
  get: () => {
    try {
      return sessionStorage.getItem(resetKey) !== null;
    } catch {
      return false;
    }
  },
  set: (on: boolean) => {
    try {
      if (on) sessionStorage.setItem(resetKey, '1');
      else sessionStorage.removeItem(resetKey);
    } catch {}
  },
};

function read(): Link {
  if (typeof window === 'undefined' || !linkPaths.includes(window.location.pathname)) return 'none';
  const hash = new URLSearchParams(window.location.hash.slice(1));
  if (hash.has('access_token')) {
    // Phones reload a page after a visit to a password manager. The address is clean by then.
    stored.set(hash.get('type') === 'recovery');
    return 'good';
  }
  if (hash.has('error_code') || hash.has('error')) {
    stored.set(false);
    return 'bad';
  }
  return window.location.pathname === '/reset-password' && stored.get() ? 'good' : 'none';
}

let link = read();

export const authLink = {
  get: () => link,
  /** After the link did its job, so that the page cannot be used again without a new one. */
  done: () => {
    link = 'none';
    stored.set(false);
  },
};

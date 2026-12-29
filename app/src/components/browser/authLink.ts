// What a link from an email says. Supabase puts it after the # in the address, where only
// the browser sees it. Whoever has these tokens is signed in, so they must not stay there.

/** The only pages where a link may sign someone in. Anywhere else it is ignored. */
const linkPaths = ['/confirm', '/reset-password'];

/**
 * +html.tsx puts this in the head of every page. It takes the tokens out of the address
 * before the router starts, because the router would write them back.
 */
export const takeLinkScript = `if (${JSON.stringify(linkPaths)}.includes(location.pathname) && location.hash) {
  window.authLinkHash = location.hash;
  history.replaceState(null, '', location.pathname + location.search);
}`;

const resetKey = 'parking-lagbe:reset';
type Tokens = { access_token: string; refresh_token: string };
/** 'open' is a password page that was reloaded: its link has already signed this browser in. */
type Link = Tokens | 'open' | 'bad' | 'none';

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
  if (typeof window === 'undefined') return 'none';
  const hash = new URLSearchParams((window as { authLinkHash?: string }).authLinkHash?.slice(1));
  const [access_token, refresh_token] = [hash.get('access_token'), hash.get('refresh_token')];
  if (access_token && refresh_token) {
    // Phones reload a page after a visit to a password manager. The address is clean by then.
    stored.set(hash.get('type') === 'recovery');
    return { access_token, refresh_token };
  }
  if (hash.has('error_code') || hash.has('error')) {
    stored.set(false);
    return 'bad';
  }
  return window.location.pathname === '/reset-password' && stored.get() ? 'open' : 'none';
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

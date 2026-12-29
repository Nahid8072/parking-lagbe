// Makes one customer and one owner in the local Supabase, signs them in, and saves the
// sign-ins in e2e/.auth/ for the screen checks. Safe to run again.
//
//   node e2e/make-accounts.mjs
//
// It needs `npx supabase start` and the API at EXPO_PUBLIC_API_URL. A saved sign-in lasts an
// hour, so run it before each audit. WEB_URL must be the address that the audit opens.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { createClient } from '@supabase/supabase-js';

// For the local database only, so it may stand here. Use it to sign in by hand.
const password = 'local-test-only';
const accounts = {
  customer: { email: 'customer@example.com', full_name: 'Mohammad Abdullah Al Mamun Chowdhury Rahman', phone: '+8801712345678', role: 'user' },
  owner: { email: 'owner@example.com', full_name: 'Test Owner', phone: '', role: 'owner' },
};

const api = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
const web = process.env.WEB_URL ?? 'http://localhost:8081';
const root = fileURLToPath(new URL('../..', import.meta.url));
const status = JSON.parse(execSync('npx --yes supabase@3.8.0 status -o json', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString());
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? status.API_URL;

// Never against a real project: these accounts have a password that everyone can read.
for (const address of [url, status.API_URL, api, web]) {
  if (!['127.0.0.1', 'localhost'].includes(new URL(address).hostname)) {
    console.error(`Refused: ${address} is not on this computer. Test accounts are for local development only.`);
    process.exit(1);
  }
}

const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};
const admin = createClient(url, status.SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const dir = new URL('./.auth/', import.meta.url);
mkdirSync(dir, { recursive: true });

async function signIn(name, { email, ...profile }) {
  const made = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: profile });
  if (made.error && made.error.code !== 'email_exists') throw made.error;
  // Supabase writes the sign-in here under the same name that it uses in the browser.
  const saved = new Map();
  const client = createClient(url, status.PUBLISHABLE_KEY, {
    auth: {
      autoRefreshToken: false,
      storage: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => void saved.set(k, v), removeItem: (k) => void saved.delete(k) },
    },
  });
  const { session } = must(await client.auth.signInWithPassword({ email, password }));
  const localStorage = [...saved].map(([key, value]) => ({ name: key, value }));
  writeFileSync(new URL(`${name}.json`, dir), JSON.stringify({ cookies: [], origins: [{ origin: new URL(web).origin, localStorage }] }));
  return async (path, init) => {
    const res = await fetch(api + path, { ...init, headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' } });
    if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
    return res.json();
  };
}

const customer = await signIn('customer', accounts.customer);
await signIn('owner', accounts.owner);

// One vehicle with long texts, so the audit sees how they wrap.
let [vehicle] = await customer('/v1/vehicles');
vehicle ??= await customer('/v1/vehicles', {
  method: 'POST',
  body: JSON.stringify({ vehicle_type: 'car', registration_number: 'CHATTOGRAM METRO-GHA 12-3456', brand: 'Mercedes-Benz', model: 'E 350 e Exclusive Estate', color: 'Selenite grey metallic' }),
});
writeFileSync(new URL('data.json', dir), JSON.stringify({ vehicle: vehicle.id }));
console.log('Saved the sign-ins of customer@example.com and owner@example.com in e2e/.auth/');

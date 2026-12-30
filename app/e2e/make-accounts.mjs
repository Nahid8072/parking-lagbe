// Makes a customer and four owners in the local Supabase, signs them in, and saves the
// sign-ins in e2e/.auth/ for the screen checks. Safe to run again.
//
//   node e2e/make-accounts.mjs
//
// It needs `npx supabase start` and the API at EXPO_PUBLIC_API_URL. A saved sign-in lasts an
// hour, so run it before each audit. WEB_URL must be the address that the audit opens.
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { createClient } from '@supabase/supabase-js';

// For the local database only, so it may stand here. Use it to sign in by hand.
const password = 'local-test-only';
const accounts = {
  customer: { email: 'customer@example.com', full_name: 'Mohammad Abdullah Al Mamun Chowdhury Rahman', phone: '+8801712345678', role: 'user' },
  owner: { email: 'owner@example.com', full_name: 'Test Owner', phone: '', role: 'owner' },
  newOwner: { email: 'new-owner@example.com', full_name: 'Owner Without Garages', phone: '', role: 'owner' },
  searchOwner: { email: 'search-owner@example.com', full_name: 'Owner For Searches', phone: '', role: 'owner' },
  testOwner: { email: 'test-owner@example.com', full_name: 'Owner For Tests', phone: '', role: 'owner' },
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
  const call = async (path, init) => {
    const res = await fetch(api + path, { ...init, headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' } });
    if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
    return res.json();
  };
  return { call, client, id: session.user.id };
}

const { call: customer } = await signIn('customer', accounts.customer);
const owner = await signIn('owner', accounts.owner);
await signIn('newOwner', accounts.newOwner);
await signIn('testOwner', accounts.testOwner);
const searchOwner = await signIn('searchOwner', accounts.searchOwner);

// One vehicle with long texts, so the audit sees how they wrap.
let [vehicle] = await customer('/v1/vehicles');
vehicle ??= await customer('/v1/vehicles', {
  method: 'POST',
  body: JSON.stringify({ vehicle_type: 'car', registration_number: 'CHATTOGRAM METRO-GHA 12-3456', brand: 'Mercedes-Benz', model: 'E 350 e Exclusive Estate', color: 'Selenite grey metallic' }),
});

// Two garages: one with a photo and long texts, and one that is closed and has only what it needs.
async function addGarage(garage, by = owner) {
  const path = `${by.id}/${randomBytes(16).toString('hex')}`;
  for (const ending of ['', '-small']) {
    must(await by.client.storage.from('garage-images').upload(`${path}${ending}.jpg`, readFileSync(new URL('garage.jpg', import.meta.url)), { contentType: 'image/jpeg' }));
  }
  return by.call('/v1/owner/garages', { method: 'POST', body: JSON.stringify({ ...garage, image_path: `${path}.jpg` }) });
}
let garage = (await owner.call('/v1/owner/garages')).find((g) => g.landmark);
if (!garage) {
  await addGarage({
    name: 'Abir Home', address: '445', district: 'Dhaka', area: 'Matikata', latitude: 23.8203, longitude: 90.3925,
    price_per_hour: '45.50', total_spaces: 1, vehicle_type: 'motorcycle', open_time: '00:00', close_time: '24:00', is_active: false,
  });
  const amenities = await owner.call('/v1/amenities');
  garage = await addGarage({
    name: 'Bashundhara Residential Area Block D Underground Parking', address: 'Plot 1234, Road 15 (East), Block D, Bashundhara Residential Area, beside the central mosque',
    division: 'Dhaka', district: 'Dhaka', area: 'Bashundhara Residential Area', landmark: 'Opposite the Evercare Hospital emergency gate', postal_code: '1229',
    latitude: 23.8151, longitude: 90.4312, price_per_hour: '12500.00', total_spaces: 120, vehicle_type: 'suv', open_time: '06:00', close_time: '23:30',
    description: 'The entrance is narrow. Drive slowly.\nThe guard shows you your space.', amenity_ids: amenities.slice(0, 5).map((a) => a.id),
  });
}

// What the search shows, in a town where no other test puts garages. Two are at the same address.
const sylhet = { district: 'Sylhet', division: 'Sylhet', vehicle_type: 'car', open_time: '00:00', close_time: '24:00', total_spaces: 3 };
const searchable = [
  { name: 'Ambarkhana Point Parking', address: '12 Airport Road', area: 'Ambarkhana', latitude: 24.905, longitude: 91.87, price_per_hour: '45.50' },
  { name: 'Zindabazar Budget Garage', address: '3 Zindabazar Road', area: 'Zindabazar', latitude: 24.8955, longitude: 91.8712, price_per_hour: '30.00' },
  { name: 'Shahjalal Uposhahar Underground Parking Beside The Central Community Centre', address: 'Block D, Road 34, Shahjalal Uposhahar, opposite the northern gate of the community centre', area: 'Shahjalal Uposhahar Residential Area', latitude: 24.8895, longitude: 91.8925, price_per_hour: '12500.00', full: true },
  { name: 'Twin Garage East', address: '1 Subidbazar', area: 'Subidbazar', latitude: 24.9062, longitude: 91.855, price_per_hour: '60.00' },
  { name: 'Twin Garage West', address: '1 Subidbazar', area: 'Subidbazar', latitude: 24.9062, longitude: 91.855, price_per_hour: '55.00' },
];
const there = await searchOwner.call('/v1/owner/garages');
const allAmenities = await owner.call('/v1/amenities');
const searched = {};
for (const { full, ...g } of searchable) {
  const made = there.find((t) => t.name === g.name) ?? (await addGarage({ ...sylhet, ...g, landmark: full ? 'Next to the water tank' : undefined, description: full ? 'The entrance is narrow. Drive slowly.' : undefined, amenity_ids: allAmenities.slice(0, full ? 6 : 1).map((a) => a.id) }, searchOwner));
  searched[g.name] = made.id;
}
writeFileSync(new URL('data.json', dir), JSON.stringify({ vehicle: vehicle.id, garage: garage.id, searched }));
console.log(`Saved the sign-ins of ${Object.values(accounts).map((a) => a.email).join(', ')} in e2e/.auth/`);

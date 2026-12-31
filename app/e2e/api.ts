import { expect, type Locator, type Page } from '@playwright/test';
// What the tests need besides the page itself: the API, and the local database.
import { testOwner } from './pages';

// Not imports, because this project has no types for Node.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const [{ readFileSync }, { execFileSync }] = [require('fs'), require('child_process')];

const api = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
let made = 0;
export const newName = () => `Garage ${Date.now()}-${process.pid}-${++made}`;

/** Calls the API as one of the accounts in pages.ts. */
export async function call(as: string, path: string, init: { method?: string; body?: unknown; key?: string } = {}) {
  const { value } = JSON.parse(readFileSync(as, 'utf8')).origins[0].localStorage[0];
  const res = await fetch(api + path, {
    method: init.method,
    body: init.body ? JSON.stringify(init.body) : undefined,
    headers: { Authorization: `Bearer ${JSON.parse(value).access_token}`, 'Content-Type': 'application/json', 'Idempotency-Key': init.key ?? '' },
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? undefined : res.json();
}

/** The ID of one of the accounts. */
export const userOf = (as: string): string => JSON.parse(JSON.parse(readFileSync(as, 'utf8')).origins[0].localStorage[0].value).user.id;

/** The photo only has to have a good name: these tests do not look at it. */
export async function makeGarage(change = {}) {
  const { value } = JSON.parse(readFileSync(testOwner, 'utf8')).origins[0].localStorage[0];
  const id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  return call(testOwner, '/v1/owner/garages', {
    method: 'POST',
    body: {
      name: newName(), address: '445, Matikata', district: 'Dhaka', division: 'Dhaka', area: 'Matikata', landmark: 'Local market', postal_code: '1206', latitude: 23.8203, longitude: 90.3925,
      price_per_hour: '45.50', total_spaces: 2, vehicle_type: 'suv', open_time: '00:00', close_time: '24:00', description: 'Narrow gate',
      image_path: `${JSON.parse(value).user.id}/${id}.jpg`, ...change,
    },
  });
}

/** For what only time can do, such as a deadline that comes closer. Always the database on this computer. */
export const sql = (text: string) => execFileSync('docker', ['exec', 'supabase_db_parking-lagbe', 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAtc', text]).toString().trim();

/** Finds a card in a list with pages. Earlier runs leave so many that a new one may be on a later page. */
export async function findCard(page: Page, card: Locator) {
  const more = page.getByRole('button', { name: 'Show more' });
  await expect(async () => {
    if (await card.count()) return;
    if (await more.isVisible()) await more.click();
    await expect(card).toHaveCount(1, { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
}

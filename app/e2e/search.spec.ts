// Finding a garage, against the local API and a stand-in for Google Maps (see test.ts).
import type { Page } from '@playwright/test';

import { customer, garages, owner, sylhet, sylhetClose } from './pages';
import { expect, googleRequests, test } from './test';

test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, actionTimeout: 10_000 });

const ambarkhana = 'Ambarkhana Point Parking';
const zindabazar = 'Zindabazar Budget Garage';
const uposhahar = 'Shahjalal Uposhahar Underground Parking Beside The Central Community Centre';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
const params = (page: Page) => Object.fromEntries(new URL(page.url()).searchParams);
const pathname = (page: Page) => new URL(page.url()).pathname;
const pin = (page: Page, name: string) => page.locator(`gmp-advanced-marker[title^="${name}"]`);
/** The names in "All garages", in order. */
const names = (page: Page) => page.locator('[data-pane=list] [data-grid] [role=heading]').allTextContents();
const closed = (page: Page) => expect(page.getByRole('dialog')).toHaveCount(0);
const scriptLoads = (page: Page) => googleRequests.get(page)!.filter((u) => u.includes('/maps/api/js')).length;
const mapsMade = (page: Page) => page.evaluate(() => (window as unknown as { __maps?: unknown[] }).__maps?.length ?? 0);
const searches = (page: Page) => {
  const seen: URLSearchParams[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/v1/garages/search')) seen.push(new URL(r.url()).searchParams);
  });
  return seen;
};
async function drag(page: Page, dx: number, dy: number) {
  const box = (await page.locator('.gm-style').boundingBox())!;
  const [x, y] = [box.x + box.width - 40, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2);
  await page.mouse.move(x + dx, y + dy);
  await page.mouse.up();
}

test('the list: recommendations, filters in the address, Back and reload', async ({ page }) => {
  await page.goto(sylhet);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parking near Ambarkhana');
  await expect(page.getByText('5 garages, nearest first')).toBeVisible();
  expect((await names(page))[0]).toBe(ambarkhana);
  await expect(page.getByText(/^Cheapest: ৳30 per hour$/)).toBeVisible();
  await expect(page.getByText(/^Nearest: /)).toBeVisible();
  await expect(page.getByText('Best match of distance, price and rating')).toBeVisible();
  await expect(page.getByText(/\bAI\b/)).toHaveCount(0);

  await button(page, 'Filters').click();
  await button(page, 'Cheapest').click();
  await page.getByLabel('Highest price per hour').fill('56');
  await button(page, 'Show garages').click();
  await closed(page);
  await expect(page.getByText('3 garages, cheapest first')).toBeVisible();
  await expect.poll(() => names(page)).toEqual([zindabazar, ambarkhana, 'Twin Garage West']);
  expect(params(page)).toMatchObject({ place: 'Ambarkhana', max: '56', sort: 'price' });

  await page.locator('[data-pane=list] [data-grid]').getByRole('link').first().click();
  await expect(page.getByRole('heading', { level: 1, name: zindabazar })).toBeVisible();
  expect(pathname(page)).toBe(`/garages/${garages[zindabazar]}`);
  await expect(page.getByText(/from Ambarkhana$/).filter({ visible: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByText('3 garages, cheapest first')).toBeVisible();
  expect(params(page)).toMatchObject({ max: '56', sort: 'price' });

  await page.reload();
  await expect(page.getByText('3 garages, cheapest first')).toBeVisible();
  await button(page, 'Filters (2)').click();
  await expect(page.getByLabel('Highest price per hour')).toHaveValue('56');
  await button(page, 'Clear all').click();
  await expect(page.getByText('5 garages, nearest first')).toBeVisible();
  await expect.poll(() => params(page)).toEqual({ place: 'Ambarkhana', lat: '24.90400', lng: '91.87000' }); // follows the page a moment later
  expect(googleRequests.get(page)).toEqual([]);
});

test('the period starts with the next hour, and what is chosen goes along to the garage', async ({ page }) => {
  const asked = searches(page);
  await page.goto(sylhet);
  await expect(page.getByText('5 garages, nearest first')).toBeVisible();
  const [from, to] = [Date.parse(asked[0].get('from')!), Date.parse(asked[0].get('to')!)];
  expect(from).toBeGreaterThan(Date.now() - 60_000);
  expect(from).toBeLessThanOrEqual(Date.now() + 31 * 60_000);
  expect(to - from).toBeLessThanOrEqual(3_600_000);

  await button(page, /^Time: /).click();
  await button(page, 'Tomorrow').click();
  await page.getByRole('button', { name: /^From: / }).click();
  await page.getByRole('radio', { name: '9:00 AM', exact: true }).click();
  await button(page, '3 hours').click();
  await button(page, 'Use this time').click();
  await closed(page);
  await expect(button(page, 'Time: Tomorrow 9:00 AM – 12:00 PM')).toBeVisible();
  expect(params(page)).toMatchObject({ from: '09:00', to: '12:00' });
  await expect.poll(() => new Date(asked.at(-1)!.get('from')!).getUTCHours()).toBe(3); // 9 in Dhaka

  await page.locator('[data-pane=list] [data-grid]').getByRole('link').first().click();
  await expect(page.getByRole('heading', { level: 1, name: ambarkhana })).toBeVisible();
  await expect(button(page, 'Time: Tomorrow 9:00 AM – 12:00 PM')).toBeVisible();
  await expect(page.getByText('for 3 hours')).toBeVisible();
  await expect(page.getByText('৳136.50')).toBeVisible();
});

test('the map: one load, pins, sheet, and a new search after it moved', async ({ page }) => {
  const asked = searches(page);
  await page.goto(sylhetClose);
  await expect(page.getByText('4 garages, nearest first')).toBeVisible();
  expect(googleRequests.get(page)).toEqual([]);

  await button(page, 'Map view').click();
  await expect(pin(page, ambarkhana)).toBeVisible();
  await expect(pin(page, zindabazar)).toBeVisible();
  await expect(page.locator('gmp-advanced-marker[title="2 garages"]')).toHaveText('2'); // the twins
  await expect(page.getByText('4 garages', { exact: true }).filter({ visible: true })).toBeVisible();
  await page.waitForTimeout(700);
  expect(asked.length).toBe(1); // opening the map is not a move
  const purple = await pin(page, ambarkhana).locator('[data-pin] > div').evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(purple).toBe('rgb(124, 58, 237)');

  await pin(page, ambarkhana).click();
  const sheet = page.getByRole('dialog', { name: ambarkhana });
  await expect(sheet.getByText('3 spaces left')).toBeVisible();
  await expect(sheet.getByText('৳45.50 per hour')).toBeVisible();
  await expect(sheet.getByText('No reviews yet')).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Book now' })).toBeVisible();
  await expect(pin(page, ambarkhana).locator('[data-pin] > div')).toHaveCSS('background-color', 'rgb(91, 33, 182)');
  await expect(sheet).toBeFocused(); // it is open now, and Back belongs to it
  await page.goBack(); // closes the sheet, not the page
  await closed(page);
  expect(pathname(page)).toBe('/map');
  await page.waitForTimeout(700);
  expect(asked.length).toBe(1); // moving the pin above the sheet is not a search

  await drag(page, -120, 60);
  await expect.poll(() => asked.length).toBe(2);
  expect(params(page).area).toBeTruthy();
  expect(asked[1].get('near_lat')).toBe('24.904'); // distances still start from the chosen place

  await button(page, 'List only').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parking in this part of the map');
  await button(page, 'Map view').click();
  await expect(pin(page, ambarkhana)).toBeVisible();
  await pin(page, ambarkhana).click();
  await sheet.getByRole('button', { name: 'View details' }).click();
  await expect(page.getByRole('heading', { level: 1, name: ambarkhana })).toBeVisible();
  await page.goBack();
  await expect(pin(page, ambarkhana)).toBeVisible();
  expect(scriptLoads(page)).toBe(1);
  expect(await mapsMade(page)).toBe(1);
});

test('garages at one address come apart by tapping again', async ({ page }) => {
  await page.goto(`${sylhetClose}&view=map`);
  const twins = page.locator('gmp-advanced-marker[title="2 garages"]');
  const zoom = () => page.evaluate(() => (window as unknown as { __maps: { zoom: number }[] }).__maps[0].zoom);
  await expect(twins).toBeVisible();
  while ((await zoom()) < 18) {
    const before = await zoom();
    await twins.click();
    await expect.poll(zoom).toBeGreaterThan(before);
    await page.waitForTimeout(150);
  }
  const seen = new Set<string>();
  for (let i = 0; i < 2; i++) {
    await twins.click();
    seen.add((await page.getByRole('dialog').getByRole('heading').first().textContent())!);
    await button(page, 'Close').click();
    await closed(page);
  }
  expect([...seen].sort()).toEqual(['Twin Garage East', 'Twin Garage West']);
});

test('a full garage is red, says so in words, and cannot be booked', async ({ page }) => {
  // The answer of the API is changed here, so that this garage stays free for the other tests.
  await page.route(/\/v1\/garages\//, async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    for (const g of body.garages ?? [body]) if (g.name === uposhahar) g.spaces_left = 0;
    await route.fulfill({ response: res, json: body });
  });
  await page.goto(`${sylhet}&view=map`);
  await expect(pin(page, uposhahar)).toHaveAttribute('title', /Full$/);
  await expect(pin(page, uposhahar).locator('[data-pin] > div')).toHaveCSS('background-color', 'rgb(220, 38, 38)');
  await pin(page, uposhahar).click();
  await expect(page.getByRole('dialog').getByText('Full at this time')).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Book now' })).toBeDisabled();
  await button(page, 'View details').click();
  await expect(page.getByRole('heading', { level: 1, name: uposhahar })).toBeVisible();
  await expect(button(page, 'Book now')).toBeDisabled();
});

test('on a desktop the list stays next to the map', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${sylhet}&view=map`);
  await expect(pin(page, ambarkhana)).toBeVisible();
  await expect(page.getByText('5 garages, nearest first')).toBeVisible();
  const [list, map] = [(await page.locator('[data-pane=list]').boundingBox())!, (await page.locator('.gm-style').boundingBox())!];
  expect(list.x + list.width).toBeLessThanOrEqual(map.x + 1);
  expect(map.width).toBeGreaterThan(400);
});

test.describe('when Google does not give a map, the list still works', () => {
  const says = (page: Page) => page.getByText('The map is not available now').filter({ visible: true });
  async function listWorks(page: Page) {
    await expect(says(page)).toBeVisible();
    await button(page, 'Show the list').click();
    await expect(page.getByText('4 garages, nearest first')).toBeVisible();
  }
  test('the script does not arrive', async ({ page }) => {
    await page.route('https://maps.googleapis.com/**', (r) => r.abort());
    await page.goto(`${sylhetClose}&view=map`);
    await listWorks(page);
  });
  test('the key is refused', async ({ page }) => {
    await page.goto(`${sylhetClose}&view=map`);
    await expect(pin(page, ambarkhana)).toBeVisible();
    await page.evaluate(() => (window as unknown as { gm_authFailure: () => void }).gm_authFailure());
    await listWorks(page);
  });
  test('Google draws its own message, as for a used up quota', async ({ page }) => {
    await page.goto(`${sylhetClose}&view=map`);
    await expect(pin(page, ambarkhana)).toBeVisible();
    await page.locator('.gm-style').evaluate((e) => (e.innerHTML = '<div class="gm-err-container">Oops</div>'));
    await listWorks(page);
  });
});

test.describe('location', () => {
  test.use({ geolocation: { latitude: 24.89551, longitude: 91.87123, accuracy: 20 } });

  test('allowed: explains first, sorts from here, and tells nobody', async ({ page, context, browserName }) => {
    const asked = searches(page);
    await page.goto(sylhet);
    await expect(page.getByText('5 garages, nearest first')).toBeVisible();
    await button(page, /^Search near/).click();
    await button(page, 'Use my location').click();
    await expect(page.getByRole('dialog', { name: 'Use your location?' })).toBeVisible();
    expect(asked.length).toBe(1);
    await context.grantPermissions(['geolocation']);
    await button(page, 'Continue').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parking near you');
    await expect.poll(async () => (await names(page))[0]).toBe(zindabazar);
    expect(params(page)).toEqual({ near: 'me' });
    expect(asked.at(-1)!.get('lat')).toBe('24.8955'); // rounded to about 11 m

    await button(page, 'Map view').click();
    await expect(page.locator('gmp-advanced-marker[title="You are here"]')).toBeVisible();
    await drag(page, -100, 0);
    await expect.poll(() => asked.at(-1)!.get('near_lat')).toBe('24.8955');
    expect(params(page)).toEqual({ near: 'me', view: 'map' }); // it would give away where they are
    const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
    expect(kept).not.toMatch(/24\.89|91\.87/);

    // A reload goes on, because it was allowed in this tab. WebKit cannot say that it was.
    if (browserName === 'chromium') {
      await page.reload();
      await expect(page.locator('gmp-advanced-marker[title="You are here"]')).toBeVisible();
    }
  });
});

test('location refused: the search goes on, and says how to allow it', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.watchPosition = (_, failed) => {
      setTimeout(() => failed!({ code: 1 } as GeolocationPositionError));
      return 1;
    };
    navigator.permissions.query = async () => ({ state: 'prompt' }) as PermissionStatus;
  });
  await page.goto(sylhet);
  await expect(page.getByText('5 garages, nearest first')).toBeVisible();
  await button(page, /^Search near/).click();
  await button(page, 'Use my location').click();
  await button(page, 'Continue').click();
  await expect(page.getByText(/^Enable location or select manually\./)).toBeVisible();
  await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
  await button(page, 'How to allow it').click();
  await expect(page.getByRole('dialog', { name: 'Your location is blocked' })).toBeVisible();
  await button(page, 'Choose an area instead').click();
  await page.getByLabel('Area, address or garage').fill('zindabaz');
  await button(page, /^Zindabazar/).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parking near Zindabazar');
  await expect.poll(async () => (await names(page))[0]).toBe(zindabazar);
  await expect(page.getByText(/^Enable location/)).toHaveCount(0);
});

test('search by the name of a garage, and a name that nothing has', async ({ page }) => {
  await page.goto('/map');
  await button(page, /^Search near/).click();
  const field = page.getByLabel('Area, address or garage');
  await expect(field).toBeFocused();
  await field.fill('qqqqqq');
  await expect(page.getByRole('dialog').getByText(/^(Nothing found|No area or garage has this name)/)).toBeVisible();
  await field.fill('Zindabazar Budget');
  await page.getByRole('button', { name: new RegExp(`^${zindabazar}`) }).click();
  await expect(page.getByRole('heading', { level: 1, name: zindabazar })).toBeVisible();
});

test('an empty area offers the next thing to try', async ({ page }) => {
  await page.goto('/map?place=Teknaf&lat=20.86000&lng=92.30000&max=5');
  await expect(page.getByText('No garages found in this area').filter({ visible: true })).toBeVisible();
  await button(page, 'Clear filters').click();
  await button(page, 'Search within 20 km').click();
  await expect.poll(() => params(page)).toMatchObject({ radius: '20000' });
  await button(page, 'Choose another area').click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('the page of a garage: directions, and booking asks a guest to sign in', async ({ page }) => {
  await page.goto(`/garages/${garages[ambarkhana]}`);
  await expect(page).toHaveTitle(`${ambarkhana} | Parking Lagbe`);
  await page.evaluate(() => {
    window.open = (url) => {
      document.title = String(url);
      return null;
    };
  });
  await button(page, 'Directions').click();
  await expect(page).toHaveTitle('https://www.google.com/maps/dir/?api=1&destination=24.905,91.87');
  await page.getByRole('link', { name: 'Book now' }).click();
  await expect.poll(() => pathname(page)).toBe('/sign-in');
  expect(params(page).next).toMatch(new RegExp(`^/garages/${garages[ambarkhana]}/book\\?`));

  await page.goto('/garages/00000000-0000-0000-0000-000000000000');
  await expect(page.getByText('This garage is not taking bookings')).toBeVisible();
});

test.describe('signed in as a customer', () => {
  test.use({ storageState: customer });
  test('can go on to book', async ({ page }) => {
    await page.goto(`/garages/${garages[ambarkhana]}`);
    await page.getByRole('link', { name: 'Book now' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Book parking' })).toBeVisible();
  });
});

test.describe('signed in as an owner', () => {
  test.use({ storageState: owner });
  test('can look, in pages without the tabs of a customer, but not book', async ({ page }) => {
    await page.goto(sylhet);
    await expect.poll(() => pathname(page)).toBe('/garages');
    expect(params(page)).toMatchObject({ place: 'Ambarkhana' });
    await expect(page.getByText('5 garages, nearest first')).toBeVisible();
    await page.locator('[data-pane=list] [data-grid]').getByRole('link').first().click();
    await expect(page.getByText('Only drivers can book')).toBeVisible();
    await expect(button(page, 'Book now')).toBeDisabled();
  });
});

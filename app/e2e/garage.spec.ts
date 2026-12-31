// An owner's garages from start to end, against the local Supabase, its storage and the API.
import type { BrowserType, FileChooser, Locator, Page } from '@playwright/test';

import { customer, testOwner } from './pages';
import { expect, test } from './test';

// Not imports, because this project has no types for Node.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const [{ readFileSync, statSync }, { Buffer }] = [require('fs'), require('buffer')];

test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, storageState: testOwner, actionTimeout: 10_000 });

const api = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
const photo = 'e2e/garage.jpg';
let made = 0;
const newName = () => `Garage ${Date.now()}-${process.pid}-${++made}`;

// Earlier steps stay in the document, hidden.
const button = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true }).filter({ visible: true });
const step = (page: Page, name: string) => expect(page.getByRole('heading', { level: 2, name, exact: true }).filter({ visible: true })).toBeVisible();
const text = (page: Page, words: string) => page.getByText(words, { exact: true }).filter({ visible: true });
const card = (page: Page, name: string) => page.getByRole('heading', { level: 2, name, exact: true }).locator('xpath=ancestor::*[.//img][1]');
const pathIs = (page: Page, path: string) => expect.poll(() => new URL(page.url()).pathname + new URL(page.url()).search).toBe(path);

async function choose(page: Page, label: string, option: string) {
  await page.getByRole('button', { name: `${label}: ` }).filter({ visible: true }).click();
  await page.getByRole('radio', { name: option, exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

async function pick(page: Page, file: Parameters<FileChooser['setFiles']>[0], by = 'Choose a photo') {
  const chooser = page.waitForEvent('filechooser');
  await button(page, by).click();
  await (await chooser).setFiles(file);
}

/** Calls the API as the owner of the tests, or as the customer. */
async function call(as: string, path: string, init: { method?: string; body?: unknown; key?: string } = {}) {
  const { value } = JSON.parse(readFileSync(as, 'utf8')).origins[0].localStorage[0];
  const res = await fetch(api + path, {
    method: init.method,
    body: init.body ? JSON.stringify(init.body) : undefined,
    headers: { Authorization: `Bearer ${JSON.parse(value).access_token}`, 'Content-Type': 'application/json', 'Idempotency-Key': init.key ?? '' },
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

/** The photo only has to have a good name: these tests do not look at it. */
async function makeGarage(change = {}) {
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

/**
 * Saves what a phone held upright makes: 12 megapixels stored sideways, with a note that says so.
 * Red is the top. A browser of its own makes it, because so large a canvas next to the website
 * made WebKit run out of memory. Always Chromium, so that both browsers get the same kind of file.
 */
async function savePhonePhoto(chromium: BrowserType, path: string) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const download = page.waitForEvent('download');
  await page.evaluate(async () => {
    const tile = new ImageData(256, 256);
    for (let i = 0; i < tile.data.length; i++) tile.data[i] = i % 4 === 3 ? 90 : Math.random() * 256;
    const noise = document.createElement('canvas');
    noise.width = noise.height = 256;
    noise.getContext('2d')!.putImageData(tile, 0, 0);
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [4000, 3000];
    const pen = canvas.getContext('2d')!;
    for (const [color, x] of [['#dd0000', 0], ['#0000dd', 2000]] as const) {
      pen.fillStyle = color;
      pen.fillRect(x, 0, 2000, 3000);
    }
    pen.fillStyle = pen.createPattern(noise, 'repeat')!;
    pen.fillRect(0, 0, 4000, 3000);
    const jpeg = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), 'image/jpeg', 0.97));
    const turned = 'ffe10022457869660000' + '4d4d002a00000008' + '0001' + '011200030000000100060000' + '00000000';
    const note = Uint8Array.from(turned.match(/../g)!, (h) => parseInt(h, 16));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([jpeg.slice(0, 2), note, jpeg.slice(2)]));
    link.download = 'IMG_1.jpg';
    link.click();
  });
  await (await download).saveAs(path);
  await browser.close();
}

test('create with a photo, reload halfway, finish, edit, close and reopen', async ({ page, playwright }, info) => {
  test.setTimeout(90_000);
  const name = newName();
  await page.goto('/owner/garages');
  await page.getByRole('link', { name: 'Add a garage' }).click();
  await step(page, 'Photo and name');
  await button(page, 'Next').click();
  await expect(text(page, 'Add a photo of the garage')).toBeVisible();
  await expect(text(page, 'Enter a garage name')).toBeVisible();

  const file = info.outputPath('IMG_1.jpg');
  await savePhonePhoto(playwright.chromium, file);
  expect(statSync(file).size).toBeGreaterThan(10_000_000);
  await pick(page, file);
  await field(page, 'Garage name').fill(name);
  await expect(page.getByRole('progressbar')).toHaveCount(0, { timeout: 30_000 });
  await expect(text(page, 'Add a photo of the garage')).toHaveCount(0);
  await button(page, 'Next').click();

  await step(page, 'Address');
  await button(page, 'Next').click();
  for (const message of ['Choose a district', 'Enter the area', 'Enter the full address']) await expect(text(page, message)).toBeVisible();
  await choose(page, 'District', "Cox's Bazar");
  await expect(button(page, 'Division: Chattogram')).toBeVisible();
  await choose(page, 'Division', 'Dhaka');
  await expect(button(page, 'District: Choose')).toBeVisible(); // it was not in this division
  await choose(page, 'District', 'Gazipur');
  await field(page, 'Area').fill('Tongi');

  // Phones reload a page that was in the background.
  await page.reload();
  await step(page, 'Address');
  await expect(text(page, 'We kept what you entered before.')).toBeVisible();
  await expect(button(page, 'District: Gazipur')).toBeVisible();
  await expect(field(page, 'Area')).toHaveValue('Tongi');
  await field(page, 'Full address').fill('House 445, Road 2');
  await button(page, 'Back').click();
  await step(page, 'Photo and name');
  await expect(field(page, 'Garage name')).toHaveValue(name);
  await expect(page.getByAltText('Your garage')).toBeVisible();
  await button(page, 'Next').click();
  await step(page, 'Address');
  await button(page, 'Next').click();

  await step(page, 'Location');
  await button(page, 'Next').click();
  await expect(text(page, 'Select the garage location')).toBeVisible();
  await button(page, 'Choose the location').click();
  await field(page, 'Latitude and longitude').fill('23.8915, 90.4023');
  await button(page, 'Use this location').click();
  await expect(text(page, 'Latitude 23.891500')).toBeVisible();
  await button(page, 'Next').click();

  await step(page, 'Price and spaces');
  await field(page, 'Price per hour').fill('0');
  await field(page, 'Parking spaces').fill('0');
  await button(page, 'Next').click();
  await expect(text(page, 'Enter a valid hourly price')).toBeVisible();
  await expect(text(page, 'Enter at least one parking space')).toBeVisible();
  await field(page, 'Price per hour').fill('45.50');
  await field(page, 'Parking spaces').fill('3');
  await field(page, 'Parking spaces').press('Enter');

  await step(page, 'Opening hours');
  await choose(page, 'Opens at', '10:00 PM');
  await choose(page, 'Closes at', '6:00 AM');
  await button(page, 'Next').click();
  await expect(text(page, 'Check opening and closing times')).toBeVisible();
  await choose(page, 'Opens at', '6:00 AM');
  await choose(page, 'Closes at', '12:00 AM (midnight)');
  await button(page, 'Next').click();

  await step(page, 'Amenities and description');
  await button(page, 'CCTV').click();
  await button(page, 'Add garage').click();
  await pathIs(page, '/owner/garages');
  const mine = card(page, name);
  await expect(mine).toContainText('House 445, Road 2, Tongi, Gazipur');
  await expect(mine).toContainText('৳45.50 per hour');
  await expect(mine).toContainText('3 of 3 spaces free now');
  await expect(mine).toContainText('6:00 AM – 12:00 AM');

  // The photo: two sizes, upright, and small enough for a list.
  const saved = (await call(testOwner, '/v1/owner/garages')).find((g: { name: string }) => g.name === name);
  expect(saved.description).toBeNull();
  const small = (await mine.locator('img').getAttribute('src'))!;
  expect(small).toContain('-small.');
  for (const [src, width, height, most] of [[small, 360, 480, 60_000], [small.replace('-small', ''), 1200, 1600, 900_000]] as const) {
    const bytes = (await (await fetch(src)).arrayBuffer()).byteLength;
    expect(bytes).toBeLessThanOrEqual(most);
    const seen = await page.evaluate(async (url) => {
      const image = new Image();
      image.src = URL.createObjectURL(await (await fetch(url)).blob());
      await image.decode();
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [image.width, image.height];
      const pen = canvas.getContext('2d')!;
      pen.drawImage(image, 0, 0);
      const at = (y: number) => [...pen.getImageData(image.width / 2, image.height * y, 1, 1).data];
      return { width: image.width, height: image.height, top: at(0.2), bottom: at(0.8) };
    }, src);
    expect([seen.width, seen.height]).toEqual([width, height]);
    expect(seen.top[0]).toBeGreaterThan(seen.top[2]);
    expect(seen.bottom[2]).toBeGreaterThan(seen.bottom[0]);
  }

  // A new form starts empty: the draft has done its job.
  await page.getByRole('link', { name: 'Add a garage' }).click();
  await step(page, 'Photo and name');
  await expect(field(page, 'Garage name')).toHaveValue('');
  await button(page, 'Back').click();

  await page.getByRole('link', { name: `Edit ${name}` }).click();
  await pathIs(page, `/owner/garages/${saved.id}/edit`);
  await expect(field(page, 'Garage name')).toHaveValue(name);
  await field(page, 'Garage name').fill(`${name} B`);
  await button(page, 'Save').click();
  await pathIs(page, '/owner/garages');
  await expect(card(page, `${name} B`)).toBeVisible();

  await button(page, `Close ${name} B`).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Close garage' }).click();
  await expect(card(page, `${name} B`)).toContainText('Closed');
  await page.reload();
  await expect(card(page, `${name} B`)).toContainText('Closed');
  await button(page, `Open ${name} B`).click();
  await expect(button(page, `Close ${name} B`)).toBeVisible();
  expect((await call(testOwner, `/v1/owner/garages/${saved.id}`)).is_active).toBe(true);
});

test('the Edit button opens a filled form, and clearing the description saves nothing', async ({ page }) => {
  const g = await makeGarage();
  await page.goto('/owner/garages');
  await page.getByRole('link', { name: `Edit ${g.name}` }).click();
  await step(page, 'Photo and name');
  await expect(page.getByAltText('Your garage')).toHaveAttribute('src', new RegExp(g.image_path.replace('.jpg', '-small.jpg')));
  await expect(button(page, 'SUV')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Next').click();
  await step(page, 'Address');
  for (const b of ['Division: Dhaka', 'District: Dhaka']) await expect(button(page, b)).toBeVisible();
  for (const [label, value] of Object.entries({ Area: 'Matikata', 'Full address': '445, Matikata', 'Landmark (optional)': 'Local market', 'Postal code (optional)': '1206' })) {
    await expect(field(page, label)).toHaveValue(value);
  }
  await button(page, 'Next').click();
  await step(page, 'Location');
  await expect(text(page, 'Longitude 90.392500')).toBeVisible();
  await button(page, 'Next').click();
  await step(page, 'Price and spaces');
  await expect(field(page, 'Price per hour')).toHaveValue('45.50');
  await expect(field(page, 'Parking spaces')).toHaveValue('2');
  await button(page, 'Next').click();
  await step(page, 'Opening hours');
  await expect(button(page, 'Open 24 hours')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Next').click();
  await step(page, 'Amenities and description');
  await expect(field(page, 'Description (optional)')).toHaveValue('Narrow gate');
  await field(page, 'Description (optional)').fill('  ');
  await button(page, 'Save').click();
  await pathIs(page, '/owner/garages');
  const { updated_at: _, ...now } = await call(testOwner, `/v1/owner/garages/${g.id}`);
  const { updated_at: __, ...before } = g;
  expect(now).toEqual({ ...before, description: null });
});

test('spaces cannot go below what is booked, and the owner is told where', async ({ page }) => {
  const g = await makeGarage();
  const start = new Date(Date.now() + 2 * 86_400_000);
  start.setUTCHours(6, 0, 0, 0);
  for (const key of ['a', 'b']) {
    await call(customer, '/v1/bookings', { method: 'POST', key: g.id + key, body: { garage_id: g.id, start_time: start, end_time: new Date(+start + 3_600_000) } });
  }
  await page.goto(`/owner/garages/${g.id}/edit?step=4`);
  await field(page, 'Parking spaces').fill('1');
  await button(page, 'Next').click();
  await step(page, 'Opening hours');
  await button(page, 'Save').click();
  await step(page, 'Price and spaces');
  await expect(text(page, 'Your bookings need more spaces than this. Enter a higher number')).toBeVisible();
  await field(page, 'Parking spaces').fill('4');
  await button(page, 'Save').click();
  await pathIs(page, '/owner/garages');
  await expect(card(page, g.name)).toContainText('of 4 spaces');
});

test('a failed upload can be tried again, also after going on', async ({ page }) => {
  let refuse = true;
  await page.route('**/storage/v1/object/garage-images/**', (r) => (refuse && r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page.goto('/owner/garages/new');
  await field(page, 'Garage name').fill('Retry');
  await pick(page, photo);
  await expect(text(page, 'Image upload failed. Try again')).toBeVisible();
  await button(page, 'Next').click();
  await step(page, 'Photo and name');
  refuse = false;
  await button(page, 'Try again').click();
  await expect(text(page, 'Image upload failed. Try again')).toHaveCount(0);
  await button(page, 'Next').click();
  await step(page, 'Address');
  await page.goBack(); // the phone's own Back button goes one step back
  await step(page, 'Photo and name');
  await expect(field(page, 'Garage name')).toHaveValue('Retry');

  await pick(page, { name: 'notes.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a photo') }, 'Choose another photo');
  await expect(text(page, 'This photo cannot be opened. Choose a JPG or PNG photo')).toBeVisible();
  await expect(button(page, 'Try again')).toHaveCount(0);

  await page.reload();
  await button(page, 'Start again').click();
  await expect(field(page, 'Garage name')).toHaveValue('');
  await page.reload();
  await expect(field(page, 'Garage name')).toHaveValue('');
});

test('sending an unfinished form leads to the first mistake', async ({ page }) => {
  await page.goto('/owner/garages/new?step=6');
  await button(page, 'Add garage').click();
  await step(page, 'Photo and name');
  await expect(text(page, 'Enter a garage name')).toBeVisible();
});

test.describe('location', () => {
  test.use({ geolocation: { latitude: 23.75, longitude: 90.39, accuracy: 12 }, permissions: ['geolocation'] });

  test('the phone sets it once, and never moves a position that the owner chose', async ({ page }) => {
    await page.goto('/owner/garages/new?step=3');
    await button(page, 'Choose the location').click();
    const position = field(page, 'Latitude and longitude');
    await button(page, 'Use my location').click();
    await expect(position).toHaveValue('23.750000, 90.390000');

    await position.fill('90.4125, 23.8103');
    await button(page, 'Use this location').click();
    await expect(text(page, 'Select a location in Bangladesh')).toBeVisible();
    await position.fill('23.8103, 90.4125');
    await button(page, 'Use my location').click();
    await expect(page.getByText('The position you chose has not changed.')).toBeVisible();
    await expect(position).toHaveValue('23.8103, 90.4125');
    await button(page, 'Move the garage to my location').click();
    await expect(position).toHaveValue('23.750000, 90.390000');

    await position.fill('23.8103, 90.4125');
    await button(page, 'Use this location').click();
    await expect(text(page, 'Latitude 23.810300')).toBeVisible();
    await button(page, 'Change the location').click();
    await expect(position).toHaveValue('23.810300, 90.412500');
    const box = (await page.getByRole('dialog').boundingBox())!;
    expect([box.width, box.height].map(Math.round)).toEqual([390, 844]);
  });
});

test('the owner puts the marker on the map, and the phone does not move it', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 23.75, longitude: 90.39, accuracy: 12 });
  await page.goto('/owner/garages/new?step=3');
  await button(page, 'Choose the location').click();
  const position = field(page, 'Latitude and longitude');
  const marker = page.locator('gmp-advanced-marker[title="The entrance of the garage"]');
  const map = page.locator('.gm-style');
  await expect(map).toBeVisible();
  await expect(marker).toHaveCount(0);
  await map.click({ position: { x: 100, y: 60 } });
  await expect(marker).toBeVisible();
  const tapped = await position.inputValue();
  expect(tapped).toMatch(/^23\.\d{6}, 90\.\d{6}$/);

  const box = (await marker.boundingBox())!;
  await page.mouse.move(box.x + 22, box.y + 22);
  await page.mouse.down();
  await page.mouse.move(box.x + 82, box.y + 42, { steps: 3 });
  await page.mouse.up();
  await expect(position).not.toHaveValue(tapped);
  const dragged = await position.inputValue();
  expect(Number(dragged.split(', ')[1])).toBeGreaterThan(Number(tapped.split(', ')[1]));

  await button(page, 'Use my location').click();
  await expect(page.getByText('The position you chose has not changed.')).toBeVisible();
  await expect(position).toHaveValue(dragged);

  // A typed position brings the map there.
  await position.fill('24.8949, 91.8687');
  await expect(marker).toBeInViewport();
  await button(page, 'Use this location').click();
  await expect(text(page, 'Latitude 24.894900')).toBeVisible();

  // The second time shows the same map again, because every new one costs money.
  await button(page, 'Change the location').click();
  await expect(marker).toBeInViewport();
  await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __maps: unknown[] }).__maps.length)).toBe(1);
});

test.describe('location refused', () => {
  test.use({ permissions: [] });
  test('says what to do instead', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_, failed) => failed!({ code: 1 } as GeolocationPositionError);
    });
    await page.goto('/owner/garages/new?step=3');
    await button(page, 'Choose the location').click();
    await button(page, 'Use my location').click();
    await expect(text(page, 'Enable location or select manually')).toBeVisible();
  });
});

test('one page on a desktop, and no form for a garage of someone else', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const g = await makeGarage();
  await page.goto(`/owner/garages/${g.id}/edit`);
  await expect(field(page, 'Garage name')).toHaveValue(g.name);
  await field(page, 'Price per hour').fill('');
  await button(page, 'Save').click();
  await expect(text(page, 'Enter a valid hourly price')).toBeVisible();
  await expect(field(page, 'Price per hour')).toBeFocused();
  await field(page, 'Price per hour').fill('60');
  await button(page, 'Save').click();
  await pathIs(page, '/owner/garages');
  await expect(card(page, g.name)).toContainText('৳60 per hour');

  await page.goto('/owner/garages/00000000-0000-0000-0000-000000000000/edit');
  await expect(text(page, 'You cannot edit this garage')).toBeVisible();
});

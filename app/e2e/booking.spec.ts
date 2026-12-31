// Booking from start to end, against the local API with its sweep, and Supabase realtime.
import type { Page } from '@playwright/test';

import { call, findCard, makeGarage, sql } from './api';
import { customer, testCustomer, testOwner } from './pages';
import { expect, test } from './test';

test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, storageState: testCustomer, actionTimeout: 10_000 });

type Made = { id: string; name: string };
const garage = (change = {}): Promise<Made> => makeGarage({ vehicle_type: 'car', total_spaces: 1, ...change });

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name, exact: true }).filter({ visible: true });
const text = (page: Page, words: string | RegExp) => page.getByText(words, { exact: true }).filter({ visible: true });
const title = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name, exact: true }).filter({ visible: true })).toBeVisible();
const params = (page: Page) => Object.fromEntries(new URL(page.url()).searchParams);
const pathname = (page: Page) => new URL(page.url()).pathname;
const closed = (page: Page) => expect(page.getByRole('dialog').or(page.getByRole('alertdialog'))).toHaveCount(0);

/** Two days from now in Bangladesh, so that no test depends on the hour it runs at. */
const day = new Date(Date.now() + 6 * 3_600_000 + 2 * 86_400_000).toISOString().slice(0, 10);
const form = (g: Made, from: string, to: string) => `/garages/${g.id}/book?day=${day}&from=${from}&to=${to}`;
const book = (as: string, g: Made, from: string, to: string): Promise<Made> =>
  call(as, '/v1/bookings', { method: 'POST', key: crypto.randomUUID(), body: { garage_id: g.id, start_time: `${day}T${from}:00+06:00`, end_time: `${day}T${to}:00+06:00` } });
const bookingsIn = (g: Made) => Number(sql(`select count(*) from booking.bookings where garage_id = '${g.id}'`));

test('book, see the countdown, cancel, and see the space return', async ({ page }) => {
  const g = await garage();
  await page.goto(`/garages/${g.id}?day=${day}&from=10:00&to=11:00`);
  await expect(text(page, '1 space left')).toBeVisible();
  await link(page, 'Book now').click();
  await title(page, 'Book parking');
  await expect(text(page, 'for 1 hour')).toBeVisible();

  await button(page, '3 hours').click();
  await expect(text(page, 'for 3 hours')).toBeVisible();
  await expect(text(page, '৳136.50').first()).toBeVisible();
  expect(params(page)).toMatchObject({ day, from: '10:00', to: '13:00' });
  await page.reload();
  await expect(text(page, 'for 3 hours')).toBeVisible();
  await expect(button(page, 'Vehicle: DHAKA METRO-GA 11-2233')).toBeVisible();

  await button(page, 'Confirm booking').click();
  await title(page, 'Pay to keep your space');
  const timer = page.getByRole('timer');
  await expect(timer).toHaveText(/^1[45]:\d\d$/);
  const before = await timer.textContent();
  await expect(timer).not.toHaveText(before!);
  const id = pathname(page).split('/')[2];
  for (const words of [id.slice(0, 8).toUpperCase(), g.name, '445, Matikata, Matikata, Dhaka', '10:00 AM – 1:00 PM', '3 hours', '৳45.50', 'Not paid', 'Pending payment', 'DHAKA METRO-GA 11-2233']) {
    await expect(text(page, words).first()).toBeVisible();
  }
  await expect(link(page, 'Pay now')).toHaveAttribute('href', `/bookings/${id}/pay`);

  // Back does not lead to the form again.
  await page.goBack();
  await title(page, g.name);
  await expect(text(page, 'Full').first()).toBeVisible();
  await expect(button(page, 'Book now')).toBeDisabled();
  await page.goForward();
  await title(page, 'Pay to keep your space');

  await button(page, `Cancel the booking at ${g.name}`).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Are you sure you want to cancel this parking reservation?');
  await expect(dialog).toContainText(g.name);
  await expect(dialog).toContainText('10:00 AM – 1:00 PM');
  await expect(dialog).toContainText('You have not paid anything.');
  await button(page, 'Keep booking').click();
  await closed(page);
  await button(page, `Cancel the booking at ${g.name}`).click();
  await button(page, 'Cancel booking').click();
  await title(page, 'Cancelled booking');
  await expect(page.getByRole('timer')).toHaveCount(0);

  await page.goBack();
  await title(page, g.name);
  await expect(text(page, '1 space left')).toBeVisible();
});

test('pressing again after a lost answer books once', async ({ page }) => {
  const g = await garage({ total_spaces: 5 });
  let lost = 0;
  await page.route('**/v1/bookings', async (route) => {
    if (route.request().method() !== 'POST' || lost) return route.continue();
    lost++;
    await route.fetch(); // the service books, and the phone never hears of it
    await route.abort();
  });
  await page.goto(form(g, '10:00', '11:00'));
  await button(page, 'Confirm booking').click();
  await expect(text(page, 'Something went wrong. Please try again')).toBeVisible();
  expect(bookingsIn(g)).toBe(1);
  await button(page, 'Confirm booking').click();
  await title(page, 'Pay to keep your space');
  expect(bookingsIn(g)).toBe(1);
});

test('full and closed times cannot be chosen, and say why', async ({ page }) => {
  const g = await garage({ open_time: '08:00', close_time: '20:00' });
  await book(customer, g, '12:00', '13:00');
  await page.goto(form(g, '12:00', '13:00'));
  await expect(text(page, 'No parking is available for this period')).toBeVisible();
  await expect(button(page, 'Confirm booking')).toBeDisabled();

  await page.getByRole('button', { name: /^From: / }).click();
  await expect(page.getByRole('radio', { name: /^12:30 PM\s*Full$/ })).toBeDisabled();
  await expect(page.getByRole('radio', { name: /^7:30 AM\s*Closed$/ })).toBeDisabled();
  await page.getByRole('radio', { name: '11:00 AM', exact: true }).click();
  await closed(page);
  await expect(text(page, 'for 1 hour')).toBeVisible();
  await expect(button(page, 'Confirm booking')).toBeEnabled();
  await expect(button(page, '2 hours')).toBeDisabled(); // it would run into the full hour
  await page.getByRole('button', { name: /^To: / }).click();
  await expect(page.getByRole('radio', { name: /^12:30 PM\s*Full$/ })).toBeDisabled();
  await expect(page.getByRole('radio', { name: /^8:30 PM\s*Closed$/ })).toBeDisabled();
  await page.keyboard.press('Escape');
  await closed(page);

  await page.goto(form(g, '06:00', '07:00'));
  await expect(text(page, 'Garage is closed during selected time')).toBeVisible();
  await expect(button(page, 'Confirm booking')).toBeDisabled();

  // Somebody takes the last space while this person is still looking.
  await page.goto(form(g, '15:00', '16:00'));
  await expect(button(page, 'Confirm booking')).toBeEnabled();
  await book(customer, g, '15:00', '16:00');
  await button(page, 'Confirm booking').click();
  await expect(text(page, 'This parking space is no longer available. Choose another time')).toBeVisible();
  await expect(button(page, 'Confirm booking')).toBeDisabled();
  expect(bookingsIn(g)).toBe(2);
});

test('an unpaid booking expires, and the open page hears of it', async ({ page }) => {
  test.setTimeout(60_000);
  const g = await garage();
  const { id } = await book(testCustomer, g, '10:00', '11:00');
  const connected = page.waitForEvent('websocket').then((socket) => socket.waitForEvent('framereceived', { predicate: (f) => String(f.payload).includes('"status":"ok"') }));
  await page.goto(`/bookings/${id}`);
  await title(page, 'Pay to keep your space');
  await connected;
  // The page still believes in 15 minutes, so only the push can tell it.
  sql(`update booking.bookings set payment_deadline = now() where id = '${id}'`);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Expired booking', { timeout: 30_000 });
  await expect(text(page, 'Payment deadline has passed, so the space was given back.')).toBeVisible();
  await expect(button(page, /^Cancel/)).toHaveCount(0);
  await link(page, 'Book again').click();
  await title(page, g.name);
});

test('at the deadline the countdown says so', async ({ page }) => {
  const g = await garage();
  const { id } = await book(testCustomer, g, '10:00', '11:00');
  // The clock of the service differs an hour from the one here. Only the service's own times may count.
  const hour = 3_600_000;
  let deadline = 0;
  await page.route(`**/v1/bookings/${id}`, async (route) => {
    const res = await route.fetch();
    const b = await res.json();
    const now = Date.parse(b.now) + hour;
    deadline ||= now + 5000;
    await route.fulfill({ response: res, json: { ...b, payment_deadline: new Date(deadline).toISOString(), now: new Date(now).toISOString() } });
  });
  await page.goto(`/bookings/${id}`);
  await expect(page.getByRole('timer')).toHaveText(/^00:0[1-5]$/);
  await expect(text(page, 'Payment deadline has passed')).toBeVisible();
});

test('my bookings: the tabs, and who may see what', async ({ page }) => {
  const g = await garage({ total_spaces: 5 });
  const mine = await book(testCustomer, g, '10:00', '11:00');
  const theirs = await book(customer, g, '10:00', '11:00');
  await page.goto('/bookings?tab=pending');
  const card = page.locator('[data-grid] > div').filter({ hasText: g.name });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText(`Booking ID ${mine.id.slice(0, 8).toUpperCase()}`);
  await expect(card).toContainText('Not paid. Pay by');
  await expect(card.getByRole('link', { name: `Pay for the booking at ${g.name}` })).toBeVisible();
  await card.getByRole('button', { name: `Cancel the booking at ${g.name}` }).click();
  await button(page, 'Cancel booking').click();
  await expect(text(page, 'Booking cancelled')).toBeVisible();
  await expect(card).toHaveCount(0);
  await closed(page);
  await button(page, 'Cancelled').click();
  await expect.poll(() => params(page)).toEqual({ tab: 'cancelled' });
  await findCard(page, card);
  await card.getByRole('link', { name: `View details of the booking at ${g.name}` }).click();
  await title(page, 'Cancelled booking');
  await page.goBack();
  await expect(button(page, 'Cancelled')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(button(page, 'Cancelled')).toBeInViewport({ ratio: 1 }); // the row scrolls to the chosen one

  await page.goto(`/bookings/${theirs.id}`);
  await expect(text(page, 'We could not find this booking')).toBeVisible();
});

test('without a fitting vehicle: add one, and return to the same time', async ({ page, browserName }) => {
  // Each browser has a kind of its own, because they may run at the same time.
  const [kind, words] = browserName === 'chromium' ? ['motorcycle', 'Motorcycle'] : ['suv', 'SUV'];
  const remove = async () => {
    for (const v of await call(testCustomer, '/v1/vehicles')) if (v.vehicle_type === kind) await call(testCustomer, `/v1/vehicles/${v.id}`, { method: 'DELETE' });
  };
  await remove();
  const g = await garage({ vehicle_type: kind });
  await page.goto(form(g, '10:00', '12:00'));
  await expect(text(page, `None of your vehicles can park here. This garage is for: ${words}.`)).toBeVisible();
  await expect(button(page, 'Confirm booking')).toBeDisabled();
  await link(page, 'Add a vehicle').click();
  await button(page, words).click();
  await page.getByLabel('Registration number').fill(`TEST ${kind}`);
  await button(page, 'Add vehicle').click();
  await expect(button(page, `Vehicle: TEST ${kind.toUpperCase()}`)).toBeVisible();
  await expect.poll(() => params(page)).toMatchObject({ day, from: '10:00', to: '12:00' });
  await button(page, 'Confirm booking').click();
  await title(page, 'Pay to keep your space');
  await remove();
});

test.describe('the owner', () => {
  test.use({ storageState: testOwner });
  test('sees the bookings of one garage, and where they go', async ({ page }) => {
    const g = await garage({ total_spaces: 5 });
    const other = await garage();
    const { id } = await book(testCustomer, g, '10:00', '11:00');
    await page.goto('/owner/garages');
    await link(page, `Bookings of ${g.name}`).click();
    const card = page.locator('[data-grid] > div').filter({ hasText: id.slice(0, 8).toUpperCase() }).filter({ visible: true });
    await expect(card).toContainText('Customer For Tests');
    await expect(card).toContainText('10:00 AM – 11:00 AM');
    await expect(card).toContainText('Pending payment');
    await expect(button(page, `Garage: ${g.name}`)).toBeVisible();

    await call(testCustomer, `/v1/bookings/${id}/cancel`, { method: 'POST' });
    await button(page, 'Past').click();
    await expect(card).toContainText('Cancelled');
    expect(params(page)).toEqual({ garage: g.id, tab: 'past' });

    // Another garage from the list, which has no bookings.
    await button(page, `Garage: ${g.name}`).click();
    await page.getByRole('radio', { name: other.name, exact: true }).click();
    await expect(text(page, 'No past bookings')).toBeVisible();
    await expect.poll(() => params(page)).toEqual({ garage: other.id, tab: 'past' });
  });
});

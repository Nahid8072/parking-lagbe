// Reviews from start to end, against the local API. Its rows follow PRD 28.6.
import type { Page } from '@playwright/test';

import { call, findCard, makeGarage, sql } from './api';
import { garages, sylhetClose, testCustomer, testOwner } from './pages';
import { expect, test } from './test';

test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, storageState: testCustomer, actionTimeout: 10_000 });

type Made = { id: string; name: string };
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
const text = (page: Page, words: string | RegExp) => page.getByText(words, { exact: true }).filter({ visible: true }).first();
const title = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name, exact: true }).filter({ visible: true })).toBeVisible();
const closed = (page: Page) => expect(page.getByRole('dialog')).toHaveCount(0);
const star = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });

const day = new Date(Date.now() + 6 * 3_600_000 + 2 * 86_400_000).toISOString().slice(0, 10);
const garage = (change = {}): Promise<Made> => makeGarage({ vehicle_type: 'car', total_spaces: 9, ...change });

/** A booking in any state. Only time and money can do this, so the rules are off for that moment. */
async function booked(g: Made, status: string, payment: string): Promise<Made> {
  const b = await call(testCustomer, '/v1/bookings', { method: 'POST', key: crypto.randomUUID(), body: { garage_id: g.id, start_time: `${day}T10:00:00+06:00`, end_time: `${day}T12:00:00+06:00` } });
  sql(`alter table booking.bookings disable trigger user;
    update booking.bookings set status = '${status}', payment_status = '${payment}' where id = '${b.id}';
    alter table booking.bookings enable trigger user;`);
  return b;
}
const ratingOf = (g: Made) => sql(`select avg_rating || '/' || review_count from garage.garages where id = '${g.id}'`);

test('write a review, and see it at the booking and at the garage', async ({ page }) => {
  const g = await garage();
  const b = await booked(g, 'completed', 'paid');
  await page.goto('/bookings?tab=completed');
  const card = page.locator('[data-grid] > *').filter({ hasText: g.name });
  await findCard(page, card);
  await expect(card.getByText('Paid. Review pending')).toBeVisible();
  await button(page, `Write review of ${g.name}`).click();
  const sheet = page.getByRole('dialog', { name: 'Rate your parking experience' });
  await expect(sheet.getByText(g.name)).toBeVisible();
  await expect(sheet.getByText(`Booking ID ${b.id.slice(0, 8).toUpperCase()}`)).toBeVisible();

  // Stars are required.
  await sheet.getByRole('button', { name: 'Submit review' }).click();
  await expect(sheet.getByText('Select a rating between 1 and 5')).toBeVisible();
  await star(page, '5 stars, Excellent').check();
  await expect(sheet.getByText('Excellent', { exact: true })).toBeVisible();
  await expect(sheet.getByText('Select a rating between 1 and 5')).toHaveCount(0);
  await star(page, '5 stars, Excellent').focus(); // Safari does not do this after a click
  await page.keyboard.press('ArrowLeft');
  await expect(star(page, '4 stars, Very good')).toBeChecked();
  await sheet.getByRole('textbox', { name: 'Comment (optional)' }).fill('Easy to find.\nKind guard.');

  // Closing the sheet loses nothing.
  await page.goBack();
  await closed(page);
  await button(page, `Write review of ${g.name}`).click();
  await expect(star(page, '4 stars, Very good')).toBeChecked();
  await page.getByRole('button', { name: 'Submit review' }).dblclick();
  await closed(page);
  await expect(text(page, 'Thank you for your review')).toBeVisible();
  await expect(card.getByText('Paid. Review submitted')).toBeVisible();
  await expect(card.getByRole('img', { name: '4 out of 5 stars' })).toBeVisible();
  await expect(button(page, `Write review of ${g.name}`)).toHaveCount(0);
  expect(ratingOf(g)).toBe('4.00/1');

  await page.goto(`/bookings/${b.id}`);
  await expect(text(page, 'Review submitted')).toBeVisible();
  await expect(text(page, 'Easy to find. Kind guard.')).toBeVisible();
  await expect(button(page, `Write review of ${g.name}`)).toHaveCount(0);

  await page.goto(`/garages/${g.id}`);
  await expect(text(page, '4.0 (1 review)')).toBeVisible();
  const address = page.url();
  await button(page, 'View reviews').click();
  const reviews = page.getByRole('dialog', { name: 'Reviews' });
  await expect(reviews.getByText(g.name)).toBeVisible();
  await expect(reviews.getByRole('listitem')).toHaveCount(1);
  await expect(reviews.getByRole('listitem')).toContainText('Customer');
  await expect(reviews.getByText('Customer For Tests')).toHaveCount(0); // a first name only
  await expect(reviews.getByText('Easy to find. Kind guard.')).toBeVisible();
  expect(page.url()).toBe(address);
  await page.goBack();
  await closed(page);
  await title(page, g.name);
});

for (const [name, status, payment] of [
  ['unpaid', 'completed', 'pending'],
  ['active', 'in_progress', 'paid'],
  ['cancelled', 'cancelled', 'refunded'],
  ['confirmed', 'confirmed', 'paid'],
]) {
  test(`no review for this booking: ${name}`, async ({ page }) => {
    const g = await garage();
    const b = await booked(g, status, payment);
    await page.goto(`/bookings/${b.id}`);
    await expect(text(page, g.name)).toBeVisible();
    await expect(page.getByText(/review/i)).toHaveCount(0);
    await expect(call(testCustomer, `/v1/bookings/${b.id}/review`, { method: 'POST', body: { rating: 5 } })).rejects.toThrow('Review is available after paid booking completion');
  });
}

test('a review that was already sent, for example from another tab', async ({ page }) => {
  const g = await garage();
  const b = await booked(g, 'completed', 'paid');
  await page.goto(`/bookings/${b.id}`);
  await button(page, `Write review of ${g.name}`).click();
  await star(page, '1 star, Bad').check();
  await call(testCustomer, `/v1/bookings/${b.id}/review`, { method: 'POST', body: { rating: 3 } });
  await page.getByRole('button', { name: 'Submit review' }).click();
  await closed(page);
  await expect(text(page, 'You have already reviewed this booking')).toBeVisible();
  await expect(page.getByRole('img', { name: '3 out of 5 stars' })).toBeVisible();
  expect(ratingOf(g)).toBe('3.00/1');
});

test('a lost connection keeps what was typed', async ({ page }) => {
  const g = await garage();
  const b = await booked(g, 'completed', 'paid');
  await page.goto(`/bookings/${b.id}`);
  await button(page, `Write review of ${g.name}`).click();
  await star(page, '2 stars, Poor').check();
  await page.getByRole('textbox', { name: 'Comment (optional)' }).fill('Too narrow');
  const address = `**/v1/bookings/${b.id}/review`;
  await page.route(address, (r) => r.abort());
  await page.getByRole('button', { name: 'Submit review' }).click();
  await expect(page.getByRole('dialog').getByText('Something went wrong. Please try again')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Comment (optional)' })).toHaveValue('Too narrow');
  await page.unroute(address);
  await page.getByRole('button', { name: 'Submit review' }).click();
  await closed(page);
  await expect(text(page, 'Too narrow')).toBeVisible();
  expect(ratingOf(g)).toBe('2.00/1');
});

test.describe('other people', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('a guest sees that there are no reviews, and never a rating of 0', async ({ page }) => {
    const g = await garage();
    await page.goto(`/garages/${g.id}`);
    await expect(text(page, 'No reviews yet')).toBeVisible();
    await button(page, 'View reviews').click();
    const sheet = page.getByRole('dialog');
    await expect(sheet.getByRole('heading', { name: 'No reviews yet' })).toBeVisible();
    await expect(sheet.getByRole('img')).toHaveCount(0);
    await expect(sheet.getByText(/^[05]/)).toHaveCount(0);
  });

  test('more than one page, over the sheet of a pin on the map', async ({ page }) => {
    const [name, id] = Object.entries(garages).find(([n]) => n.startsWith('Shahjalal'))!;
    const count = Number(sql(`select review_count from garage.garages where id = '${id}'`));
    expect(count).toBeGreaterThan(20);
    await page.goto(`${sylhetClose.replace('24.90400', '24.88950').replace('91.87000', '91.89250')}&view=map`);
    await page.locator(`gmp-advanced-marker[title^="${name}"]`).click();
    await page.getByRole('dialog').getByRole('button', { name: 'View reviews' }).click();
    const reviews = page.getByRole('dialog', { name: 'Reviews' });
    await expect(reviews.getByText(name)).toBeVisible();
    await expect(reviews.getByText(`${count} reviews`)).toBeVisible();
    await expect(reviews.getByRole('listitem')).toHaveCount(20);
    await reviews.getByRole('button', { name: 'Show more' }).click();
    await expect(reviews.getByRole('listitem')).toHaveCount(count);
    await expect(reviews.getByRole('button', { name: 'Show more' })).toHaveCount(0);
    // Back closes one sheet at a time.
    await page.goBack();
    await expect(page.getByRole('dialog', { name, exact: true })).toBeVisible();
    await expect(reviews).toHaveCount(0);
  });

  test('the reviews cannot be loaded, and then they can', async ({ page }) => {
    const g = await garage();
    const address = `**/v1/garages/${g.id}/reviews?*`;
    await page.route(address, (r) => r.fulfill({ status: 422, json: { code: 'x', message: 'Not now' } }));
    await page.goto(`/garages/${g.id}`);
    await button(page, 'View reviews').click();
    await expect(page.getByRole('dialog').getByText('Unable to load reviews')).toBeVisible();
    await page.unroute(address);
    await page.getByRole('dialog').getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'No reviews yet' })).toBeVisible();
  });
});

test.describe('the owner', () => {
  test.use({ storageState: testOwner });

  test('reads the reviews of a garage, also when it is closed', async ({ page }) => {
    const g = await garage();
    const b = await booked(g, 'completed', 'paid');
    await call(testCustomer, `/v1/bookings/${b.id}/review`, { method: 'POST', body: { rating: 5, comment: 'Clean' } });
    await call(testOwner, `/v1/owner/garages/${g.id}`, { method: 'PATCH', body: { is_active: false } });
    await page.goto('/owner/garages');
    await button(page, `View reviews of ${g.name}`).click();
    await expect(page.getByRole('dialog').getByText('Clean')).toBeVisible();
    await expect(call(testOwner, `/v1/bookings/${b.id}/review`, { method: 'POST', body: { rating: 5 } })).rejects.toThrow('403');
  });
});

// Paying from start to end, against the local services and the stand-in gateway (gateway.mjs).
// It does not show that the real SSLCommerz behaves the same.
import type { Page } from '@playwright/test';

import { call, makeGarage, sql } from './api';
import { customer, testCustomer, testOwner } from './pages';
import { expect, test } from './test';

test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, storageState: testCustomer, actionTimeout: 10_000 });

type Made = { id: string; name: string };
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name, exact: true }).filter({ visible: true });
const text = (page: Page, words: string | RegExp) => page.getByText(words).filter({ visible: true }).first();
const title = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name, exact: true }).filter({ visible: true })).toBeVisible({ timeout: 20_000 });
const notBooked = (page: Page) => expect(page.getByRole('heading', { level: 1, name: 'Your space is booked' })).toHaveCount(0);

const day = new Date(Date.now() + 6 * 3_600_000 + 2 * 86_400_000).toISOString().slice(0, 10);
const garage = (change = {}): Promise<Made> => makeGarage({ vehicle_type: 'car', total_spaces: 1, ...change });
const book = (g: Made, as = testCustomer): Promise<Made> =>
  call(as, '/v1/bookings', { method: 'POST', key: crypto.randomUUID(), body: { garage_id: g.id, start_time: `${day}T10:00:00+06:00`, end_time: `${day}T12:00:00+06:00` } });
const statusOf = (b: Made) => sql(`select status || '/' || payment_status from booking.bookings where id = '${b.id}'`);
const refundsOf = (b: Made) => sql(`select count(*) from payment.refunds r join payment.payments p on p.id = r.payment_id where p.booking_id = '${b.id}'`);

/** From the booking to the gateway's page. */
async function toGateway(page: Page, b: Made) {
  await page.goto(`/bookings/${b.id}/pay`);
  await expect(text(page, 'Test payment. No real money is taken.')).toBeVisible();
  await button(page, 'Continue to payment').click();
  await expect(page.getByRole('heading', { name: 'Stand-in gateway' })).toBeVisible();
  expect(new URL(page.url()).origin).toBe('http://localhost:9555');
}
const choose = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

test('pay, see it booked, cancel, and hear about the refund', async ({ page }) => {
  const g = await garage();
  const b = await book(g);
  await page.goto(`/bookings/${b.id}`);
  await link(page, 'Pay now').click();
  await title(page, 'Pay');
  await expect(text(page, '৳91')).toBeVisible();
  await expect(text(page, 'You can cancel until your booking starts and get all of your money back.')).toBeVisible();
  await button(page, 'Continue to payment').click();
  await expect(page.getByText('91.00 BDT')).toBeVisible();
  expect(page.context().pages()).toHaveLength(1); // the same tab
  await choose(page, 'Pay');
  await title(page, 'Your space is booked');
  expect(new URL(page.url()).pathname).toMatch(/^\/payment\/[0-9a-f-]{36}$/);
  await expect(text(page, 'Test payment. No real money is taken.')).toBeVisible();
  expect(statusOf(b)).toBe('confirmed/paid');

  await page.reload();
  await title(page, 'Your space is booked');
  await link(page, 'See the booking').click();
  await expect(text(page, 'Confirmed')).toBeVisible();
  await expect(page.getByText('Paid', { exact: true }).filter({ visible: true })).toBeVisible();

  await button(page, `Cancel the booking at ${g.name}`).click();
  await expect(page.getByRole('alertdialog')).toContainText('You paid ৳91. All of it goes back to you');
  await button(page, 'Cancel booking').click();
  await title(page, 'Cancelled booking');
  await expect(text(page, 'Refund on its way')).toBeVisible();
  await expect.poll(() => refundsOf(b)).toBe('1');
});

test('a lost notice: the service asks the gateway itself', async ({ page }) => {
  const b = await book(await garage());
  await toGateway(page, b);
  await choose(page, 'Pay, but lose the notice');
  await title(page, 'Your space is booked');
  expect(statusOf(b)).toBe('confirmed/paid');
});

test('returning as if paid proves nothing', async ({ page }) => {
  const b = await book(await garage());
  await toGateway(page, b);
  await choose(page, 'Return as if paid');
  await title(page, 'Payment is being verified');
  await page.waitForTimeout(10_000); // longer than the service waits between two questions
  await notBooked(page);
  expect(statusOf(b)).toBe('pending_payment/pending');
});

test('after a minute without an answer, the page says so and offers a way on', async ({ page }) => {
  const b = await book(await garage());
  const { payment_id: id } = await call(testCustomer, '/v1/payments', { method: 'POST', body: { booking_id: b.id } });
  await page.clock.install();
  await page.goto(`/payment/${id}`);
  await title(page, 'Payment is being verified');
  await page.clock.runFor(70_000);
  await title(page, 'Payment could not be confirmed');
  await link(page, 'Pay again').click();
  await title(page, 'Pay');
});

test('failing, then trying again', async ({ page }) => {
  const b = await book(await garage());
  await toGateway(page, b);
  await choose(page, 'Fail');
  await title(page, 'Payment failed');
  await expect(text(page, /^Please try again\. Your space is kept until/)).toBeVisible();
  await link(page, 'Pay again').click();
  await button(page, 'Continue to payment').click();
  await choose(page, 'Pay');
  await title(page, 'Your space is booked');
});

test('cancelling on the payment page, and leaving it with Back', async ({ page }) => {
  const b = await book(await garage());
  await toGateway(page, b);
  await choose(page, 'Cancel');
  await title(page, 'Payment was not finished');
  expect(statusOf(b)).toBe('pending_payment/pending');
  await link(page, 'Pay again').click();
  await button(page, 'Continue to payment').click();
  await expect(page.getByRole('heading', { name: 'Stand-in gateway' })).toBeVisible();
  await page.goBack();
  await title(page, 'Pay');
  await button(page, 'Continue to payment').click(); // not stuck on "please wait"
  await choose(page, 'Pay');
  await title(page, 'Your space is booked');
});

test('paying and closing the page', async ({ page }) => {
  const b = await book(await garage());
  await toGateway(page, b);
  await choose(page, 'Pay, but never return');
  await expect(page.getByRole('heading', { name: 'Paid' })).toBeVisible();
  await page.goto(`/bookings/${b.id}`);
  await title(page, 'Your space is booked');
  await page.goto(`/bookings/${b.id}/pay`);
  await expect(text(page, 'This booking is paid')).toBeVisible();
});

test('paying after the deadline, when the space is gone', async ({ page }) => {
  const g = await garage();
  const b = await book(g);
  await toGateway(page, b);
  sql(`update booking.bookings set payment_deadline = now() where id = '${b.id}'`);
  await expect.poll(() => statusOf(b), { timeout: 30_000 }).toBe('expired/pending');
  await book(g, customer);
  await choose(page, 'Pay');
  await title(page, 'Booking expired before payment confirmation');
  await expect(text(page, /৳91 is going back to you|৳91 was sent back to you/)).toBeVisible();
  await notBooked(page);
  await link(page, 'See the booking').click();
  await title(page, 'Expired booking');
  await expect(text(page, /^Refund(ed| on its way)$/)).toBeVisible();
});

test('paying after the deadline, when the space is still free', async ({ page }) => {
  const b = await book(await garage());
  await toGateway(page, b);
  sql(`update booking.bookings set payment_deadline = now() where id = '${b.id}'`);
  await expect.poll(() => statusOf(b), { timeout: 30_000 }).toBe('expired/pending');
  await choose(page, 'Pay');
  await title(page, 'Your space is booked');
});

test('two tabs: the second payment goes back', async ({ page, context }) => {
  const b = await book(await garage());
  const second = await context.newPage();
  await toGateway(page, b);
  await toGateway(second, b);
  await choose(page, 'Pay');
  await title(page, 'Your space is booked');
  await choose(second, 'Pay');
  await title(second, 'You paid twice');
  expect(refundsOf(b)).toBe('1');
  expect(statusOf(b)).toBe('confirmed/paid');
});

test('a suspicious payment waits for a person', async ({ page }) => {
  const b = await book(await garage());
  await toGateway(page, b);
  await choose(page, 'Pay with a suspicious card');
  await title(page, 'Payment could not be confirmed');
  await expect(text(page, 'We are looking at this payment ourselves. Please do not pay again.')).toBeVisible();
  await expect(link(page, 'Pay again')).toHaveCount(0);
  expect(statusOf(b)).toBe('pending_payment/pending');
  await link(page, 'See the booking').click();
  await expect(text(page, 'We are checking your payment')).toBeVisible();
});

test('the gateway is down', async ({ page }) => {
  const b = await book(await garage());
  await page.route('**/v1/payments', (route) =>
    route.request().method() === 'POST' ? route.fulfill({ status: 503, json: { code: 'gateway_unavailable', message: 'Payment could not be started. Please try again' } }) : route.continue(),
  );
  await page.goto(`/bookings/${b.id}/pay`);
  await button(page, 'Continue to payment').click();
  await expect(page.getByRole('alert').filter({ visible: true })).toContainText('Payment could not be started. Please try again');
  await expect(button(page, 'Continue to payment')).toBeEnabled();
});

test.describe('other people', () => {
  test('a guest signs in first and returns to the payment', async ({ browser }) => {
    const b = await book(await garage());
    const { payment_id: id } = await call(testCustomer, '/v1/payments', { method: 'POST', body: { booking_id: b.id } });
    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await guest.newPage();
    await page.goto(`/payment/${id}?from=cancel`);
    await expect.poll(() => new URL(page.url()).searchParams.get('next')).toBe(`/payment/${id}?from=cancel`);
    await guest.close();
    const other = await browser.newContext({ storageState: customer });
    const theirs = await other.newPage();
    await theirs.goto(`/payment/${id}`);
    await expect(text(theirs, 'We could not find this payment')).toBeVisible();
    await other.close();
  });
  test('the owner sees that a booking is paid', async ({ browser }) => {
    const g = await garage();
    const b = await book(g);
    const { url } = await call(testCustomer, '/v1/payments', { method: 'POST', body: { booking_id: b.id } });
    await fetch(url, { method: 'POST', body: new URLSearchParams({ choice: 'stay' }) });
    await expect.poll(() => statusOf(b), { timeout: 15_000 }).toBe('confirmed/paid');
    const owner = await browser.newContext({ storageState: testOwner });
    const page = await owner.newPage();
    await page.goto(`/owner/bookings?garage=${g.id}`);
    const card = page.locator('[data-grid] > div').filter({ hasText: b.id.slice(0, 8).toUpperCase() }).filter({ visible: true });
    await expect(card).toContainText('Confirmed');
    await expect(card).toContainText('Paid');
    await owner.close();
  });
});

import { expect, test } from '@playwright/test';

import { formatBDT, formatClock, formatDhaka, formatHours } from '../src/lib/format';

test('money keeps the exact text of the API', () => {
  const cases = {
    '0.00': '৳0',
    '60.00': '৳60',
    '60.5': '৳60.50',
    '999.99': '৳999.99',
    '1250.00': '৳1,250',
    '125000.50': '৳1,25,000.50',
    '12345678.90': '৳1,23,45,678.90',
    '-250.00': '-৳250',
    // A number would round this one.
    '90071992547409931.01': '৳90,07,19,92,54,74,09,931.01',
  };
  for (const [text, shown] of Object.entries(cases)) expect(formatBDT(text)).toBe(shown);
  for (const wrong of ['', 'abc', '1e5', '1,250', '1.234']) expect(() => formatBDT(wrong)).toThrow();
});

test('opening hours', () => {
  const cases = { '00:00': '12:00 AM', '06:00': '6:00 AM', '12:30': '12:30 PM', '23:30': '11:30 PM', '24:00': '12:00 AM' };
  for (const [time, shown] of Object.entries(cases)) expect(formatClock(time)).toBe(shown);
  expect(formatHours('06:00', '23:30')).toBe('6:00 AM – 11:30 PM');
  expect(formatHours('00:00', '24:00')).toBe('Open 24 hours');
});

test('times are in Bangladesh', () => {
  // Half past six in the evening in London is already the next day in Dhaka.
  expect(formatDhaka('2026-12-31T18:30:00Z')).toBe('Fri, 1 Jan 2027, 12:30 AM');
  expect(formatDhaka('2026-06-15T12:00:00+06:00', 'time')).toBe('12:00 PM');
  expect(formatDhaka(new Date('2026-06-15T03:05:00Z'), 'date')).toBe('Mon, 15 Jun 2026');
});

for (const timezoneId of ['America/Los_Angeles', 'Asia/Dhaka', 'Pacific/Auckland']) {
  test.describe(`a phone set to ${timezoneId}`, () => {
    test.use({ timezoneId, locale: 'bn-BD' });
    test('shows the time in Bangladesh', async ({ page }) => {
      await page.goto('/dev/parts');
      await expect(page.getByText('Fri, 1 Jan 2027, 12:30 AM')).toBeVisible();
    });
  });
}

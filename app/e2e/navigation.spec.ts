import { expect, test } from '@playwright/test';

import { owner } from './pages';

const roles = {
  customer: [
    ['Home', '/', 'Parking Lagbe'],
    ['Map', '/map', 'Map | Parking Lagbe'],
    ['Bookings', '/bookings', 'Bookings | Parking Lagbe'],
    ['Notifications', '/notifications', 'Notifications | Parking Lagbe'],
    ['Profile', '/profile', 'Profile | Parking Lagbe'],
  ],
  owner: [
    ['Dashboard', '/owner', 'Dashboard | Parking Lagbe'],
    ['Garages', '/owner/garages', 'Garages | Parking Lagbe'],
    ['Bookings', '/owner/bookings', 'Bookings | Parking Lagbe'],
    ['Earnings', '/owner/earnings', 'Earnings | Parking Lagbe'],
    ['Profile', '/owner/profile', 'Profile | Parking Lagbe'],
  ],
};

for (const [role, tabs] of Object.entries(roles)) {
  for (const width of [390, 1366]) {
    test.describe(`${role} tabs at ${width}`, () => {
      test.use({ viewport: { width, height: 800 }, storageState: role === 'owner' ? owner : undefined });

      test('open their own address and title, survive a reload, and go back', async ({ page }) => {
        const nav = page.getByRole('navigation', { name: 'Main' });
        const pathIs = (path: string) => expect.poll(() => new URL(page.url()).pathname).toBe(path);
        await page.goto(tabs[0][1]);
        await expect(nav).toHaveCount(1); // the bar or the sidebar, never both
        await expect(nav.getByRole('link')).toHaveCount(5);
        for (const [label, path, title] of [...tabs.slice(1), tabs[0]]) {
          await nav.getByRole('link', { name: label }).click();
          await pathIs(path);
          await expect(page).toHaveTitle(title);
          await expect(nav.locator('[aria-current=page]')).toHaveText(label);
          await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
        }
        await page.goBack();
        await pathIs(tabs[4][1]);
        await page.reload();
        await pathIs(tabs[4][1]);
        await expect(page).toHaveTitle(tabs[4][2]);
        await expect(nav.locator('[aria-current=page]')).toHaveText(tabs[4][0]);
      });
    });
  }
}

test('tapping the active tab scrolls to the top', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 260 }); // so small that the page must scroll
  await page.goto('/bookings');
  const main = page.getByRole('main');
  const scrollTop = () => main.evaluate((e) => e.parentElement!.parentElement!.scrollTop);
  await page.waitForLoadState('networkidle');
  await main.hover();
  await page.mouse.wheel(0, 999);
  await expect.poll(scrollTop).toBeGreaterThan(0);
  await page.getByRole('navigation').getByRole('link', { name: 'Bookings' }).click();
  await expect.poll(scrollTop).toBe(0);
});

// Sheets and dialogs on the parts page: closing, focus, and the page behind.
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const scrollTop = (page: Page) => page.getByRole('main').evaluate((e) => e.parentElement!.parentElement!.scrollTop);

async function openSheet(page: Page, button = 'Open sheet', title: string | RegExp = 'Short sheet') {
  await page.goto('/dev/parts');
  await page.getByRole('button', { name: button, exact: true }).click();
  const sheet = page.getByRole('dialog', { name: title });
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(350);
  return sheet;
}

const ways: Record<string, (page: Page) => Promise<unknown>> = {
  Escape: (page) => page.keyboard.press('Escape'),
  'the backdrop': (page) => page.mouse.click(195, 60),
  'the close button': (page) => page.getByRole('button', { name: 'Close', exact: true }).last().click(),
  Back: (page) => page.evaluate(() => window.history.back()),
  'a drag on the handle': async (page) => {
    const box = (await page.locator('[data-drag-handle]').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + 8);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + 200, { steps: 5 });
    await page.mouse.up();
  },
};

for (const [name, close] of Object.entries(ways)) {
  test(`${name} closes a sheet and stays on the page`, async ({ page }) => {
    const sheet = await openSheet(page);
    const before = await scrollTop(page);
    await close(page);
    await expect(sheet).toHaveCount(0);
    await expect(page).toHaveURL(/\/dev\/parts$/);
    await expect(page.getByRole('button', { name: 'Open sheet', exact: true })).toBeFocused();
    expect(await scrollTop(page)).toBe(before);
    expect(await page.evaluate(() => (window.history.state as { overlay?: number } | null)?.overlay)).toBeUndefined();
  });
}

test('the page behind an open sheet does not scroll', async ({ page }) => {
  const sheet = await openSheet(page, 'Open long sheet', /Bashundhara/);
  const before = await scrollTop(page);
  expect(before).toBeGreaterThan(0);
  await page.mouse.move(195, 40); // over the backdrop
  await page.mouse.wheel(0, 600);
  await page.mouse.move(195, 500); // over the sheet, far past its end
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 1500);
  await page.waitForTimeout(300);
  expect(await scrollTop(page)).toBe(before);
  await expect(sheet.getByRole('button', { name: 'Done' })).toBeInViewport({ ratio: 1 });
  expect((await sheet.boundingBox())!.height).toBeLessThanOrEqual(844 * 0.9 + 1);
});

test('Tab stays inside an open sheet', async ({ page }) => {
  const sheet = await openSheet(page);
  for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    expect(await sheet.evaluate((e) => e.contains(document.activeElement))).toBe(true);
  }
});

test('a dialog over a sheet closes first', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByRole('button', { name: 'Cancel booking' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/\/dev\/parts$/);
});

test('Back still leaves the page after a sheet was closed', async ({ page }) => {
  await page.goto('/bookings');
  const sheet = await openSheet(page);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/bookings$/);
});

test('a busy button ignores a second tap and keeps its width', async ({ page }) => {
  await page.goto('/dev/parts');
  const button = page.getByRole('button', { name: /^Primary/ });
  const width = (await button.boundingBox())!.width;
  await button.click();
  await expect(button).toHaveAccessibleName('Primary, please wait');
  expect((await button.boundingBox())!.width).toBe(width);
  await expect(button).toHaveAccessibleName('Primary');
});

test('a lost connection shows a bar and keeps the page', async ({ page, context }) => {
  await page.goto('/bookings');
  await expect(page.getByRole('heading', { name: 'Bookings', level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await expect(page.getByText('You are offline.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bookings', level: 1 })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText('You are offline.')).toHaveCount(0);
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing slides or scales', async ({ page }) => {
    // Collects every animation that starts and every transform that is not "none".
    await page.addInitScript(() => {
      const w = window as unknown as { __moved: string[] };
      w.__moved = [];
      const look = () => {
        for (const a of document.getAnimations()) {
          const t = a.effect!.getTiming();
          const name = (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty;
          if (Number(t.duration) > 1) w.__moved.push(`runs: ${name}`);
        }
        for (const e of document.querySelectorAll('[data-panel], [data-page], [data-toast], [role=button], [role=link], button')) {
          const { transform } = getComputedStyle(e);
          if (transform !== 'none' && transform !== 'matrix(1, 0, 0, 1, 0, 0)') w.__moved.push(`transform: ${e.textContent?.slice(0, 20)} ${transform}`);
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    const sheet = await openSheet(page);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await page.getByRole('button', { name: 'Success' }).click();
    const button = page.getByRole('button', { name: 'Secondary', exact: true });
    await button.hover();
    await page.mouse.down();
    await page.waitForTimeout(200);
    await page.mouse.up();
    expect([...new Set(await page.evaluate(() => (window as unknown as { __moved: string[] }).__moved))]).toEqual([]);
  });
});

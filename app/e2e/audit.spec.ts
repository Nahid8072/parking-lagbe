// Checks every page in pages.ts at every screen size for layout problems that a
// machine can find, and saves a screenshot of each for a person to look at.
//
//   npx playwright test audit                      all sizes
//   AUDIT=quick npx playwright test audit          three sizes, for daily work
//
// The website must be built and served with EXPO_PUBLIC_SHOW_PARTS=1 and, unless there is a real
// key, EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY=e2e-test-key. No test reaches Google (see test.ts).
//
// An element with data-testid="audit-ignore", and everything in it, is skipped.
// Use that only with a reason written next to it.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './test';

import { pages } from './pages';

const all = [
  [320, 568], [360, 800], [375, 667], [390, 844], [393, 852], [412, 915],
  [768, 1024], [820, 1180], [1024, 768], [1366, 768], [1440, 900],
];
const quick = [[320, 568], [390, 844], [1366, 768]];
const sizes = process.env.AUDIT === 'quick' ? quick : all;

/** Runs inside the page. */
function findProblems(touch: boolean): string[] {
  const out: string[] = [];
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const skip = (e: Element) => !!e.closest('.gm-style, [data-testid="audit-ignore"], [aria-hidden="true"], [inert]');
  const label = (e: Element) => {
    const text = e.getAttribute('aria-label') || e.textContent?.trim() || e.getAttribute('placeholder') || '';
    return `<${e.tagName.toLowerCase()}> "${text.slice(0, 40)}"`;
  };
  const visible = (e: Element) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  // True if a parent scrolls or clips sideways, such as a row of filter chips.
  const inSideScroller = (e: Element) => {
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowX !== 'visible' && p.getBoundingClientRect().right <= vw + 1) return true;
    }
    return false;
  };

  if (document.documentElement.scrollWidth > vw + 1) {
    out.push(`page scrolls sideways: ${document.documentElement.scrollWidth}px wide in ${vw}px`);
  }

  const elements = [...document.body.querySelectorAll('*')].filter((e) => !skip(e) && visible(e));
  for (const e of elements) {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    if ((r.right > vw + 1 || r.left < -1) && !inSideScroller(e)) out.push(`outside the screen: ${label(e)}`);
    const ownText = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
    if (ownText && s.overflowX === 'hidden' && s.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 1) {
      out.push(`text cut off: ${label(e)}`);
    }
    if (e instanceof HTMLImageElement && e.naturalWidth && s.objectFit === 'fill') {
      const change = r.width / r.height / (e.naturalWidth / e.naturalHeight);
      if (change < 0.97 || change > 1.03) out.push(`image stretched: ${e.currentSrc.slice(-60)}`);
    }
  }

  const controls = elements.filter((e) =>
    e.matches('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], [role=tab], [role=checkbox], [role=radio], [role=switch]'),
  );
  for (const e of controls) {
    const r = (e.closest('label') ?? e).getBoundingClientRect();
    const inSentence = e.matches('a[href], [role=link]') && getComputedStyle(e).display === 'inline';
    if (touch && !inSentence && (r.width < 43.5 || r.height < 43.5)) {
      out.push(`touch target ${Math.round(r.width)}x${Math.round(r.height)}, needs 44x44: ${label(e)}`);
    }
    if (touch && e.matches('input, select, textarea') && parseFloat(getComputedStyle(e).fontSize) < 16) {
      out.push(`iOS will zoom, font under 16px: ${label(e)}`);
    }
  }

  // True if a list inside the page, such as that of a sheet, has scrolled this point out of its view.
  const scrolledAway = (e: Element, y: number) => {
    for (let p = e.parentElement; p; p = p.parentElement) {
      if (!['auto', 'scroll'].includes(getComputedStyle(p).overflowY)) continue;
      const r = p.getBoundingClientRect();
      if (y < r.top || y > r.bottom) return true;
    }
    return false;
  };

  // Scroll everything to the end. A control that is still covered can never be tapped.
  for (const e of [document.scrollingElement!, ...elements]) e.scrollTop = e.scrollHeight;
  for (const e of controls) {
    const r = e.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    if (x < 0 || x > vw || y < 0 || y > vh || scrolledAway(e, y)) continue;
    const top = document.elementFromPoint(x, y);
    if (top && !e.contains(top) && !top.contains(e) && !e.closest('label')?.contains(top)) {
      out.push(`covered by ${label(top)}: ${label(e)}`);
    }
  }
  return [...new Set(out)];
}

for (const p of pages) {
  for (const [width, height] of sizes) {
    test.describe(`${p.name} ${width}x${height}`, () => {
      const touch = width <= 1024;
      test.use({ viewport: { width, height }, hasTouch: touch, storageState: p.signedInAs });

      test('audit', async ({ page, browserName }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(`script error: ${e.message}`));
        await page.addInitScript(() => {
          const w = window as unknown as { __shift: number };
          w.__shift = 0;
          try {
            new PerformanceObserver((list) => {
              for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
                if (!e.hadRecentInput) w.__shift += e.value;
              }
            }).observe({ type: 'layout-shift', buffered: true });
          } catch {
            // Only Chromium reports layout shifts.
          }
        });

        await page.goto(p.path);
        // Screens mark loading areas with aria-busy="true".
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 15_000 });
        if (p.tap) {
          await page.getByRole('button', { name: p.tap, exact: true }).click();
          await expect(page.getByRole('dialog').or(page.getByRole('alertdialog'))).toBeVisible();
          if (p.then) {
            const top = page.getByRole('dialog').last(); // it takes the place of the first, or lies over it
            const title = await top.getAttribute('aria-labelledby');
            await page.getByRole('button', { name: p.then, exact: true }).click();
            await expect.poll(() => top.getAttribute('aria-labelledby')).not.toBe(title);
          }
          await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
        }
        await page.waitForTimeout(500); // let entrance animations finish
        // Without a valid sign-in this would check the sign-in page instead, and pass.
        if (p.signedInAs) expect(new URL(page.url()).pathname).toBe(new URL(p.path, page.url()).pathname);

        await page.screenshot({ path: `e2e/shots/${browserName}/${p.name}-${width}x${height}.png` });
        const shift = await page.evaluate(() => (window as unknown as { __shift: number }).__shift);
        const axe = await new AxeBuilder({ page }).exclude('.gm-style').analyze();

        const problems = [
          ...errors,
          ...(shift > 0.1 ? [`layout shift ${shift.toFixed(2)}, limit 0.1`] : []),
          ...axe.violations
            .filter((v) => v.impact === 'serious' || v.impact === 'critical')
            .map((v) => `accessibility: ${v.help} (${v.nodes.length}): ${v.nodes[0].target.join(' ')}`),
          ...(await page.evaluate(findProblems, touch)),
        ];
        expect(problems).toEqual([]);
      });
    });
  }
}

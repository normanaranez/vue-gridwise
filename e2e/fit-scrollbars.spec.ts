import { expect, test, type Locator } from '@playwright/test';
import { header, openExample } from './helpers';

// Headless Chromium hides scrollbars by default, so they never take room; show them as Windows and Linux do.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const ids = ['firstName', 'lastName', 'department', 'age', 'salary', 'status'];
const widths = async (grid: Locator) => {
  const out: Record<string, number> = {};
  for (const id of ids) out[id] = (await header(grid, id).boundingBox())!.width;
  return out;
};
const total = (w: Record<string, number>) => Object.values(w).reduce((a, b) => a + b, 0);
const inner = (grid: Locator) => grid.evaluate((el) => el.clientWidth);

test('fitColumns keeps the vertical scrollbar’s room, so the fit doesn’t change when rows stop overflowing', async ({ page }) => {
  // A fit that follows the scrollbar coming and going can loop when rows and columns both only just overflow:
  // each scrollbar makes the other appear and disappear, and the columns refit every frame (the grid blinks).
  await page.setViewportSize({ width: 1400, height: 900 });
  const grid = await openExample(page, '/features/resizing', 'FitColumns');
  const section = grid.locator('xpath=ancestor::section[1]');
  await grid.scrollIntoViewIfNeeded();
  await expect.poll(async () => Math.abs(total(await widths(grid)) - (await inner(grid)))).toBeLessThanOrEqual(1);
  const overflowing = await widths(grid);
  const width = await inner(grid);

  // A search that matches nothing: no vertical overflow any more.
  await section.getByRole('searchbox').fill('zzzz-nobody');
  await expect.poll(() => grid.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
  await page.waitForTimeout(300);
  expect(await inner(grid)).toBe(width);
  expect(await widths(grid)).toEqual(overflowing);
});

test('a grid without fitColumns keeps no empty scrollbar room when its rows fit', async ({ page }) => {
  await page.goto('/features/resizing');
  const grid = page.locator('section', { has: page.getByRole('heading', { name: 'Resizing', exact: true }) }).getByRole('grid');
  await expect(grid.getByRole('row').nth(2)).toBeVisible();
  const section = grid.locator('xpath=ancestor::section[1]');
  await section.getByRole('searchbox').fill('zzzz-nobody');
  await expect.poll(() => grid.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
  expect(await grid.evaluate((el) => el.offsetWidth - el.clientWidth - el.clientLeft * 2)).toBe(0);
});

test.describe('at 150% display scale', () => {
  test.use({ deviceScaleFactor: 1.5, viewport: { width: 2560, height: 1300 } });

  test('fitColumns fits the true width, so a rounded-up clientWidth never makes the columns overflow', async ({ page }) => {
    // At 150% a Windows scrollbar is 17.33px wide, so the grid's inner width is fractional and `clientWidth` rounds
    // it, sometimes up: columns fitted to 1858 in 1857.35px showed a horizontal scrollbar.
    const grid = await openExample(page, '/features/resizing', 'FitColumns');
    await page.addStyleTag({ content: '.dg-root ::-webkit-scrollbar { width: 17.3333px; height: 17.3333px; }' });
    const root = grid.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " dg-root ")][1]');
    const trueInner = () =>
      grid.evaluate((el) => {
        const probe = el.appendChild(document.createElement('div'));
        const w = probe.getBoundingClientRect().width;
        probe.remove();
        return w;
      });
    for (const width of [1912.4, 1912.7, 1913]) {
      await root.evaluate((el, w) => (el.style.width = `${w}px`), width);
      await expect.poll(async () => (await trueInner()) - total(await widths(grid)), { message: `${width}px` }).toBeGreaterThanOrEqual(0);
      expect((await trueInner()) - total(await widths(grid)), `${width}px`).toBeLessThan(1);
    }
  });
});

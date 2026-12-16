import { expect, test, type Locator } from '@playwright/test';
import { header, openExample } from './helpers';

const ids = ['firstName', 'lastName', 'department', 'age', 'salary', 'status'];
const widths = async (grid: Locator) => {
  const out: Record<string, number> = {};
  for (const id of ids) out[id] = (await header(grid, id).boundingBox())!.width;
  return out;
};
const total = (w: Record<string, number>) => Object.values(w).reduce((a, b) => a + b, 0);
const inner = (grid: Locator) => grid.evaluate((el) => el.clientWidth);

test('fitColumns fills the grid width within each column’s limits, and refits when the window resizes', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const grid = await openExample(page, '/features/resizing', 'FitColumns');
  await grid.scrollIntoViewIfNeeded();

  await expect.poll(async () => Math.abs(total(await widths(grid)) - (await inner(grid)))).toBeLessThanOrEqual(1);
  let w = await widths(grid);
  expect(w.age).toBeLessThanOrEqual(90);
  expect(w.status).toBe(120);
  const before = await inner(grid);

  await page.setViewportSize({ width: 1000, height: 900 });
  await expect.poll(() => inner(grid)).not.toBe(before);
  await expect.poll(async () => Math.abs(total(await widths(grid)) - (await inner(grid)))).toBeLessThanOrEqual(1);
  w = await widths(grid);
  expect(w.status).toBe(120);
});

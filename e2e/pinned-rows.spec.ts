import { expect, test } from '@playwright/test';
import { openExample } from './helpers';

const PATH = '/features/pinned-rows';

test('pinned rows stay in view while the body scrolls', async ({ page }) => {
  const grid = await openExample(page, PATH, 'PinnedRows');
  const top = grid.locator('[data-pinned="top"]');
  const bottom = grid.locator('[data-pinned="bottom"]');
  await expect(top).toContainText('You');
  await expect(bottom).toContainText('Total');
  const before = await top.boundingBox();
  await grid.evaluate((el) => (el.scrollTop = 2000));
  await expect.poll(async () => (await top.boundingBox())?.y).toBe(before?.y);
  const box = await grid.boundingBox();
  const b = await bottom.boundingBox();
  expect(b!.y + b!.height).toBeLessThanOrEqual(box!.y + box!.height + 1);
  expect(b!.y).toBeGreaterThan(box!.y + box!.height - 3 * b!.height);
});

test('pinned row cells line up with the header when scrolled sideways', async ({ page }) => {
  const grid = await openExample(page, PATH, 'PinnedRows');
  await grid.evaluate((el) => (el.scrollLeft = 300));
  const header = grid.locator('[role="columnheader"][data-col-id="city"]');
  const cell = grid.locator('[data-pinned="top"] [data-col-id="city"]');
  await expect.poll(async () => Math.round((await cell.boundingBox())!.x)).toBe(Math.round((await header.boundingBox())!.x));
});

test('the focused row is never hidden under the pinned rows', async ({ page }) => {
  const grid = await openExample(page, PATH, 'PinnedRows');
  const top = grid.locator('[data-pinned="top"]');
  const bottom = grid.locator('[data-pinned="bottom"]');
  await grid.locator('[data-row-id] [role="gridcell"]').first().click();
  const focused = grid.locator('[data-focused]');
  for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowDown');
  await expect.poll(async () => {
    const f = (await focused.boundingBox())!;
    return f.y + f.height <= (await bottom.boundingBox())!.y + 1;
  }).toBe(true);
  for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowUp');
  await expect(focused).toBeVisible();
  for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowDown');
  for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowUp');
  await expect.poll(async () => {
    const f = (await focused.boundingBox())!;
    const t = (await top.boundingBox())!;
    return f.y >= t.y + t.height - 1;
  }).toBe(true);
});

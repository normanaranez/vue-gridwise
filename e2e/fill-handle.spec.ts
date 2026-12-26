import { expect, test } from '@playwright/test';
import { openExample } from './helpers';

const PATH = '/advanced/fill-handle';
const cell = (grid: import('@playwright/test').Locator, row: string, col: string) =>
  grid.locator(`[data-row-id="${row}"] [role="gridcell"][data-col-id="${col}"]`);

test('dragging the fill handle copies a value down, and one undo reverts it', async ({ page }) => {
  const grid = await openExample(page, PATH, 'FillHandle');
  await cell(grid, 't1', 'owner').click();
  const handle = grid.locator('[data-dg-fill-handle]');
  await expect(handle).toBeVisible();
  const from = (await handle.boundingBox())!;
  const to = (await cell(grid, 't5', 'owner').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await expect(cell(grid, 't4', 'owner')).toHaveAttribute('data-fill', 'true');
  await page.mouse.up();
  for (const id of ['t3', 't4', 't5']) await expect(cell(grid, id, 'owner')).toHaveText('Ana');
  await expect(cell(grid, 't6', 'owner')).toHaveText('');
  await page.keyboard.press('ControlOrMeta+Z');
  await expect(cell(grid, 't4', 'owner')).toHaveText('');
});

test('Ctrl+D fills the selection down and does not open the bookmark dialog', async ({ page }) => {
  const grid = await openExample(page, PATH, 'FillHandle');
  await cell(grid, 't2', 'hours').click();
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('ControlOrMeta+D');
  await expect(cell(grid, 't4', 'hours')).toHaveText('3');
  await expect(cell(grid, 't3', 'hours')).toHaveText('3');
});

test('dragging two numbers goes on counting', async ({ page }) => {
  const grid = await openExample(page, PATH, 'FillHandle');
  await cell(grid, 't1', 'hours').click();
  await page.keyboard.press('Shift+ArrowDown');
  await expect(cell(grid, 't2', 'hours').locator('[data-dg-fill-handle]')).toBeVisible();
  const from = (await grid.locator('[data-dg-fill-handle]').boundingBox())!;
  const to = (await cell(grid, 't5', 'hours').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  for (const [id, hours] of [['t3', '4'], ['t4', '5'], ['t5', '6']] as const) await expect(cell(grid, id, 'hours')).toHaveText(hours);
});

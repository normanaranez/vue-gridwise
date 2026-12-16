import { expect, test } from '@playwright/test';
import { header, openExample } from './helpers';

const bg = (el: Element) => getComputedStyle(el).backgroundColor;
const transparent = 'rgba(0, 0, 0, 0)';

test('column colours paint headers and cells, and row hover still shows over them', async ({ page }) => {
  const grid = await openExample(page, '/features/column-colors', 'ColumnColors');
  const row = grid.locator('[data-row-id]').first();
  const coloured = row.locator('[role="gridcell"][data-col-id="firstName"]');
  const plain = row.locator('[role="gridcell"][data-col-id="department"]');

  expect(await coloured.evaluate(bg)).not.toBe(await plain.evaluate(bg));
  const tinted = await header(grid, 'firstName').evaluate(bg);
  expect(tinted).not.toBe(transparent);
  expect(tinted).not.toBe(await header(grid, 'department').evaluate(bg));

  await plain.hover();
  await expect.poll(() => plain.evaluate(bg)).not.toBe(transparent);
  await expect.poll(() => coloured.evaluate(bg)).toBe(await plain.evaluate(bg));
});

test('a selected row is highlighted, and the hover colour differs from it', async ({ page }) => {
  await page.goto('/features/row-selection');
  const id = await page.locator('[data-row-id]:has(input[type="checkbox"]:not([disabled]))').first().getAttribute('data-row-id');
  const row = page.locator(`[data-row-id="${id}"]`).first();
  const cell = row.locator('[role="gridcell"][data-col-id="firstName"]');
  await row.locator('input[type="checkbox"]').click();
  await expect(row).toHaveAttribute('aria-selected', 'true');
  await page.mouse.move(0, 0);
  await expect.poll(() => cell.evaluate(bg)).not.toBe(transparent);
  const selected = await cell.evaluate(bg);

  const other = page.locator('[data-row-id]:not([aria-selected="true"])').nth(3).locator('[role="gridcell"][data-col-id="firstName"]');
  await other.hover();
  await expect.poll(() => other.evaluate(bg)).not.toBe(transparent);
  expect(await other.evaluate(bg)).not.toBe(selected);
});

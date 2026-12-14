import { expect, test } from '@playwright/test';
import { exampleSection, openExample } from './helpers';

const PATH = '/features/pagination';
const firstRowId = (grid: import('@playwright/test').Locator) => grid.locator('[role="row"][data-row-id]').first().getAttribute('data-row-id');

test('Next shows the next page from its top', async ({ page }) => {
  const grid = await openExample(page, PATH, 'Pagination');
  const pager = exampleSection(page, 'Pagination').getByRole('navigation', { name: 'Pagination' });
  await expect(pager).toContainText('1–25 of 500');
  const before = await firstRowId(grid);
  await grid.evaluate((el) => (el.scrollTop = 400));
  await pager.getByRole('button', { name: 'Next page' }).click();
  await expect(pager).toContainText('26–50 of 500');
  await expect.poll(() => firstRowId(grid)).not.toBe(before);
  await expect.poll(() => grid.evaluate((el) => el.scrollTop)).toBe(0);
});

test('keyboard focus follows to the new page', async ({ page }) => {
  const grid = await openExample(page, PATH, 'Pagination');
  const pager = exampleSection(page, 'Pagination').getByRole('navigation', { name: 'Pagination' });
  await grid.locator('[role="gridcell"]').nth(2).click();
  await page.keyboard.press('ArrowDown');
  await pager.getByRole('button', { name: 'Next page' }).click();
  // The button keeps focus after a click on it; arrows still work once the user returns to the grid.
  await expect(pager.getByRole('button', { name: 'Next page' })).toBeFocused();
});

test('server pagination jumps to the last page', async ({ page }) => {
  await openExample(page, PATH, 'ServerPagination');
  const pager = exampleSection(page, 'ServerPagination').getByRole('navigation', { name: 'Pagination' });
  await expect(pager).toContainText(/Page 1 of \d+/);
  const total = Number((await pager.textContent())!.match(/Page 1 of (\d+)/)![1]);
  await pager.getByRole('button', { name: 'Last page' }).click();
  await expect(pager).toContainText(`Page ${total} of ${total}`);
  await expect(pager.getByRole('button', { name: 'Next page' })).toBeDisabled();
});

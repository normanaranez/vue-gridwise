import { expect, test } from '@playwright/test';

test('a grid fills its container by default, even in a flex row, and width sets it instead', async ({ page }) => {
  await page.goto('/getting-started');
  const full = page.getByRole('grid', { name: 'Fills the row' });
  const fixed = page.getByRole('grid', { name: '360 pixels wide' });
  await expect(full.getByRole('row').nth(2)).toBeVisible();
  const rootOf = (grid: typeof full) => grid.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " dg-root ")][1]');

  const row = await rootOf(full).evaluate((el) => ({ root: el.getBoundingClientRect().width, row: el.parentElement!.clientWidth }));
  expect(row.root).toBeGreaterThan(400);
  expect(Math.abs(row.root - row.row)).toBeLessThanOrEqual(1);
  expect(await rootOf(fixed).evaluate((el) => el.getBoundingClientRect().width)).toBe(360);
});

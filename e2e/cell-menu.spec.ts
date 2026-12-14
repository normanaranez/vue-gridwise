import { expect, test } from '@playwright/test';
import { openExample } from './helpers';

const PATH = '/features/header-menu';

test('right-click opens the cell menu, Copy writes the clipboard, Escape closes it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const grid = await openExample(page, PATH, 'CellMenu');
  const cell = grid.locator('[role="gridcell"][data-col-id="lastName"]').first();
  const text = (await cell.textContent())!;
  await cell.click({ button: 'right' });
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: /Email / })).toBeVisible();
  await menu.getByRole('menuitem', { name: 'Copy', exact: true }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(text);
  await cell.click({ button: 'right' });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(cell).toBeFocused();
});

test('Shift+F10 opens the menu on the focused cell', async ({ page }) => {
  const grid = await openExample(page, PATH, 'CellMenu');
  await grid.locator('[role="gridcell"][data-col-id="lastName"]').first().click();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Shift+F10');
  await expect(page.getByRole('menu')).toBeVisible();
});

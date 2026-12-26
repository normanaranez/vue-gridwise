import { expect, test } from '@playwright/test';
import { header, openExample } from './helpers';

test('rename from the header menu, then restore the title with F2 and an empty name', async ({ page }) => {
  const grid = await openExample(page, '/features/column-renaming', 'ColumnRenaming');
  const first = header(grid, 'firstName');
  await first.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Rename column' }).click();
  const box = page.getByRole('textbox', { name: 'New name for First name' });
  // The closing menu must not take focus back.
  await expect(box).toBeFocused();
  await page.waitForTimeout(100);
  await expect(box).toBeFocused();
  // The old title is selected, so typing replaces it. Spaces type, they don't pick the column up.
  await page.keyboard.type('Given name');
  await page.keyboard.press('Enter');
  await expect(first).toContainText('Given name');
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute('aria-sort', 'none');

  await page.keyboard.press('F2');
  await page.getByRole('textbox', { name: 'New name for Given name' }).fill('');
  await page.keyboard.press('Enter');
  await expect(first).toContainText('First name');
});

test('selecting text in the box with the mouse neither drags nor sorts the column', async ({ page }) => {
  const grid = await openExample(page, '/features/column-renaming', 'ColumnRenaming');
  const order = () => grid.locator('[role="columnheader"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-col-id')));
  const before = await order();
  await header(grid, 'firstName').focus();
  await page.keyboard.press('F2');
  const box = page.getByRole('textbox', { name: 'New name for First name' });
  const r = (await box.boundingBox())!;
  await page.mouse.move(r.x + 5, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width + 200, r.y + r.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(box).toBeFocused();
  expect(await order()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'none');
});

test('clicking a cell saves the name, and a locked column has no menu item', async ({ page }) => {
  const grid = await openExample(page, '/features/column-renaming', 'ColumnRenaming');
  await expect(header(grid, 'department')).toContainText('Team');
  await header(grid, 'lastName').focus();
  await page.keyboard.press('F2');
  await page.getByRole('textbox', { name: 'New name for Last name' }).fill('Surname');
  await grid.locator('[role="gridcell"][data-col-id="salary"]').first().click();
  await expect(header(grid, 'lastName')).toContainText('Surname');

  await header(grid, 'status').click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: 'Hide column' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Rename column' })).toHaveCount(0);
});

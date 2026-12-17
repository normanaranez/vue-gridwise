import { expect, test } from '@playwright/test';
import { exampleSection, openExample } from './helpers';

test('app buttons open sidebar panels with no strip, and closing returns focus to the button', async ({ page }) => {
  const grid = await openExample(page, '/features/external-controls', 'ExternalControls');
  const section = exampleSection(page, 'ExternalControls');
  await expect(section.locator('[data-dg-sidebar-strip]')).toHaveCount(0);

  const filters = section.getByRole('button', { name: 'Filters', exact: true });
  await filters.click();
  const panel = section.getByRole('complementary');
  await expect(panel.locator('[data-dg-sidebar-title]')).toHaveText('Filters');
  await panel.getByRole('button', { name: 'Close' }).click();
  await expect(panel).toHaveCount(0);
  await expect(filters).toBeFocused();
  await expect(grid).toBeVisible();
});

test('the app search box filters the grid, and Save view adds a view to the app’s list', async ({ page }) => {
  const grid = await openExample(page, '/features/external-controls', 'ExternalControls');
  const section = exampleSection(page, 'ExternalControls');
  const first = (await grid.locator('[data-row-id] [data-col-id="lastName"]').first().textContent())!;
  await section.getByRole('searchbox', { name: 'Search people' }).fill(first);
  await expect.poll(async () => (await grid.locator('[data-row-id] [data-col-id="lastName"]').allTextContents()).every((t) => t === first)).toBe(true);

  await section.getByRole('button', { name: 'Save view' }).click();
  await expect(section.getByRole('combobox', { name: 'Saved view' })).toHaveValue(/.+/);
  await expect(section.getByRole('option', { name: 'View 1' })).toHaveCount(1);
});

test('sorting the grid enables the app’s Undo button, and Undo puts the sort back', async ({ page }) => {
  const grid = await openExample(page, '/features/external-controls', 'ExternalControls');
  const section = exampleSection(page, 'ExternalControls');
  const undo = section.getByRole('button', { name: 'Undo', exact: true });
  await expect(undo).toBeDisabled();
  const age = grid.locator('[role="columnheader"][data-col-id="age"]');
  await age.click({ position: { x: 12, y: 12 } });
  await expect(age).toHaveAttribute('aria-sort', 'ascending');
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect(age).toHaveAttribute('aria-sort', 'none');
});

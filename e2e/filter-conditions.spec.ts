import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { exampleSection, openExample } from './helpers';

async function openAgeFilter(page: Page, dir: 'ltr' | 'rtl') {
  const grid = await openExample(page, '/features/filtering', 'Filtering');
  if (dir === 'rtl') await exampleSection(page, 'Filtering').locator('.dg-root').evaluate((root) => root.setAttribute('dir', 'rtl'));
  await grid.locator('[role="columnheader"][data-col-id="age"]').getByRole('button', { name: 'Filter Age' }).click();
  const popup = page.getByRole('dialog', { name: 'Filter Age' });
  await expect(popup).toBeVisible();
  return { grid, popup };
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`filters a column by two conditions in ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 620 });
    const { grid, popup } = await openAgeFilter(page, dir);
    await popup.getByLabel('Age Condition', { exact: true }).selectOption('greaterThan');
    await popup.getByLabel('Age Value', { exact: true }).fill('30');
    const second = popup.getByRole('group', { name: 'Age Condition 2' });
    await second.getByLabel('Age Condition 2 Condition').selectOption('lessThan');
    await second.getByLabel('Age Condition 2 Value').pressSequentially('50');
    await expect(grid.locator('[role="row"][data-row-id]').first()).toBeVisible();
    const ages = await grid.locator('[role="gridcell"][data-col-id="age"]').allTextContents();
    expect(ages.length).toBeGreaterThan(3);
    for (const age of ages) {
      expect(Number(age)).toBeGreaterThan(30);
      expect(Number(age)).toBeLessThan(50);
    }

    // The popup grew after it opened, and is still inside the window.
    const box = (await popup.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(620);

    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join()}`)).toEqual([]);

    // Arrow keys move between And and Or, as in any radio group.
    await popup.getByRole('radio', { name: 'And' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(popup.getByRole('radio', { name: 'Or' })).toBeChecked();
    await page.keyboard.press('ArrowUp');

    await second.getByRole('button', { name: 'Remove condition' }).click();
    await expect(popup.getByLabel('Age Condition', { exact: true })).toBeFocused();
    await expect(second.getByLabel('Age Condition 2 Value')).toHaveValue('');
  });
}

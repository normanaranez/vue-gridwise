import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { exampleSection, openExample } from './helpers';

test('a date filter offers the chosen presets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 620 });
  const grid = await openExample(page, '/features/filtering', 'Filtering');
  const header = grid.locator('[role="columnheader"][data-col-id="joined"]');
  // Columns outside the view aren't rendered: scroll until this one is.
  await expect(async () => {
    await grid.evaluate((el) => (el.scrollLeft += 200));
    await expect(header).toBeVisible({ timeout: 200 });
  }).toPass();
  await header.scrollIntoViewIfNeeded();
  await header.getByRole('button', { name: 'Filter Joined' }).click();
  const popup = page.getByRole('dialog', { name: 'Filter Joined' });
  const presets = popup.getByRole('group', { name: 'Joined', exact: true }).getByRole('button');
  await expect(presets).toHaveText(['Today', 'Last 30 days', 'Last month', 'This year', 'Last year']);

  // The buttons wrap inside the popup.
  const box = (await popup.boundingBox())!;
  for (const button of await presets.all()) {
    const b = (await button.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(box.x);
    expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width);
  }

  await presets.nth(4).click();
  await expect(presets.nth(4)).toHaveAttribute('aria-pressed', 'true');
  await expect(popup.getByLabel('Joined Value', { exact: true })).toHaveCount(0);
  await expect(exampleSection(page, 'Filtering').getByRole('region', { name: 'Active filters' })).toContainText('Last year');

  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join()}`)).toEqual([]);
});

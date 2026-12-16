import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-started')) {
      localStorage.clear();
      sessionStorage.setItem('e2e-started', '1');
    }
  });
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the views panel has no axe violations with views saved, modified and a delete armed (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('/features/saved-views');
    const panel = page.getByRole('tabpanel', { name: 'Views' }).first();
    await panel.scrollIntoViewIfNeeded();
    await panel.getByRole('textbox', { name: 'View name' }).fill('Q4 review');
    await panel.getByRole('button', { name: 'Save as new view' }).click();
    await panel.getByRole('button', { name: 'Set as default Q4 review' }).click();
    await page.getByRole('columnheader', { name: /^Department/ }).first().getByText('Department', { exact: true }).click();
    await expect(panel.getByRole('button', { name: 'Save “Q4 review”' })).toBeVisible();
    await panel.getByRole('button', { name: 'Delete Q4 review' }).click();
    await expect(panel.getByRole('button', { name: 'Delete Q4 review' })).toHaveText('Delete');
    await page.waitForTimeout(300);
    const results = await new AxeBuilder({ page }).include('[role="tabpanel"]').analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help} — ${v.nodes[0]?.target}`)).toEqual([]);
  });
}

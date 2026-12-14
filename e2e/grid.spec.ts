import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the home page renders a grid', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('grid', { name: 'Basic grid', exact: true })).toBeVisible();
});

test('the home page has no axe violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('grid', { name: 'Basic grid', exact: true })).toBeVisible();
  const results = await new AxeBuilder({ page }).include('[role="grid"], [role="treegrid"]').analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
});

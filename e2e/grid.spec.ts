import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { header, openExample } from './helpers';

test.beforeEach(async ({ page }) => {
  // Start each test with empty storage, but keep it across reloads within a test.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-started')) {
      localStorage.clear();
      sessionStorage.setItem('e2e-started', '1');
    }
  });
});

test('sorts on header click and adds a secondary sort with shift', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const lastName = header(grid, 'lastName');
  await lastName.click();
  await expect(lastName).toHaveAttribute('aria-sort', 'ascending');
  const first = await grid.locator('[role="gridcell"][data-col-id="lastName"]').first().textContent();
  expect(first).toBe('Allen');
  await lastName.click();
  await expect(lastName).toHaveAttribute('aria-sort', 'descending');
  await header(grid, 'firstName').click({ modifiers: ['Shift'] });
  await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'ascending');
  await expect(lastName).toHaveAttribute('aria-sort', 'descending');
});

test('sorts with Enter on a focused header', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  await header(grid, 'email').focus();
  await page.keyboard.press('Enter');
  await expect(header(grid, 'email')).toHaveAttribute('aria-sort', 'ascending');
});

// Vue-only until the landing page (Phase 6): the hero renders the basic grid.

test('the home page renders a grid', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('grid', { name: 'Data grid', exact: true })).toBeVisible();
});

test('the home page has no axe violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('grid', { name: 'Data grid', exact: true })).toBeVisible();
  const results = await new AxeBuilder({ page }).include('[role="grid"], [role="treegrid"]').analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
});

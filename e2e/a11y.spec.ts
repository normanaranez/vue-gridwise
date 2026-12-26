import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// React's list, in its order; each page joins when its feature slice ports it (Phase 4 plan).
const pages = ['/', '/features/grouped-columns', '/features/header-menu', '/features/filtering', '/features/row-selection', '/features/sidebar', '/features/toolbar', '/features/external-controls', '/features/export', '/features/persistence', '/features/saved-views', '/api/config', '/api/storage', '/recipes', '/advanced/cell-editing', '/advanced/fill-handle', '/advanced/row-grouping', '/features/tree-data', '/advanced/master-detail', '/features/row-drag', '/features/pinned-rows', '/features/column-colors', '/features/column-renaming', '/features/pagination', '/theming', '/features/i18n-rtl', '/features/infinite-scroll', '/hotkeys', '/playground', '/api/ref'];

for (const path of pages) {
  test(`no axe violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    // Grouped and tree grids are treegrids.
    await expect(page.locator('[role="grid"], [role="treegrid"]').first()).toBeVisible();
    await page.waitForTimeout(500);
    const results = await new AxeBuilder({ page }).include('[role="grid"], [role="treegrid"]').analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
  });
}

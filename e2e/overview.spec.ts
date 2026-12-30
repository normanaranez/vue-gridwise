import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://api.npmjs.org/**', (r) => r.fulfill({ json: { downloads: 617 } }));
  await page.route('https://api.github.com/**', (r) => r.fulfill({ json: { stargazers_count: 12 } }));
});

async function openTour(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  // The tour mounts only when scrolled near, like a visitor would.
  await page.getByRole('heading', { name: 'Everything switched on' }).scrollIntoViewIfNeeded();
  const tabs = page.getByRole('tablist', { name: 'Feature tour' });
  await tabs.scrollIntoViewIfNeeded();
  return tabs;
}

test('the feature tour opens on a grouped, editable grid with every feature on', async ({ page }) => {
  const tabs = await openTour(page);
  await expect(tabs.getByRole('tab', { name: 'Everything' })).toHaveAttribute('aria-selected', 'true');
  const panel = page.getByRole('tabpanel', { name: 'Everything' });
  const grid = panel.getByRole('treegrid', { name: 'Employees' });
  await expect(grid).toBeVisible();
  // Row grouping with the group panel, grouped column headers, pinned rows and footer totals.
  await expect(panel.locator('[data-dg-group-chip]')).toHaveText(['Department']);
  await expect(grid.getByRole('columnheader', { name: 'Work' })).toBeVisible();
  await expect(grid.locator('[data-pinned="top"]').first()).toContainText('You');
  await expect(grid.locator('[data-dg-sticky="bottom"]').last()).toBeVisible();
  // No pager: the tour shows everything except pagination.
  await expect(panel.getByRole('navigation', { name: /pag/i })).toHaveCount(0);
});

test('the feature tour switches grids with the arrow keys and mounts only the open tab', async ({ page }) => {
  const tabs = await openTour(page);
  await tabs.getByRole('tab', { name: 'Everything' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Custom' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Tree data' })).toBeFocused();
  await expect(tabs.getByRole('tab', { name: 'Tree data' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Tree data' }).getByRole('treegrid')).toBeVisible();
  await expect(page.locator('[data-feature-tour] [role="tabpanel"]')).toHaveCount(1);

  await page.keyboard.press('End');
  await expect(tabs.getByRole('tab', { name: 'Server data' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Server data' }).getByRole('grid', { name: 'Employees' })).toBeVisible();

  await page.keyboard.press('ArrowLeft');
  await expect(tabs.getByRole('tab', { name: 'Master-detail' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Master-detail' }).getByRole('grid').first()).toBeVisible();
});

for (const tab of ['Everything', 'Custom', 'Tree data', 'Master-detail', 'Server data']) {
  test(`the feature tour's ${tab} tab has no axe violations`, async ({ page }) => {
    const tabs = await openTour(page);
    await tabs.getByRole('tab', { name: tab }).click();
    const panel = page.getByRole('tabpanel', { name: tab });
    await expect(panel.locator('[role="grid"], [role="treegrid"]').first()).toBeVisible();
    await page.waitForTimeout(500);
    const results = await new AxeBuilder({ page }).include('[data-feature-tour]').analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help} — ${v.nodes[0]?.target}`)).toEqual([]);
  });
}

test('the Everything grid edits a cell inside an open group and keeps the edit', async ({ page }) => {
  await openTour(page);
  const grid = page.getByRole('tabpanel', { name: 'Everything' }).getByRole('treegrid', { name: 'Employees' });
  await grid.getByRole('row').filter({ hasText: 'Department: Finance' }).getByRole('button', { name: /expand/i }).first().click();
  const row = grid.locator('[data-row-id]:not([data-row-id^="department"])').first();
  const id = await row.getAttribute('data-row-id');
  const pinned = grid.locator(`[data-row-id=${JSON.stringify(id)}]`);
  const cell = pinned.locator('[data-col-id="title"]');
  await cell.dblclick();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('Chief of Fun');
  await page.keyboard.press('Enter');
  await expect(cell).toHaveText('Chief of Fun');
});

test('the Custom tab drives the grid from its own toolbar, with no built-in toolbar or sidebar buttons', async ({ page }) => {
  const tabs = await openTour(page);
  await tabs.getByRole('tab', { name: 'Custom' }).click();
  const panel = page.getByRole('tabpanel', { name: 'Custom' });
  const grid = panel.getByRole('grid', { name: 'Employees' });
  await expect(grid).toBeVisible();
  // Only the app's own toolbar: the grid's is hidden.
  await expect(panel.getByRole('toolbar')).toHaveCount(1);
  await expect(panel.locator('[data-dg-sidebar-strip]')).toHaveCount(0);

  const controls = panel.getByRole('toolbar', { name: 'Employee controls' });
  await controls.getByRole('searchbox', { name: 'Search employees' }).fill('zzzz-nobody');
  await expect(grid.locator('[data-row-id]')).toHaveCount(0);
  await controls.getByRole('searchbox', { name: 'Search employees' }).fill('');

  const filters = controls.getByRole('button', { name: 'Filters' });
  await filters.click();
  await expect(filters).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('complementary')).toBeVisible();
  await filters.click();
  await expect(filters).toHaveAttribute('aria-pressed', 'false');
  await expect(panel.getByRole('complementary')).toHaveCount(0);
});

test('the team grid draws a bar for each rating', async ({ page }) => {
  await page.goto('/');
  // The styled grids mount only when scrolled near.
  await page.getByRole('heading', { name: 'Make it look like your product' }).scrollIntoViewIfNeeded();
  const grid = page.getByRole('grid', { name: 'Team directory' });
  await grid.scrollIntoViewIfNeeded();
  const track = await grid.locator('.ov-meter-track').first().boundingBox();
  const fill = await grid.locator('.ov-meter-fill').first().boundingBox();
  expect(track!.width).toBeGreaterThan(40);
  expect(fill!.width).toBeGreaterThan(5);
});

test('a link to a section stays on the page', async ({ page, context }) => {
  await page.goto('/features/filtering');
  await page.getByRole('main').getByRole('link', { name: 'presets', exact: true }).click();
  await expect(page).toHaveURL(/\/features\/filtering#date-presets$/);
  await expect(page.getByRole('heading', { name: /Date presets/i })).toBeInViewport();
  expect(context.pages()).toHaveLength(1);
});

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// The docs-site shell (header, sidebar, drawer, table of contents, live examples).
// React covers these through its feature pages; here they get their own spec so the
// shell is pinned before those pages exist.

test.beforeEach(async ({ page }) => {
  await page.route('https://api.npmjs.org/**', (r) => r.fulfill({ json: { downloads: 10 } }));
  await page.route('https://api.github.com/**', (r) => r.fulfill({ json: { stargazers_count: 3 } }));
});

test('the sidebar opens a page and marks it as current', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Docs', exact: true }).click();
  await expect(page).toHaveURL(/\/getting-started$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Getting Started');
  const sidebar = page.getByRole('navigation', { name: 'Documentation' });
  await expect(sidebar.getByRole('link', { name: 'Getting Started', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('the sidebar filter narrows the page list', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/getting-started');
  const sidebar = page.getByRole('navigation', { name: 'Documentation' });
  await sidebar.getByRole('searchbox', { name: 'Search documentation' }).fill('bugs');
  await expect(sidebar.getByRole('link')).toHaveText(['Contributing & Support']);
  await sidebar.getByRole('searchbox', { name: 'Search documentation' }).fill('zzz');
  await expect(sidebar).toContainText('No pages match “zzz”.');
});

test('on small screens the menu drawer opens, closes on Escape and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/getting-started');
  const opener = page.getByRole('button', { name: 'Open navigation' });
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
  await opener.click();
  const drawer = page.getByRole('dialog', { name: 'Navigation' });
  await expect(drawer).toBeVisible();
  await expect(opener).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
});

test('a drawer link navigates and closes the drawer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/getting-started');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('dialog', { name: 'Navigation' }).getByRole('link', { name: 'Contributing & Support' }).click();
  await expect(page).toHaveURL(/\/contributing$/);
  await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeHidden();
});

test('the table of contents lists the page sections', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/getting-started');
  const toc = page.getByRole('navigation', { name: 'On this page' });
  await expect(toc.getByRole('link', { name: 'Install' })).toHaveAttribute('href', '#install');
  await expect(toc.getByRole('link', { name: 'Your first grid' })).toBeVisible();
});

test('a live example switches between the preview and its source', async ({ page }) => {
  await page.goto('/getting-started');
  const example = page.getByRole('region', { name: 'BasicGrid' });
  await expect(example.getByRole('grid', { name: 'Data grid', exact: true })).toBeVisible();
  await example.getByRole('tab', { name: 'code' }).click();
  await expect(example.getByRole('tab', { name: 'code' })).toHaveAttribute('aria-selected', 'true');
  await expect(example).toContainText("from '@gridwise/vue'");
  await expect(example.getByRole('grid')).toHaveCount(0);
});

test('the grid theme picker restyles the examples and is remembered', async ({ page }) => {
  // The header shows the picker from the 2xl breakpoint (1536px).
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/getting-started');
  const grid = page.getByRole('region', { name: 'BasicGrid' }).getByRole('grid', { name: 'Data grid', exact: true });
  const accent = () => grid.evaluate((el) => getComputedStyle(el).getPropertyValue('--dg-accent').trim().toLowerCase());
  await expect.poll(accent).toBe('#016bf8');
  await page.getByRole('combobox', { name: 'Grid theme for examples' }).selectOption({ label: 'Material' });
  await expect.poll(accent).toBe('#1976d2');
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Grid theme for examples' })).toHaveValue('material');
  await expect.poll(accent).toBe('#1976d2');
});

test('every internal header and footer link opens a real page', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/');
  // The app mounts once the first page's module has loaded, which can be after the load event.
  await page.getByRole('banner').getByRole('link', { name: 'Docs', exact: true }).waitFor();
  const hrefs = await page
    .locator('header a[href^="/"], footer a[href^="/"]')
    .evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')!))]);
  expect(hrefs.length).toBeGreaterThan(1);
  for (const href of hrefs) {
    await page.goto(href);
    await expect(page.getByText('Page not found.'), href).toHaveCount(0);
  }
});

for (const path of ['/', '/getting-started', '/contributing']) {
  test(`the site shell on ${path} has no axe violations`, async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    // Pages fade in; mid-fade text fails contrast. React's axe scans do the same.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.getByRole('banner')).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
  });
}

// Pages without a grid (the a11y spec scans the grids): the generated props tables, changelog and upgrade notes.
for (const path of ['/api/props', '/api/events', '/api/column-def', '/headless', '/performance', '/changelog', '/versioning']) {
  test(`the page ${path} has no axe violations`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.locator('article h1')).toBeVisible();
    await page.waitForTimeout(500);
    // An example's title is an h3 (React's LiveExample markup), so a page that opens with an example skips h2.
    const results = await new AxeBuilder({ page }).include('article').disableRules(['heading-order']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help} — ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}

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
  await expect(example.getByRole('grid', { name: 'Basic grid', exact: true })).toBeVisible();
  await example.getByRole('tab', { name: 'code' }).click();
  await expect(example.getByRole('tab', { name: 'code' })).toHaveAttribute('aria-selected', 'true');
  await expect(example).toContainText("import { DataGrid } from '@gridwise/vue'");
  await expect(example.getByRole('grid')).toHaveCount(0);
});

test('every internal header and footer link opens a real page', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/');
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

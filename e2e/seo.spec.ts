import { expect, test } from '@playwright/test';

// GitHub Pages serves deep links through 404.html (HTTP 404, never indexed), so the
// build writes one HTML file per route with its own head. `vite preview` answers any
// path with index.html and a 200, so these read the built files by their real names.

test('each route has its own built HTML with title, description and canonical URL', async ({ request }) => {
  const res = await request.get('/features/sorting.html');
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).toContain('<title>Sorting — GridWise Vue Data Grid</title>');
  expect(html).toMatch(/<meta name="description" content="Click a header [^"]*sort ascending/);
  expect(html).toContain('<link rel="canonical" href="https://normanaranez.github.io/vue-gridwise/features/sorting" />');
  expect(html).toContain('<meta property="og:title" content="Sorting — GridWise Vue Data Grid" />');
  expect(html.match(/<title>/g)).toHaveLength(1);
  expect(html.match(/<meta name="description"/g)).toHaveLength(1);
});

test('the home page keeps the site title and gets a canonical URL', async ({ request }) => {
  const html = await (await request.get('/index.html')).text();
  expect(html).toContain('<title>GridWise — the fast, flexible Vue data grid</title>');
  expect(html).toContain('<link rel="canonical" href="https://normanaranez.github.io/vue-gridwise/" />');
});

test('sitemap.xml lists every docs page', async ({ request }) => {
  const res = await request.get('/sitemap.xml');
  expect(res.headers()['content-type']).not.toContain('text/html');
  const xml = await res.text();
  expect(xml).toContain('<loc>https://normanaranez.github.io/vue-gridwise/</loc>');
  expect(xml).toContain('<loc>https://normanaranez.github.io/vue-gridwise/api/props</loc>');
  expect(xml).toContain('<loc>https://normanaranez.github.io/vue-gridwise/features/tree-data</loc>');
  expect(xml.match(/<url>/g)!.length).toBeGreaterThan(40);
});

test('the 404 fallback page is kept out of search results', async ({ request }) => {
  const html = await (await request.get('/404.html')).text();
  expect(html).toContain('<meta name="robots" content="noindex" />');
});

test('the tab title follows client-side navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('GridWise — the fast, flexible Vue data grid');
  await page.goto('/getting-started');
  await expect(page).toHaveTitle('Getting Started — GridWise Vue Data Grid');
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Tree Data' }).click();
  await expect(page).toHaveTitle('Tree Data — GridWise Vue Data Grid');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://normanaranez.github.io/vue-gridwise/features/tree-data');
});

test('a link to a route’s .html file opens the route', async ({ page }) => {
  await page.goto('/features/sorting.html');
  await expect(page).toHaveURL(/\/features\/sorting$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sorting' })).toBeVisible();
});

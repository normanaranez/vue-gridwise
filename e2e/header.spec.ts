import { expect, test } from '@playwright/test';

// Twin of React's e2e/header.spec.ts. React's mock answers 1034 for `@gridwise/react` and 200 for its former name,
// which its header adds up; `@gridwise/vue` has no former name, so the mock answers the same 1234 for the package.
// The URLs are this package's and repo's; the assertions are React's.

test('header links to npm and GitHub with live download and star counts', async ({ page }) => {
  // Counts come from the npm and GitHub APIs; mock them so the test is stable and offline.
  await page.route('https://api.npmjs.org/downloads/point/last-week/**', (route) => {
    const vue = route.request().url().endsWith('/@gridwise/vue');
    return route.fulfill({ json: { downloads: vue ? 1234 : 0, package: 'x' } });
  });
  await page.route('https://api.github.com/repos/normanaranez/vue-gridwise', (route) =>
    route.fulfill({ json: { stargazers_count: 1520 } }),
  );
  await page.goto('/');
  const header = page.getByRole('banner');

  const npm = header.getByRole('link', { name: /npm/ });
  await expect(npm).toHaveAttribute('href', 'https://www.npmjs.com/package/@gridwise/vue');
  await expect(npm).toContainText('1.2K');
  await expect(npm).toHaveAccessibleName('npm package, 1.2K downloads last week');
  await expect(npm).toHaveAttribute('title', '1,234 downloads last week');

  const github = header.getByRole('link', { name: /GitHub/ });
  await expect(github).toHaveAttribute('href', 'https://github.com/normanaranez/vue-gridwise');
  await expect(github).toContainText('1.5K');
  await expect(github).toHaveAccessibleName('GitHub repository, 1.5K stars');
  await expect(github).toHaveAttribute('title', '1,520 stars on GitHub');
});

test('header links still show when the counts are unavailable', async ({ page }) => {
  await page.route('https://api.npmjs.org/**', (route) => route.fulfill({ status: 404, json: { error: 'not found' } }));
  await page.route('https://api.github.com/**', (route) => route.abort());
  await page.goto('/');
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: 'npm package' })).toBeVisible();
  await expect(header.getByRole('link', { name: 'GitHub repository' })).toBeVisible();
});

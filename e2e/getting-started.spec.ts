import { expect, test } from '@playwright/test';

// The same test in the four GridWise repos: their Getting Started pages have the same sections in the same order.
test('Getting Started has the sections every GridWise package shares, and names only this package', async ({ page }) => {
  await page.goto('/getting-started');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Getting Started');
  await expect(main.locator('h2')).toHaveText([
    'Install',
    'Import the styles',
    'Your first grid',
    'Size',
    'Server data',
    'Server-side rendering',
    'Entry points',
  ]);
  await expect(main).not.toContainText('@normanaranez/');
});

import { expect, test } from '@playwright/test';

// GridWise ships for React, Vue, Angular, Svelte and Solid, each with its own docs site and the same pages.

test('the header switches to the same page in another framework', async ({ page }) => {
  await page.goto('/features/sorting');
  const switcher = page.getByRole('banner').getByRole('navigation', { name: 'Framework' });
  const button = switcher.getByRole('button', { name: /Vue/ });
  // One compact button, so the header stays the same however many frameworks there are.
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(switcher.getByRole('link')).toHaveCount(0);

  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(switcher.getByRole('link', { name: /Vue/ })).toHaveAttribute('aria-current', 'page');
  await expect(switcher.getByRole('link', { name: /React/ })).toHaveAttribute('href', 'https://normanaranez.github.io/react-gridwise/features/sorting');
  await expect(switcher.getByRole('link', { name: /Angular/ })).toHaveAttribute('href', 'https://normanaranez.github.io/angular-gridwise/features/sorting');
  await expect(switcher.getByRole('link', { name: /Svelte/ })).toHaveAttribute('href', 'https://normanaranez.github.io/svelte-gridwise/features/sorting');
  await expect(switcher.getByRole('link', { name: /Solid/ })).toHaveAttribute('href', 'https://normanaranez.github.io/solid-gridwise/features/sorting');

  // Clicking the list's own text (not a link) keeps it open.
  await switcher.getByText('GridWise for').click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');

  // Escape closes the list and gives focus back to the button.
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();

  // Client-side navigation keeps the links pointing at the page you're on.
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Tree Data' }).click();
  await button.click();
  await expect(switcher.getByRole('link', { name: /React/ })).toHaveAttribute('href', 'https://normanaranez.github.io/react-gridwise/features/tree-data');

  // A click outside closes it.
  await page.getByRole('heading', { level: 1 }).click();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('the switcher is in the menu on small screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/getting-started');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  const switcher = page.getByRole('dialog', { name: 'Navigation' }).getByRole('navigation', { name: 'Framework' });
  await switcher.getByRole('button', { name: /Vue/ }).click();
  await expect(switcher.getByRole('link', { name: /Angular/ })).toHaveAttribute('href', 'https://normanaranez.github.io/angular-gridwise/getting-started');
  // Escape closes only the list; the drawer around it stays open.
  await page.keyboard.press('Escape');
  await expect(switcher.getByRole('link')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeVisible();
});

test('the overview lists every supported framework with its package and docs', async ({ page }) => {
  await page.goto('/');
  const section = page.getByRole('region', { name: 'One grid, five frameworks' });
  await section.scrollIntoViewIfNeeded();
  for (const [name, pkg, docs] of [
    ['React', '@gridwise/react', 'https://normanaranez.github.io/react-gridwise/getting-started'],
    ['Vue', '@gridwise/vue', '/getting-started'],
    ['Angular', '@gridwise/angular', 'https://normanaranez.github.io/angular-gridwise/getting-started'],
    ['Svelte', '@gridwise/svelte', 'https://normanaranez.github.io/svelte-gridwise/getting-started'],
    ['Solid', '@gridwise/solid', 'https://normanaranez.github.io/solid-gridwise/getting-started'],
  ]) {
    const card = section.getByRole('listitem').filter({ hasText: pkg });
    await expect(card.getByRole('heading', { name })).toBeVisible();
    await expect(card.getByText(`npm install ${pkg}`)).toBeVisible();
    await expect(card.getByRole('link', { name: `${name} docs` })).toHaveAttribute('href', new RegExp(`${docs.replace(/[/.]/g, '\\$&')}$`));
  }
});

test('getting started points React, Angular, Svelte and Solid users to their docs', async ({ page }) => {
  await page.goto('/getting-started');
  await expect(page.getByRole('link', { name: '@gridwise/react' }).first()).toHaveAttribute('href', 'https://normanaranez.github.io/react-gridwise/getting-started');
  await expect(page.getByRole('link', { name: '@gridwise/angular' }).first()).toHaveAttribute('href', 'https://normanaranez.github.io/angular-gridwise/getting-started');
  await expect(page.getByRole('link', { name: '@gridwise/svelte' }).first()).toHaveAttribute('href', 'https://normanaranez.github.io/svelte-gridwise/getting-started');
  await expect(page.getByRole('link', { name: '@gridwise/solid' }).first()).toHaveAttribute('href', 'https://normanaranez.github.io/solid-gridwise/getting-started');
});

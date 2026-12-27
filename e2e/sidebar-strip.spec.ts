import { expect, test, type Locator, type Page } from '@playwright/test';
import { exampleSection, openExample } from './helpers';

/** WCAG contrast of a (possibly translucent) label colour painted over its surface. */
async function labelContrast(page: Page, surface: Locator, label: Locator): Promise<number> {
  const bg = await surface.evaluate((e) => getComputedStyle(e).backgroundColor);
  const fg = await label.evaluate((e) => getComputedStyle(e).color);
  return page.evaluate(([fg, bg]) => {
    const ctx = document.createElement('canvas').getContext('2d')!;
    const lum = (fill: string[]) => {
      ctx.clearRect(0, 0, 1, 1);
      for (const f of fill) {
        ctx.fillStyle = f;
        ctx.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const [a, b] = [lum([bg]), lum([bg, fg])];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }, [fg, bg]);
}

// The example opens on the Columns panel, so its tab is the active one (painted on the panel's colour): measure
// a tab that sits on the strip itself.
const inactive = (strip: Locator) => strip.locator('[role="tab"][aria-selected="false"]').first();

async function strip(page: Page) {
  await openExample(page, '/features/sidebar', 'Sidebar');
  const section = exampleSection(page, 'Sidebar');
  return { section, strip: section.locator('[data-dg-sidebar-strip]') };
}

test('the sidebar strip labels are readable on the default header', async ({ page }) => {
  const { strip: s } = await strip(page);
  expect(await labelContrast(page, s, inactive(s))).toBeGreaterThanOrEqual(4.5);
});

test('the sidebar strip labels stay readable when the theme makes the header dark', async ({ page }) => {
  const { section, strip: s } = await strip(page);
  await section.locator('.dg-root').evaluate((root: HTMLElement) => {
    root.style.setProperty('--dg-header-bg', '#1e293b');
    root.style.setProperty('--dg-header-text', '#f8fafc');
  });
  expect(await labelContrast(page, s, inactive(s))).toBeGreaterThanOrEqual(4.5);
  // The open panel's header shares the header colour: its close button must be readable too.
  const title = section.locator('[data-dg-sidebar-title]');
  const close = section.getByRole('complementary').getByRole('button', { name: 'Close' });
  expect(await labelContrast(page, title.locator('..'), close)).toBeGreaterThanOrEqual(4.5);
});

test('a filter section keeps its condition while its value is empty, and closes only when the user closes it', async ({ page }) => {
  const { section, strip: s } = await strip(page);
  await s.getByRole('tab', { name: 'Filters' }).click();
  const details = section.locator('details').filter({ has: page.locator('input[type="number"]') }).first();
  const summary = details.locator('summary');
  const condition = details.locator('select');
  const value = details.locator('input[type="number"]').first();

  await summary.click();
  await condition.selectOption('greaterThan');
  await value.pressSequentially('5');
  await expect(details.getByLabel('Active filters')).toBeVisible();
  await value.press('Backspace');
  await expect(details.getByLabel('Active filters')).toHaveCount(0);
  await expect(details).toHaveAttribute('open');
  await expect(value).toBeFocused();
  await expect(condition).toHaveValue('greaterThan');

  await summary.click();
  await expect(details).not.toHaveAttribute('open');
  await summary.click();
  await expect(condition).toHaveValue('equals');
});

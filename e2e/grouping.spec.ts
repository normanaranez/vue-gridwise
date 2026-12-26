import { expect, test, type Locator, type Page } from '@playwright/test';
import { drag, exampleSection, header } from './helpers';

async function open(page: Page, title: string) {
  await page.goto('/advanced/row-grouping');
  const section = exampleSection(page, title);
  // role="treegrid" while grouped, "grid" when not.
  const grid = section.locator('[role="grid"], [role="treegrid"]');
  await expect(grid.locator('[role="row"][aria-level="1"]').first()).toBeVisible();
  return { section, grid };
}

const groupRow = (grid: Locator, text: string) => grid.locator('[role="row"][aria-expanded]', { hasText: text }).first();

test('client: drag a header onto the group bar, totals and group selection', async ({ page }) => {
  const { section, grid } = await open(page, 'RowGroupingGrid');
  const bar = section.getByRole('region', { name: 'Group by this column' });

  // Starts grouped by department; swap it for country by dragging the header.
  await bar.getByRole('button', { name: 'Ungroup Department' }).click();
  await expect(grid.locator('[role="row"][aria-expanded]')).toHaveCount(0);
  await drag(page, header(grid, 'country'), bar, 0.5);
  await expect(bar).toContainText('Country');
  await expect(groupRow(grid, 'Country: France')).toContainText(/\(\d+\)/);

  // The footer shows the salary total over all 2,000 rows.
  await expect(grid.locator('[role="row"]', { hasText: 'Total' }).last()).toContainText('$');

  // Ticking a group selects every row inside it, collapsed or not.
  const france = groupRow(grid, 'Country: France');
  await france.getByRole('checkbox').check();
  await expect(france.getByRole('checkbox')).toBeChecked();
  await france.getByRole('button', { name: 'Expand row' }).click();
  const firstChild = grid.locator('[role="row"][aria-level="2"]').first();
  await expect(firstChild).toHaveAttribute('aria-selected', 'true');
});

test('server: arrow keys open a group and its rows load', async ({ page }) => {
  const { grid } = await open(page, 'ServerGroupingGrid');
  // groupDefaultExpanded={1}: countries open and show their departments, which stay closed.
  const firstClosed = grid.locator('[role="row"][aria-level="2"][aria-expanded="false"]').first();
  await expect(firstClosed).toBeVisible();
  // Pin the row by id: the "closed" locator would move on to the next group once this one opens.
  const id = await firstClosed.getAttribute('data-row-id');
  const department = grid.locator(`[role="row"][data-row-id=${JSON.stringify(id)}]`);
  await department.locator('[data-col-id="firstName"]').click();
  await page.keyboard.press('ArrowRight');
  await expect(department).toHaveAttribute('aria-expanded', 'true');
  // The group's rows load through fetchPage({ groupKeys }).
  await expect(grid.locator('[role="row"][aria-level="3"]:not([aria-busy])').first()).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(department).toHaveAttribute('aria-expanded', 'false');
  await expect(grid.locator('[role="row"][aria-level="3"]')).toHaveCount(0);
});

test.describe('group panel chips', () => {
  async function panel(page: Page) {
    await page.goto('/advanced/row-grouping');
    const section = exampleSection(page, 'GroupPanelSizes');
    const bar = section.getByRole('region', { name: 'Group by this column' });
    await bar.scrollIntoViewIfNeeded();
    await expect(bar.locator('[data-dg-group-chip]')).toHaveCount(2);
    return { section, bar, grid: section.locator('[role="grid"], [role="treegrid"]') };
  }
  const order = (bar: Locator) => bar.locator('[data-dg-group-chip]').evaluateAll((els) => els.map((e) => e.getAttribute('data-dg-group-chip')));
  const handle = (bar: Locator, name: string) => bar.getByRole('button', { name, exact: true });

  test('chips stand out from the panel', async ({ page }) => {
    const { bar, section } = await panel(page);
    const chipBg = await bar.locator('[data-dg-group-chip]').first().evaluate((e) => getComputedStyle(e).backgroundColor);
    const rootBg = await section.locator('.dg-root').evaluate((e) => getComputedStyle(e).backgroundColor);
    // Paint the panel, then the (translucent) chip over it, and compare relative luminance: the old chip colour
    // (#f8fafc on white) was a 1.04 ratio, which nobody can see.
    const ratio = await page.evaluate(([chip, root]) => {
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
      const [a, b] = [lum([root]), lum([root, chip])];
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }, [chipBg, rootBg]);
    expect(ratio).toBeGreaterThan(1.1);
  });

  test('dragging a chip onto another reorders the groups', async ({ page }) => {
    const { bar } = await panel(page);
    expect(await order(bar)).toEqual(['department', 'country']);
    await drag(page, handle(bar, 'Country'), handle(bar, 'Department'), 0.1);
    await expect.poll(() => order(bar)).toEqual(['country', 'department']);
  });

  test('a header dropped on the panel is announced by the panel, not its id', async ({ page }) => {
    const { bar, grid } = await panel(page);
    const last = grid.locator('[role="columnheader"][data-col-id]:not([data-col-id^="__"])').last();
    await last.scrollIntoViewIfNeeded();
    await drag(page, last, handle(bar, 'Department'), 0.1);
    await expect(page.getByText(/^Dropped column .+ on the group-by panel\.$/).first()).toBeAttached();
  });

  test('the keyboard reorders a chip: Space, an arrow, Space', async ({ page }) => {
    const { bar } = await panel(page);
    await handle(bar, 'Country').focus();
    await page.keyboard.press('Space');
    await page.waitForTimeout(100);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(100);
    await page.keyboard.press('Space');
    await expect.poll(() => order(bar)).toEqual(['country', 'department']);
  });

  test('dragging a chip out of the panel removes its group', async ({ page }) => {
    const { bar, grid } = await panel(page);
    await drag(page, handle(bar, 'Department'), grid.locator('[role="row"]').nth(4), 0.5);
    await expect.poll(() => order(bar)).toEqual(['country']);
  });

  test('a header dropped before the first chip becomes the first group', async ({ page }) => {
    const { section, grid } = await open(page, 'RowGroupingGrid');
    const bar = section.getByRole('region', { name: 'Group by this column' });
    await expect.poll(() => order(bar)).toEqual(['department']);
    await drag(page, header(grid, 'country'), bar, 0.01);
    await expect.poll(() => order(bar)).toEqual(['country', 'department']);
  });
});

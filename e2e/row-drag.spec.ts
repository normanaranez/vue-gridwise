import { expect, test, type Locator, type Page } from '@playwright/test';
import { openExample } from './helpers';

const PATH = '/features/row-drag';
const order = (grid: Locator) =>
  grid.locator('[data-row-id]').evaluateAll((els) =>
    els.map((el) => ({ id: el.getAttribute('data-row-id'), i: Number(el.getAttribute('data-index')) })).sort((a, b) => a.i - b.i).map((r) => r.id),
  );
const grip = (grid: Locator, id: string) => grid.locator(`[data-row-id="${id}"] [data-dg-drag-handle]`);

async function dragTo(page: Page, from: Locator, to: Locator, fraction: number) {
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + 40, b.y + b.height * fraction, { steps: 10 });
}

test('dragging a grip below another row moves the row there', async ({ page }) => {
  const grid = await openExample(page, PATH, 'RowDrag');
  await dragTo(page, grip(grid, 'i1'), grid.locator('[data-row-id="i3"]'), 0.75);
  await expect(grid.locator('[data-row-id="i3"]')).toHaveAttribute('data-drop', 'after');
  const preview = page.locator('[data-dg-drag-preview]');
  await expect(preview).toHaveText('Checkout redesign: after Dark mode');
  const p = (await preview.boundingBox())!;
  const i3 = (await grid.locator('[data-row-id="i3"]').boundingBox())!;
  // Next to the pointer, not on top of it.
  expect(p.x).toBeGreaterThan(i3.x + 40);
  expect(p.y).toBeGreaterThan(i3.y + i3.height * 0.75);
  await page.mouse.up();
  await expect(preview).toHaveCount(0);
  await expect.poll(async () => (await order(grid)).slice(0, 4)).toEqual(['i2', 'i3', 'i1', 'i4']);
});

test('dragging near the bottom edge scrolls, and the row can be dropped far down', async ({ page }) => {
  const grid = await openExample(page, PATH, 'RowDrag');
  const box = (await grid.boundingBox())!;
  const a = (await grip(grid, 'i1').boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + box.height - 10, { steps: 10 });
  await expect.poll(() => grid.evaluate((el) => el.scrollTop), { timeout: 5000 }).toBeGreaterThan(200);
  // Back to the middle (scrolling stops), onto whichever row is there.
  await page.mouse.move(box.x + 100, box.y + box.height / 2, { steps: 4 });
  const targetId = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-row-id]')?.getAttribute('data-row-id'), { x: box.x + 100, y: box.y + box.height / 2 });
  expect(Number(targetId?.slice(1))).toBeGreaterThan(6);
  const target = grid.locator(`[data-row-id="${targetId}"]`);
  const t = (await target.boundingBox())!;
  await page.mouse.move(t.x + 100, t.y + t.height * 0.75, { steps: 2 });
  await expect(target).toHaveAttribute('data-drop', 'after');
  await page.mouse.up();
  // i1 now sits right after that row, far below where it started.
  await expect.poll(async () => {
    const ids = await order(grid);
    return ids.indexOf('i1') === ids.indexOf(targetId!) + 1;
  }).toBe(true);
  await grid.evaluate((el) => (el.scrollTop = 0));
  await expect.poll(async () => (await order(grid))[0]).toBe('i2');
});

test('keyboard: Shift+Tab to the grip, Space, arrow down, Space', async ({ page }) => {
  const grid = await openExample(page, PATH, 'RowDrag');
  await grid.locator('[data-row-id="i2"] [role="gridcell"][data-col-id="title"]').click();
  await page.keyboard.press('Shift+Tab');
  await expect(grip(grid, 'i2')).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await expect(grid.locator('[data-row-id="i3"]')).toHaveAttribute('data-drop', 'after');
  await page.keyboard.press('Space');
  await expect.poll(async () => (await order(grid)).slice(0, 3)).toEqual(['i1', 'i3', 'i2']);
  await expect(grip(grid, 'i2')).toBeFocused();
});

test('tree data: dropping on the middle of a folder moves the row inside it', async ({ page }) => {
  await page.goto(PATH);
  const grid = page.locator('section', { has: page.getByRole('heading', { name: 'TreeRowDrag', exact: true }) }).getByRole('treegrid');
  await grid.scrollIntoViewIfNeeded();
  await grip(grid, 'notes').scrollIntoViewIfNeeded();
  await expect(grid.locator('[data-row-id="notes"]')).toBeVisible();
  await dragTo(page, grip(grid, 'notes'), grid.locator('[data-row-id="pics"]'), 0.5);
  await expect(grid.locator('[data-row-id="pics"]')).toHaveAttribute('data-drop', 'inside');
  await page.mouse.up();
  await expect(grid.locator('[data-row-id="notes"]')).toHaveAttribute('aria-level', '2');
});

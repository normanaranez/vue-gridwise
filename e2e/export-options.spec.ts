import { expect, test, type Page } from '@playwright/test';
import { exampleSection, openExample } from './helpers';

/** The file `click` downloads: its name and its lines. */
async function downloaded(page: Page, click: () => Promise<void>) {
  const download = page.waitForEvent('download');
  await click();
  const file = await download;
  const chunks: Buffer[] = [];
  for await (const c of await file.createReadStream()) chunks.push(c as Buffer);
  return { name: file.suggestedFilename(), lines: Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '').split('\r\n') };
}

test('a button exports chosen columns with semicolons', async ({ page }) => {
  await openExample(page, '/features/export', 'Export');
  const { name, lines } = await downloaded(page, () => page.getByRole('button', { name: 'Download names and salaries' }).click());
  expect(name).toBe('people.csv');
  expect(lines.slice(0, 2)).toEqual(['Name;Work', 'Last name;Salary']);
  expect(lines[2]).toMatch(/^[^;]+;\d+$/);
  expect(lines).toHaveLength(1002);
});

test('the export menu uses the grid-wide options', async ({ page }) => {
  await openExample(page, '/features/export', 'Export');
  await exampleSection(page, 'Export').getByRole('button', { name: 'Export', exact: true }).click();
  const menu = page.getByRole('dialog', { name: 'Export' });
  const { name } = await downloaded(page, () => menu.getByRole('button', { name: 'Export', exact: true }).click());
  expect(name).toBe('people.csv');
});

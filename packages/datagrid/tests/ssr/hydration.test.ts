import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { expect, test } from 'vitest';
import { DataGrid, memoryStorageAdapter } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

// Vue-only: server HTML hydrates without mismatches. React reads storage in an effect after hydration; a synchronous
// storage read during hydration would render the stored layout over the server's default one.
async function hydrationWarnings(make: () => ReturnType<typeof h>, afterHydration?: (el: HTMLElement) => void): Promise<string[]> {
  const html = await renderToString(make());
  const el = document.createElement('div');
  el.innerHTML = html;
  document.body.appendChild(el);
  const warnings: string[] = [];
  const app = createSSRApp({ render: make });
  app.config.warnHandler = (msg) => warnings.push(msg);
  const error = console.error;
  console.error = (...args: unknown[]) => warnings.push(String(args[0]));
  try {
    app.mount(el);
    await new Promise((r) => setTimeout(r, 20));
    afterHydration?.(el);
  } finally {
    console.error = error;
    app.unmount();
    el.remove();
  }
  return warnings.filter((w) => /hydration/i.test(w));
}

test('a client-data grid hydrates cleanly', async () => {
  expect(await hydrationWarnings(() => h(DataGrid<Person>, { columns: flatColumns, data: makePeople(20), getRowId: (r: Person) => r.id, height: 400 }))).toEqual([]);
});

test('a grid with a stored layout hydrates cleanly, then applies the layout', async () => {
  const stored = JSON.stringify({ columnVisibility: { lastName: false } });
  const storage = memoryStorageAdapter({ 'k:config': stored });
  const make = () => h(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, storage, storageKey: 'k' });
  const headers = (el: HTMLElement) => [...el.querySelectorAll('[role="columnheader"]')].map((c) => c.textContent);
  let after: (string | null)[] = [];
  expect(await hydrationWarnings(make, (el) => (after = headers(el)))).toEqual([]);
  // The server rendered the default layout; the stored one (lastName hidden) applies once hydrated.
  expect(after.some((t) => t?.includes('First name'))).toBe(true);
  expect(after.some((t) => t?.includes('Last name'))).toBe(false);
});

// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../../dist/', import.meta.url));

// Checks the built package. Locally it is skipped until `pnpm build` has produced
// dist/; in CI (which builds before testing) a missing dist/ is a failure, not a skip.
describe.skipIf(!existsSync(dist) && !process.env.CI)('build output', () => {
  test('styles include utilities used only in SFCs', () => {
    const css = readFileSync(`${dist}styles.css`, 'utf8');
    expect(css).toContain('.border-dg-border');
    expect(css).toContain('.dg-root');
  });

  test('the headless entry is built without the styled grid', () => {
    const js = readFileSync(`${dist}headless.js`, 'utf8');
    expect(js).toContain('useDataGrid');
    expect(js).not.toContain('DataGrid.vue');
    expect(existsSync(`${dist}types/headless.d.ts`)).toBe(true);
  });

  test('the vue-query entry is built on its own, with Vue Query left to the app', () => {
    const js = readFileSync(`${dist}vue-query.js`, 'utf8');
    expect(js).toContain('@tanstack/vue-query');
    expect(js).not.toContain('DataGrid.vue');
    expect(existsSync(`${dist}types/vueQuery.d.ts`)).toBe(true);
  });

  test('types keep the generic component', () => {
    expect(readFileSync(`${dist}types/DataGrid.vue.d.ts`, 'utf8')).toContain('TData');
  });
});

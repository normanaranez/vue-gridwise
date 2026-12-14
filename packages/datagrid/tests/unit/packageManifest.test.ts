// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const manifest = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../package.json', import.meta.url)), 'utf8'),
) as {
  private?: boolean;
  exports: Record<string, unknown>;
  peerDependencies: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
};

// `changeset publish` runs on every push to master and publishes any non-private package whose version isn't on npm
// yet. The user released 0.1.0 at parity with React 1.3.1 (2026-12-14), so the package is public from then on.
test('the package is public, from the 0.1.0 release', () => {
  expect(manifest.private).toBeUndefined();
});

test('the headless entry is exported with its types (spec: package exports)', () => {
  expect(manifest.exports['./headless']).toEqual({ types: './dist/types/headless.d.ts', import: './dist/headless.js' });
});

test('the vue-query entry is exported with its types, and Vue Query is an optional peer (spec: ./vue-query)', () => {
  expect(manifest.exports['./vue-query']).toEqual({ types: './dist/types/vueQuery.d.ts', import: './dist/vue-query.js' });
  expect(manifest.peerDependencies['@tanstack/vue-query']).toBe('>=5.0.0');
  expect(manifest.peerDependenciesMeta?.['@tanstack/vue-query']).toEqual({ optional: true });
});

test('the stylesheet is exported as styles.css and as the style.css alias (spec: D4, D8)', () => {
  expect(manifest.exports['./styles.css']).toBe('./dist/styles.css');
  expect(manifest.exports['./style.css']).toBe('./dist/styles.css');
});

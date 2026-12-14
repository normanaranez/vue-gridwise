// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const manifest = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../package.json', import.meta.url)), 'utf8'),
) as { private?: boolean; exports: Record<string, unknown> };

// `changeset publish` runs on every push to master and publishes any non-private
// package whose version isn't on npm yet. 0.1.0 ships only at full parity, when
// the user asks (spec: Release), so the package stays private until then.
test('the package is private until the 0.1.0 release', () => {
  expect(manifest.private).toBe(true);
});

test('the headless entry is exported with its types (spec: package exports)', () => {
  expect(manifest.exports['./headless']).toEqual({ types: './dist/types/headless.d.ts', import: './dist/headless.js' });
});

// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../../../../.github/workflows/', import.meta.url));

// CI sets CI=true, so tests/unit/buildOutput.test.ts fails without dist/: every
// workflow that runs the tests must build first (a release run once did not).
test.each(readdirSync(dir).filter((f) => f.endsWith('.yml')))('%s builds before it runs the tests', (file) => {
  const steps = readFileSync(`${dir}${file}`, 'utf8')
    .split('\n')
    .map((l) => l.match(/run:\s*(.+)$/)?.[1]?.trim())
    .filter((s): s is string => !!s);
  const test = steps.indexOf('pnpm test');
  if (test === -1) return;
  const build = steps.findIndex((s) => s === 'pnpm build' || s.startsWith('pnpm build '));
  expect(build, 'pnpm build step').toBeGreaterThanOrEqual(0);
  expect(build).toBeLessThan(test);
});

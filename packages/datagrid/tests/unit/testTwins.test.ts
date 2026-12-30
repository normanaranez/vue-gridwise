// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../../../scripts/check-test-twins.mjs', import.meta.url));

let base: string;
let react: string;
let ours: string;

const git = (...args: string[]) => spawnSync('git', ['-C', react, ...args], { encoding: 'utf8' }).stdout.trim();

function put(root: string, path: string, text: string) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

/** React with these test files, pinned here; `lists` go into test-twins.json. */
function setup(files: Record<string, string>, lists: Record<string, unknown> = {}) {
  for (const [path, text] of Object.entries(files)) put(react, path, text);
  git('add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'react');
  put(ours, 'scripts/core-drift.json', JSON.stringify({ react: git('rev-parse', 'HEAD') }));
  put(ours, 'scripts/test-twins.json', JSON.stringify({ library: 'lib', ...lists }));
}

function run() {
  const r = spawnSync(process.execPath, [script], { env: { ...process.env, REACT_DIR: react, TWINS_ROOT: ours }, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'twins-'));
  react = join(base, 'react');
  ours = join(base, 'ours');
  spawnSync('git', ['init', '-q', react]);
});
afterEach(() => rmSync(base, { recursive: true, force: true }));

const unit = 'packages/datagrid/tests/unit/a.test.tsx';

test('unit and browser tests with the same path and title pass', () => {
  setup({ [unit]: "describe('group', () => { it('works', () => {}); });", 'e2e/b.spec.ts': "test('opens', async () => {});" });
  put(ours, 'lib/tests/unit/a.test.ts', "describe('group', () => { it('works', () => {}); });");
  put(ours, 'e2e/b.spec.ts', "test('opens', async () => {});");
  expect(run()).toMatchObject({ code: 0, out: expect.stringContaining('2 of 2') });
});

test('a missing test, file or describe fails and names the test', () => {
  setup({ [unit]: "describe('group', () => { it('works', () => {}); it('fails', () => {}); });", 'e2e/b.spec.ts': "test('opens', async () => {});" });
  put(ours, 'lib/tests/unit/a.test.ts', "it('works', () => {}); describe('group', () => { it('fails', () => {}); });");
  const r = run();
  expect(r.code).toBe(1);
  expect(r.out).toContain('tests/unit/a.test.tsx > group > works\n    has no twin');
  expect(r.out).toContain('e2e/b.spec.ts > opens\n    has no twin');
  expect(r.out).not.toContain('group > fails');
});

test('a skipped test is no twin', () => {
  setup({ [unit]: "it('works', () => {});" });
  put(ours, 'lib/tests/unit/a.test.ts', "it.skip('works', () => {});");
  expect(run()).toMatchObject({ code: 1, out: expect.stringContaining('has no twin') });
});

test('two tests with one title need two twins', () => {
  setup({ [unit]: "it('works', () => {}); it('works', () => {});" });
  put(ours, 'lib/tests/unit/a.test.ts', "it('works', () => {});");
  expect(run().code).toBe(1);
});

test('generated titles and test.each are compared as written', () => {
  const text = "for (const p of pages) test(`no violations on ${p}`, async () => {}); test.each([1])('takes %s', () => {});";
  setup({ [unit]: text });
  put(ours, 'lib/tests/unit/a.test.ts', text);
  expect(run()).toMatchObject({ code: 0, out: expect.stringContaining('2 of 2') });
});

test('a renamed title and a written reason pass', () => {
  setup(
    { [unit]: "it('useDataGrid works', () => {}); it('hooks', () => {});" },
    { titles: { 'tests/unit/a.test.tsx > useDataGrid works': 'ours works' }, notPorted: { 'tests/unit/a.test.tsx > hooks': 'no hooks here' } },
  );
  put(ours, 'lib/tests/unit/a.test.ts', "it('ours works', () => {});");
  expect(run()).toMatchObject({ code: 0, out: expect.stringContaining('1 have a written reason') });
});

test('stale entries fail', () => {
  setup({ [unit]: "it('works', () => {});" }, { titles: { 'tests/unit/a.test.tsx > gone': 'x' }, notPorted: { 'tests/unit/a.test.tsx > works': 'why' } });
  put(ours, 'lib/tests/unit/a.test.ts', "it('works', () => {});");
  const r = run();
  expect(r.code).toBe(1);
  expect(r.out).toContain('gone\n    is in test-twins.json but not in React');
  expect(r.out).toContain('has a twin: remove it from "notPorted"');
});

test('a pin with no tests, or one React does not have, fails', () => {
  setup({ 'README.md': 'x' });
  expect(run()).toMatchObject({ code: 1, out: expect.stringContaining('React has no tests') });
  put(ours, 'scripts/core-drift.json', JSON.stringify({ react: '0000000' }));
  expect(run()).toMatchObject({ code: 1, out: expect.stringContaining('Cannot read React') });
});

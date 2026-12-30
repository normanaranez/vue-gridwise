#!/usr/bin/env node
/**
 * Checks that every React test has its twin here: the same file name, the same `describe` path and title.
 *
 *   node scripts/check-test-twins.mjs
 *
 * React is read with `git show` at the commit pinned in scripts/core-drift.json. scripts/test-twins.json:
 *   library   – the folder that holds the library's `tests/` in this repo;
 *   titles    – `file > React's title` → our title, where it names the framework or a renamed function;
 *   notPorted – `file > React's title` → the reason there is no twin.
 * An entry React no longer has, or a `notPorted` one whose twin exists, fails too, so the lists can't go stale.
 * A skipped test is no twin. It can't judge assertions: review does that.
 *
 * REACT_DIR: a react-gridwise clone that has the commit (default ../react-gridwise).
 * TWINS_ROOT: this repo's root (default this script's parent).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript5';

const root = resolve(process.env.TWINS_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
const reactDir = resolve(process.env.REACT_DIR ?? join(root, '..', 'react-gridwise'));
const readJson = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const { react: commit } = readJson('scripts/core-drift.json');
const { library, titles: renamed = {}, notPorted = {} } = readJson('scripts/test-twins.json');
const pkg = 'packages/datagrid';

function git(...args) {
  const r = spawnSync('git', ['-C', reactDir, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) {
    console.error(`Cannot read React at ${commit} in ${reactDir}. Fetch it, or set REACT_DIR.\n${r.stderr}`);
    process.exit(1);
  }
  return r.stdout;
}

/** Every test in a file as `describe > … > title`, with `${…}` kept as written. */
function testTitles(name, text) {
  const file = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, name.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found = [];
  /** `test.describe.only(…)` → ['test', 'describe', 'only']; `test.each(rows)(…)` → ['test', 'each']. */
  const names = (node) => {
    if (ts.isIdentifier(node)) return [node.text];
    if (ts.isPropertyAccessExpression(node)) return [...names(node.expression), node.name.text];
    if (ts.isCallExpression(node)) return names(node.expression);
    if (ts.isTaggedTemplateExpression(node)) return names(node.tag);
    return [];
  };
  const visit = (node, path) => {
    if (ts.isCallExpression(node) && node.arguments.length > 1) {
      const [kind, ...rest] = names(node.expression);
      const first = node.arguments[0];
      const title = ts.isStringLiteralLike(first) ? first.text : ts.isTemplateExpression(first) ? first.getText().slice(1, -1) : null;
      // `test.each(rows)('title', …)`: the inner call has no title, the outer one does.
      if (title !== null && ['it', 'test', 'describe'].includes(kind) && rest[0] !== 'step') {
        if (rest.some((n) => ['skip', 'todo', 'fixme'].includes(n))) return;
        if (kind !== 'describe' && rest[0] !== 'describe') return void found.push([...path, title].join(' > '));
        path = [...path, title];
      }
    }
    ts.forEachChild(node, (child) => visit(child, path));
  };
  visit(file, []);
  return found;
}

/** Our tests under a React file's name, whatever this repo's ending for tests is. */
function ourTitles(name) {
  const stem = join(root, name.startsWith('tests/') ? library : '', name.replace(/\.(test|spec)\.tsx?$/, ''));
  const path = ['.test.ts', '.test.tsx', '.spec.ts', '.spec.tsx'].map((ending) => stem + ending).find(existsSync);
  return path ? testTitles(path, readFileSync(path, 'utf8')) : [];
}

const files = git('ls-tree', '-r', '--name-only', commit, `${pkg}/tests`, 'e2e')
  .split('\n')
  .filter((f) => /\.(test|spec)\.tsx?$/.test(f));
const problems = [];
const used = new Set();
let total = 0;

for (const file of files) {
  const name = file.startsWith(`${pkg}/`) ? file.slice(pkg.length + 1) : file;
  const ours = ourTitles(name);
  for (const title of testTitles(file, git('show', `${commit}:${file}`))) {
    total++;
    const id = `${name} > ${title}`;
    used.add(id);
    const at = ours.indexOf(renamed[id] ?? title);
    // Taken out, so two React tests with one title need two twins.
    if (at !== -1) ours.splice(at, 1);
    if (at === -1 && !(id in notPorted)) problems.push(`${id}\n    has no twin`);
    if (at !== -1 && id in notPorted) problems.push(`${id}\n    has a twin: remove it from "notPorted"`);
  }
}
// A wrong commit or path would otherwise check nothing and pass.
if (total === 0) problems.push(`React has no tests at ${commit}; check "react" in scripts/core-drift.json`);
for (const id of [...Object.keys(renamed), ...Object.keys(notPorted)]) {
  if (!used.has(id)) problems.push(`${id}\n    is in test-twins.json but not in React`);
}

if (problems.length) {
  console.error(`Test twins: ${problems.length} problem(s) against react-gridwise@${commit.slice(0, 7)}:\n\n${problems.join('\n')}`);
  process.exit(1);
}
const without = Object.keys(notPorted).length;
console.log(`Test twins: ${total - without} of ${total} tests of react-gridwise@${commit.slice(0, 7)} have a twin, ${without} have a written reason.`);

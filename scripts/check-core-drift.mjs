#!/usr/bin/env node
/**
 * Checks that the modules and tests copied from @gridwise/react still match React's.
 *
 *   node scripts/check-core-drift.mjs [--write]
 *
 * scripts/core-drift.json lists every copied file (a path under packages/datagrid):
 *   "same"  – identical to React's after the import substitutions;
 *   "patch" – differs only by the recorded patch in scripts/drift/ (a Vue change, or a
 *             test whose other half waits for a later phase).
 * "exempt" maps files that share a path with React but are rewritten for Vue to the reason.
 * Every file under packages/datagrid/{src,tests} that React also has must be in one of them.
 *
 * React is read at the pinned commit (`react`) with `git show`, never from its working tree.
 * --write regenerates the patches; review their diff before committing.
 *
 * REACT_DIR is a react-gridwise clone that has the pinned commit (default ../react-gridwise);
 * DRIFT_ROOT the vue-gridwise root (default this script's parent).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = new Set(process.argv.slice(2));
const root = resolve(process.env.DRIFT_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
const reactRoot = resolve(process.env.REACT_DIR ?? join(root, '..', 'react-gridwise'));
const manifest = JSON.parse(readFileSync(join(root, 'scripts', 'core-drift.json'), 'utf8'));
const exempt = manifest.exempt ?? {};
const pkg = 'packages/datagrid';
const patchDir = join(root, 'scripts', 'drift');
const problems = [];

// Git without the user's or the system's config, so a diff tool, algorithm or colour setting
// can't change what is compared.
const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_COUNT: '0' };
function git(cwd, gitArgs) {
  const r = spawnSync('git', ['-C', cwd, ...gitArgs], { encoding: 'utf8', env: gitEnv, maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw r.error;
  return r;
}

function fail(message) {
  console.error(`Core drift: ${message}`);
  process.exit(1);
}

const pin = typeof manifest.react === 'string' ? manifest.react : '';
if (!/^[0-9a-f]{7,40}$/.test(pin)) fail(`"react" in core-drift.json must be a commit id of at least 7 hex characters, not "${pin}"`);
const resolved = git(reactRoot, ['rev-parse', '--verify', '--quiet', `${pin}^{commit}`]);
if (resolved.status !== 0) fail(`the pinned React commit ${pin} is not in ${reactRoot} (fetch it, or set REACT_DIR)`);
const sha = resolved.stdout.trim();

const listing = git(reactRoot, ['ls-tree', '-r', '--name-only', sha, `${pkg}/`]);
if (listing.status !== 0) fail(`cannot list ${pkg} at ${sha}: ${listing.stderr.trim()}`);
const reactFiles = new Set(listing.stdout.split('\n').filter(Boolean).map((p) => p.slice(pkg.length + 1)));

const substitute = (text) => manifest.substitutions.reduce((t, [from, to]) => t.split(from).join(to), text);
const patchPath = (file) => join(patchDir, `${file.replaceAll('/', '__')}.patch`);

/** Unified diff of React's (substituted) text against ours, hunks only, so paths don't matter. */
function diff(reactText, vueText) {
  const dir = mkdtempSync(join(tmpdir(), 'core-drift-'));
  try {
    writeFileSync(join(dir, 'react'), reactText);
    writeFileSync(join(dir, 'vue'), vueText);
    const r = git(dir, ['diff', '--no-index', '--no-ext-diff', '--no-color', '--diff-algorithm=myers', '-U3', 'react', 'vue']);
    if (r.status !== 0 && r.status !== 1) fail(`git diff failed (${r.status}): ${r.stderr.trim()}`);
    if (r.status === 0) return '';
    const at = r.stdout.indexOf('\n@@');
    if (at === -1) fail(`git diff reported a difference but printed no hunks:\n${r.stdout}`);
    return r.stdout.slice(at + 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const [file, mode] of Object.entries(manifest.files)) {
  if (!reactFiles.has(file)) {
    problems.push(`${file}: not in React at ${sha.slice(0, 7)}`);
    continue;
  }
  const vueFile = join(root, pkg, file);
  if (!existsSync(vueFile)) {
    problems.push(`${file}: listed but missing here`);
    continue;
  }
  const shown = git(reactRoot, ['show', `${sha}:${pkg}/${file}`]);
  if (shown.status !== 0) fail(`cannot read ${file} at ${sha}: ${shown.stderr.trim()}`);
  const changes = diff(substitute(shown.stdout), readFileSync(vueFile, 'utf8'));
  if (mode === 'same') {
    if (changes) problems.push(`${file}: differs from React (mark it "patch" if the change is intended)\n${changes}`);
  } else if (mode === 'patch') {
    const recorded = patchPath(file);
    if (args.has('--write')) {
      mkdirSync(patchDir, { recursive: true });
      writeFileSync(recorded, changes);
    } else if (!existsSync(recorded)) {
      problems.push(`${file}: no recorded patch (run with --write)`);
    } else if (readFileSync(recorded, 'utf8') !== changes) {
      problems.push(`${file}: differs from React by more or less than ${relative(root, recorded)} (rerun with --write after checking)`);
    }
  } else {
    problems.push(`${file}: unknown mode "${mode}"`);
  }
}

// Every file that shares a path with React must be accounted for, or its drift goes unchecked.
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}
for (const full of [...walk(join(root, pkg, 'src')), ...walk(join(root, pkg, 'tests'))]) {
  const file = relative(join(root, pkg), full).split('\\').join('/');
  if (reactFiles.has(file) && !(file in manifest.files) && !(file in exempt)) {
    problems.push(`${file}: shares a path with React but is not in core-drift.json (add it to "files", or to "exempt" with a reason)`);
  }
}

// A patch file whose entry is gone (or went back to "same") would hide nothing but mislead.
const wanted = new Set(Object.entries(manifest.files).filter(([, m]) => m === 'patch').map(([f]) => patchPath(f)));
for (const name of existsSync(patchDir) ? readdirSync(patchDir) : []) {
  const full = join(patchDir, name);
  if (!wanted.has(full)) {
    if (args.has('--write')) rmSync(full);
    else problems.push(`${relative(root, full)}: stale patch, no "patch" entry uses it (rerun with --write to remove it)`);
  }
}

if (problems.length) {
  console.error(`Core drift: ${problems.length} problem(s) against React ${sha.slice(0, 7)}\n\n${problems.join('\n\n')}`);
  process.exit(1);
}
console.log(`Core drift: ${Object.keys(manifest.files).length} files match React ${sha.slice(0, 7)}.`);

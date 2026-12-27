# CLAUDE.md

How to work in this repo. Read it at the start of every session. `CONTRIBUTING.md` is the human guide; this file adds the rules and lessons an agent needs. When they disagree, this file wins (and fix the other one).

## The project

`@gridwise/vue`: the Vue 3 port of `@gridwise/react` (AG Grid-style data grid on TanStack Table v9, TanStack Virtual, dnd-kit and Tailwind v4), with full feature parity. pnpm monorepo, built and run the way `../react-gridwise` is.

| Path | What |
| --- | --- |
| `packages/datagrid/` | The published library |
| `packages/datagrid/src/types.ts` | Public props and types. **Any change here is a public API change** |
| `packages/datagrid/src/core/useDataGrid.ts` | All grid logic without markup (also the headless entry) |
| `packages/datagrid/src/DataGrid.vue` | The styled component: layout, keyboard navigation, export, exposed API |
| `packages/datagrid/src/features/<area>/` | One folder per feature, mirroring React's folders |
| `packages/datagrid/tests/{unit,components,contracts,ssr}` | Vitest + Testing Library Vue (jsdom); `contracts/` pins the official Vue libraries' behaviour |
| `apps/docs/` | Docs site (Vite + Vue Router + MDX via `@mdx-js/vue`) |
| `apps/docs/src/examples/*.vue` | Live examples, used in MDX as `<Example name="File" />` |
| `e2e/` | Playwright specs (+ axe scans and visual snapshots) |
| `docs/FEATURE_PARITY.md` | Row-by-row parity inventory with React; keep statuses true |
| `docs/DECISIONS.md` | Every dependency choice and every intentional difference from React |
| `docs/superpowers/{specs,plans}/` | Design specs and implementation plans |
| `../react-gridwise` | The React source this ports. **Read-only** |
| `../core-gridwise` | `@gridwise/core`: the framework-free logic the React, Vue, Svelte and Angular grids share (filters, editing, export, clipboard, saved config, themes, English locale) |

Naming: the product is **GridWise**; the npm package is `@gridwise/vue`; the component is `<DataGrid>`.

Default branch: `master`; work happens on `develop`. Releases come from Changesets via `.github/workflows/release.yml`, on `master` only (see [Branches and releases](#branches-and-releases)).

## Branches and releases

Features and fixes collect on `develop`. `master` is what is released: every push to it can publish to npm, and deploys the docs site (user, 2026-12-27).

- **Branch from `develop`** for every feature and fix, and open the PR into `develop`.
- **Never open a PR into `master`, or merge or push to `master`, unless the user explicitly says "release" in their current message.** "Done", "merge it" and "looks good" do not mean release.
- **When the user says "release"**, open one PR from `develop` into `master`:
  1. On an up-to-date `develop` with green CI, run `GITHUB_TOKEN=$(gh auth token) pnpm version-packages` and commit the result as `chore: version packages`. It uses up the changesets, so that merging the PR publishes at once. Merged with changesets still pending, `release.yml` would only prepare another PR into `master`.
  2. The PR lists all unreleased changes and the expected next version.
  3. Don't merge it: the user does, **with a merge commit, not a squash**, so that the individual commits are kept.
  4. Until it is merged, merge nothing else into `develop`. If something must go in, run step 1 again and update the PR.
- **After the release**, check that npm has the new version and the docs are deployed, then merge `master` back into `develop` and push, so that they stay in sync.

## Rules (always)

1. **Ask before changing the public API.** That is anything exported from the package: `types.ts`, `DataGridRef` methods, column `meta`, `GridConfig` (a stored-shape change bumps `SCHEMA.version` in `features/persistence/config.ts` of `@gridwise/core` and adds a `SCHEMA.migrations` entry; `CONFIG_VERSION`/`configVersion` belong to the app), locale keys, CSS variables, `classNames` slots and default hotkeys. Show the TypeScript signature and a usage example, and wait for a yes. Widening a type so valid code compiles (for example `BivariantFn`) is still worth a mention.
2. **After each step, run the app and the tests before moving on.** "Tests pass" means the commands below were run in this session and their output was read.
3. **Never add Claude attribution** (`Co-Authored-By: Claude`, "Generated with Claude Code") to commits or PRs.
4. **Never commit, push, merge, tag or publish without being asked.** Work on a feature branch (`feat/<name>`) from `develop`, never directly on `master`.
5. **Never paste, store or use secrets** (npm tokens and the like). If one shows up in chat, tell the user to revoke it.
6. **Write tests first.** Write the test, watch it fail for the right reason, then implement. Every bug fix ships with a test that fails without the fix.
7. **Record what you learn.** When something surprising costs you time, add a dated line to [Lessons learned](#lessons-learned) in the same change (see [Self-learning](#self-learning)).
8. **Run the full test suites for any feature a change touches.** Not just the new or nearby tests: `pnpm test` and the whole `pnpm test:e2e:docker` run, and read the output, before calling a step done.
9. **Never modify anything in `../react-gridwise`.** Read it and copy from it; nothing else.
10. **Official Vue libraries only.** Use each dependency's official Vue package; bridge a gap with a thin wrapper on top of it, never by swapping it for the core package or a hand-written copy. If it can't match React's behaviour even with a wrapper, stop and report.
11. **Vite for everything** (library, docs, repro template). No VitePress or Nuxt.
12. **Parity is the product.** Every change keeps `docs/FEATURE_PARITY.md` true. A behaviour React doesn't have, or a deliberate difference, needs a `docs/DECISIONS.md` entry.
13. **Releases** (user, 2026-12-15): `@gridwise/vue` is public on npm; 1.0.0 (parity with React 3.0) makes the API stable, so only a major release may break anything. Every push to `master` publishes a version not yet on npm, so a user-visible change needs a changeset (`pnpm changeset`) and ships through the release PR (see [Branches and releases](#branches-and-releases)), not by editing `version`. Before pushing a release, run CI's steps in a fresh clone and check `gh run list`. New React features are ported against a moved pin (`react` in `scripts/core-drift.json`).
14. **Framework-free logic belongs in `@gridwise/core`, not here.** Pure functions, stores without reactivity, constants, locale strings and themes go there; components, reactive code, drag and drop, and anything typed with TanStack Table stay. Change core first, test it here before its release with `node scripts/use-local-core.mjs ../vue-gridwise` (run in `../core-gridwise`; `--restore` undoes it), release it, then raise the `@gridwise/core` range. Never commit that override, a `file:` or `link:` dependency, or core's source. `types.ts` keeps the public types, and core has its own copy of the framework-free ones: change both (`coreTypes.test.ts` fails when they differ). `theme/presets/` keeps only the Element Plus preset and the map that adds it.

## Commands

Run from the repo root unless noted.

| Command | When |
| --- | --- |
| `pnpm dev` | Docs site with the live library at http://localhost:5173 |
| `pnpm --filter @gridwise/vue exec vitest run [file]` | Library tests; pass a file while iterating |
| `pnpm --filter @gridwise/vue test:watch` | Watch mode |
| `pnpm typecheck` | `vue-tsc` in every package (TypeScript 5.9 there: `vue-tsc` can't run on TS 7, see DECISIONS G1) |
| `pnpm lint` | oxlint |
| `pnpm test` | All workspace tests |
| `pnpm build` | Library, then docs |
| `pnpm --filter @gridwise/vue size` | Bundle budgets in `packages/datagrid/.size-limit.json` |
| `pnpm check:drift` | Copied React modules and tests still match React at the pinned commit (`scripts/core-drift.json`); `--write` regenerates the recorded patches |
| `pnpm test:e2e:docker` [spec…] | Playwright in the same Docker image CI uses. Use this, not `pnpm test:e2e` |
| `pnpm changeset` | Add a changeset for any user-visible change |

The definition of done for a change: `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm --filter @gridwise/vue size` all green, plus `pnpm test:e2e:docker` when UI, keyboard, focus, layout or ARIA changed.

## Testing standards

- **Test behaviour through the public surface.** Render `<DataGrid>` with `@testing-library/vue`, act like a user, and assert on what's on screen (roles, names, text, ARIA attributes) and on emitted event payloads (`selection-change`, `config-change`) and callback-prop arguments (`onCellEdit`). Unit-test pure modules (`serverGroups.ts`, `filterFns`, `export`) directly.
- **Name tests by behaviour**, for example `'blank values form one "(Blank)" group'`.
- **Where tests go:** `tests/components/<Feature>.test.ts` for UI behaviour, `tests/unit/<module>.test.ts` for pure logic, `e2e/<feature>.spec.ts` for what jsdom can't do (drag and drop, scrolling and virtualization, real focus, layout), and add new pages with grids to the `pages` list in `e2e/a11y.spec.ts`.
- **Server data in tests:** fake `fetchPage`/`fetchGroups` with `vi.fn`. For ordering bugs, hold promises open and resolve them out of order.
- **jsdom gotchas** (all hit for real):
  - `fireEvent.click` does not focus a cell. Focus it like `tests/components/TreeData.test.ts` does: `fireEvent.mouseDown(cell); fireEvent.mouseUp(cell);`, then send keys to the grid element (`screen.getByRole('grid' | 'treegrid')`).
  - Focus moves in `requestAnimationFrame`, so assert focus inside `waitFor`.
  - An active filter highlights matches, which splits cell text, so `getByText('Ada')` fails. Find the row by `textContent` instead.
  - A grid is `role="treegrid"` while grouped or with tree data and `role="grid"` otherwise. Locators in e2e must allow both when grouping changes.
- **Playwright:** a locator like `[aria-expanded="false"]` re-resolves after the state changes. Pin rows by `data-row-id` before acting on them.
- **Flaky means broken.** Re-run a new async test three times before calling it green.
- **Every React test has a Vue twin** with the same file name and test name. When porting a test, keep its assertions; change only how it renders and fires events.

## Code conventions

- TypeScript strict, `<script setup lang="ts">` SFCs, Composition API only; composables in place of React hooks (`useX`, same names).
- Same file in the same folder as React (`Foo.tsx` → `Foo.vue`, `useFoo.ts` stays `useFoo.ts`), same Tailwind class strings, same `data-dg-*` attributes, same CSS variables.
- Modules and tests still copied from React (the shared pure ones are in `@gridwise/core`) stay byte-identical except for `@tanstack/react-table` → `@tanstack/vue-table`. List every copied file in `scripts/core-drift.json`: `same`, or `patch` for an intended Vue change (regenerate with `pnpm check:drift --write` and read the patch diff before committing).
- **Events vs props:** notification callbacks are emits with React's exact arguments; `onCellEdit`, `onCellsEdit` and `onCellContextMenu` stay declared function props (awaited / presence-checked), still bindable as `@cell-edit`. Functions that return values stay props.
- **Slots and props:** every React render prop has a slot *and* keeps its render-function prop; a slot wins.
- **Booleans:** every optional boolean prop has an explicit default; tri-state ones (`checkboxSelection`, `manualSorting`, `manualFiltering`) default to `undefined`.
- **Data:** `data`/`columns`/pinned rows are watched one level deep (`deep: 1`); rows are copied raw (`toRaw`) into a `shallowRef`, never `markRaw` (that changes the app's own objects). No deep watchers on row data.
- **Effects:** DOM access only in `onMounted`/post-flush watchers; clean up every listener in `onBeforeUnmount`. Menus and popovers `<Teleport>` into the grid's portal element (`ui.portal`, inside the root, so theme variables apply), as React's portals do.
- Every UI string goes in the locale (`GridLocale` + `en`), never hard-coded. Accessible names use the locale too.
- New behaviour is opt-in, and disabled features render nothing extra.
- Built-in columns use ids starting with `__` or `dg-tree`. Skip them with `isSystemColumn`.
- Comments explain *why*, not *what*. Keep JSDoc on everything in `types.ts` (the docs tables are generated from it).
- Commits: Conventional Commits, `type(scope): imperative lower-case summary`.
- Changesets: `minor` for features, `patch` for fixes. Write them for users.

## How features get built

For anything bigger than a small fix:

1. **Design:** a spec in `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`, approved by the user, including the exact public API.
2. **Plan:** `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`: tasks with files, interfaces, failing tests first, a commit per task, Global Constraints and a Review Focus list.
3. **Build** task by task with TDD. Progress and every judgment call (`Ruling: <what> — <why> — <cost if wrong>`) go in the git-ignored ledger `.superpowers/sdd/<plan>/progress.md`.
4. **Review** the whole branch with a fresh reviewer, fix the Critical/Important findings with a test each, then report the rulings and the deferred minor findings to the user.

## Architecture notes worth knowing

- **Data modes** in `useDataGrid`: client `data`; server `fetchPage` (infinite, `useInfiniteRows`); `dataSource` (React Query adapter); tree data (`useTreeModel`, fed to TanStack via `data` + `getSubRows`); server grouping (`useServerGroups`, also via `data` + `getSubRows`, with `manualGrouping`). Server nodes (`{ __dgServer: 'group' | 'more' }`) are detected with `isServerNode`.
- **A group row** is either TanStack's (`row.getIsGrouped()`) or a server node. Always test with `grid.isGroupRow(row)`, never `getIsGrouped()` alone.
- **Expansion state** is shared by grouping, tree data and master-detail. `autoResetExpanded` is off so new data never collapses what the user opened.
- **Selection** is kept by row id (`useRowSelection`). Group rows stand for their leaf rows (`getRowIdsAt`, `groupLeafIds`).
- **Keyboard** navigation lives in `DataGrid.vue` (`navigate`); configurable shortcuts are in `features/hotkeys/useGridHotkeys.ts`.

## Self-learning

This file is the project's memory. Keep it true:

- **When to add a lesson:** a test failed for a reason you didn't expect, a tool behaved surprisingly, CI broke, or the user corrected you. Add one dated line under Lessons learned: the trap and what to do instead. Do it in the same change as the fix.
- **When the user states a preference or rule** ("always…", "never…", "from now on…"), add it to Rules.
- **Keep it short.** Merge duplicates, delete lessons that no longer apply (for example after a dependency upgrade), and keep each entry to one or two lines. Facts the code or git history already shows don't belong here.
- **Before starting work, skim Lessons learned** for anything that touches the area you're changing.

## Lessons learned

### This repo

- 2026-12-14: `vue-tsc` 3.4 can't run on TypeScript 7 (it needs `typescript/lib/tsc`; Volar wants TS < 7). Packages that run `vue-tsc` pin `typescript ~5.9.3`; don't "upgrade" them to 7.
- 2026-12-14: `h()` can't infer a generic SFC's type parameter from props. In tests use an instantiation expression: `h(DataGrid<Row>, { … })`.
- 2026-12-14: `@playwright/test` must match the Docker image tag exactly (`1.65.2`); a caret range drifts to a version whose browser isn't in the image.
- 2026-12-14: Playwright's `getByRole(…, { name })` matches substrings. Use `exact: true` when the name is the thing under test, or a wrong name still passes.
- 2026-12-14: A filesystem test (reading `dist/`) needs `// @vitest-environment node`: under jsdom `import.meta.url` isn't a `file:` URL.
- 2026-12-14: dnd-kit (`@dnd-kit/vue`) renders a feedback clone of the dragged element and its own `role="status"` live region. Count dragged elements with `not.toHaveCount(0)` and don't locate a grid status by bare role.
- 2026-12-14: `Shift+/` isn't in the `DisplayHotkey` type of `@tanstack/hotkeys` 0.50 (the core under `@tanstack/vue-hotkeys` 0.37) though it works at runtime. Cast it, as React does; don't drop the shortcut.
- 2026-12-14: Measure bundle size with `size-limit` itself, not a hand-rolled Vite bundle (lazy chunks and unreplaced `NODE_ENV` overstate it).
- 2026-12-14: `changeset publish` runs on every push to `master` and publishes any non-private package not yet on npm. `@gridwise/vue` went public with 0.1.0 (pinned by `packageManifest.test.ts`); `docs` and `repro-template` must stay `"private": true`.
- 2026-12-14: `tests/unit/buildOutput.test.ts` skips locally without `dist/` but fails in CI, so CI builds before `pnpm test`. Built types are checked by `typecheck:dist` (`tests/types`, excluded from `tsconfig.json`).
- 2026-12-14: A `watch(…, { immediate: true, flush: 'post' })` still runs its *first* callback during setup, before the DOM exists. For DOM reads on mount use `onMounted`, then watch for changes.
- 2026-12-14: Docs pages fade in (`gw-page-in`); an axe scan mid-fade reports colour-contrast failures. Scan with `page.emulateMedia({ reducedMotion: 'reduce' })`.
- 2026-12-14: React's `rerender` runs effects synchronously inside `act`; Vue watchers run on the next tick. In composable tests, `await rerender(...)` (it returns `nextTick()`) before asserting on what a watcher does, or the assertion sees the old state.
- 2026-12-14: A `deep` watcher calls back every time its getter re-runs, even with the same value. Read the option through its own `computed` (`watch(dataOption, …, { deep: 1 })`), or any options change re-copies every row.
- 2026-12-14: Vue doesn't add `px` to numbers in `:style` (React does). Write `` `${width}px` ``.
- 2026-12-14: vue-tsc can't infer a child SFC's generic from a parent's `TData` value (TanStack types are invariant). Keep inner components non-generic (`useGridUi()` with `RowData`); only `DataGrid.vue` is generic. And never name a prop `aria*`: in a template it is read as the attribute.
- 2026-12-14: `@dnd-kit/vue` reads every function option as a getter (`MaybeRefOrGetter`), so `collisionDetector: closestCenter` gets called with no input and crashes every grid. Pass function-valued options as `() => fn` (`accept`, `collisionDetector`).
- 2026-12-14: dnd-kit's `OptimisticSortingPlugin` (a sortable default) moves DOM nodes during a drag. Vue owns those nodes: keep it out of the plugins and reorder through state on drop.
- 2026-12-14: Never `preventDefault` a checkbox click to keep it controlled: the browser undoes the cancelled toggle *after* Vue's re-render, and Playwright's `check`/`uncheck` fail. Emit, then re-sync `checked` on `nextTick` (`syncChecked`).
- 2026-12-14: A Vue popover mounts a tick after the triggering event; focusing it only in `requestAnimationFrame` lets a key pressed straight away (Playwright's Escape after a right-click) land on the cell. Focus on mount, then again in the frame.
- 2026-12-14: Chrome fires `focusout` on a focused input the virtualizer removes. React's root listener never sees it; a Vue listener on the element does. Ignore focusout during unmount (`onBeforeUnmount` flag), or scrolling commits the editor.
- 2026-12-14: React's `fireEvent.blur` also dispatches `focusout` (React's `onBlur`); Vue's doesn't. A Vue twin of a blur test fires `focusOut`.
- 2026-12-14: A React handler closes over the `rows` of the last render; reading `grid.rows` live in Vue sees a commit's result already. Snapshot what React's closure would hold (post-flush watcher), as the edit move handler does.
- 2026-12-14: `defineProps<T>()` derives runtime prop types from TS: a `BivariantFn` prop compiles to its *return* type (`Promise`, `Boolean`) and a `VNodeChild` prop to `Boolean`, and an unset Boolean prop is `false`. Declare component function props as plain function types and give render props an `undefined` default (`PropRuntimeTypes.test.ts`).
- 2026-12-14: A composable reading its arguments through a getter (`toValue(options)`) rebuilds the whole object per call. Wrap it in a `computed` before any per-row loop: `useRowDrag` called it 80k times per lift and failed React's 400 ms speed twin under load.
- 2026-12-14: Vue runs `immediate` watchers during setup on the server too; React's effects never run there. A first load or storage read in one fetched and read storage during SSR. Skip it with `isServerRendering()` (`core/ssr.ts`), pinned in `tests/ssr`.
- 2026-12-14: `instance.slots` isn't reactive: a `computed` reading `slots.x` never sees a slot added later, and a prop-less functional component never re-renders. Track slot presence in a `shallowRef` refreshed in `onBeforeUpdate`; call slot functions lazily in render.
- 2026-12-14: Hiding storage reads from the server isn't enough: a sync read while *hydrating* renders a different layout (mismatches). Gate browser-only state on `useClientReady()` (hydrating = `vnode.el` already set in setup), pinned in `tests/ssr/hydration.test.ts`.
- 2026-12-14: A local `dist/` hides CI failures: `@gridwise/vue` resolves through the package's exports to `dist`, which CI's typecheck runs before building. CI was red from Phase 3 until this was caught. Map the package names to `src` in each tsconfig (`paths`), and before a release run CI's steps in a fresh clone (`git clone` + `pnpm install`, `REACT_DIR` for drift) and check `gh run list`.
- 2026-12-14: `vue-demi` (pulled in by `@tanstack/vue-pacer`) is denied in `allowBuilds`; its shipped build is already Vue 3. Don't allow its postinstall.
- 2026-12-15: MDX output imports `@mdx-js/vue`, resolved from the *source file's* folder: rendering `packages/datagrid/CHANGELOG.md` in the docs failed to build until `resolve.dedupe: ['@mdx-js/vue']`. Import optional files with `import.meta.glob` (empty when missing), not `import`.
- 2026-12-15: A brand-new package takes about 5 minutes to appear on npm after `changeset publish` reports success; poll the registry before calling a publish failed. Changesets makes a GitHub release only from a CHANGELOG entry, so a publish without changesets gets a tag but no release.
- 2026-12-15: pnpm 12 asks before a dependency installs agent `skills` (`@tanstack/vue-table`, `vue-hotkeys`). They're denied under `permissions` in `pnpm-workspace.yaml`; deny new ones the same way (`pnpm approve '!<pkg>'`).
- 2026-12-15: Anything a grid always renders must not be a named landmark: the docs home page has several grids, and identical "Columns" landmarks fail axe's `landmark-unique` (`site.spec`). The sidebar is `complementary` only while a panel is open.
- 2026-12-15: Visual snapshots allow a 1% pixel diff, so a small new control passes against stale baselines. After a UI change, re-record with `pnpm test:e2e:docker e2e/visual.spec.ts --update-snapshots=all` and look at the images.
- 2026-12-15: A `FunctionalComponent` without a `props` option gets boolean shorthand (`<Chevron back />`) as the attribute's empty string, which is falsy: the pager's back and double chevrons never rendered. Declare `Comp.props = { flag: Boolean }` on any functional component with boolean props.
- 2026-12-15: Vitest 5 keeps a module cache in the root `node_modules/.vitest-cache`, keyed on each file's own text. A new prop in `types.ts` didn't reach `DataGrid.vue`'s compiled runtime props (it arrived as an attr) until the cache was deleted. After changing a type an SFC's props come from, `rm -rf node_modules/.vitest-cache`.
- 2026-12-17: A `computed` that reads every option (`opts()` → `o.value`) returns a new array whenever *any* prop changes, and template props (`:sidebar="{…}"`, arrow functions) are new every render: an app rendering `ref.views.state` looped forever in the browser (jsdom missed it because the probe reduced the array to a number). Derive lists from a narrow `computed` of the one option. And anything the exposed ref returns should be reactive (`ref.canUndo()` wasn't), so apps can wrap it in `computed`.
- 2026-12-21: GitHub Pages serves an SPA's deep links through 404.html with status 404, so Google indexed only the home page. The docs build writes `<slug>.html` per route (`apps/docs/scripts/seo-pages.ts`), which Pages serves at `/<slug>` with 200 (`<slug>/index.html` would 301 to a trailing slash), and the deploy prerenders their content (`pnpm --filter docs prerender`, Docker or CI only). A project site's robots.txt is ignored, so the sitemap is submitted in Search Console.
- 2026-12-21: `createWebHistory` reads the URL when it is created, so a URL rewrite in `main.ts` (the `.html` cleanup) must run before it, or the first page is "Page not found". And `docker run … image sh -c '…' -e X=1` passes `-e` to the command, not Docker: put `-e` before the image name.

### Inherited from react-gridwise (each one is a parity trap)

- 2026-12-10: TanStack keys groups by `` `${value}` ``, so `null` becomes the text `"null"`. Normalise in `getGroupingValue` (blanks → `''`), not in the label.
- 2026-12-10: TanStack's `autoResetExpanded` collapses every row when `data` changes, which closed server groups as soon as their rows loaded. It's now `false` grid-wide.
- 2026-12-10: Server group nodes aren't `getIsGrouped()`. Keyboard handling silently ignored them until it switched to `grid.isGroupRow`.
- 2026-12-10: Export used only visible rows, so collapsed groups exported nothing. When grouped, export a collapsed group's leaf rows.
- 2026-12-10: Typing a prop as `FetchGroups` (`unknown` cursor) rejects a `FetchGroups<number>`. Function props users write with typed cursors need `BivariantFn` (`fetchGroups` and `fetchPage` both use it now).
- 2026-12-10: In Python edit scripts, `open(p,'w').write(open(p).read())` truncates the file before reading it, and wiped `useDataGrid.ts` once. Read first, then write.
- 2026-12-10: Server group path keys are `JSON.stringify(path)`, because joining with a separator made a blank key `''` collide with the top level. Row ids therefore contain quotes: build CSS selectors with `CSS.escape` in code and `JSON.stringify(id)` in Playwright.
- 2026-12-10: Server loading is render-driven: a group's placeholder row (`GroupStatusRow`) fetches when it mounts. Never fetch every opened node in an effect, or "Expand all" downloads the whole server.
- 2026-12-10: Per-row hot paths (checkbox `checkState` runs for every visible row on every render) must be O(1). Use id maps, not `rows.find`.
- 2026-12-10: Export and copy must use "data rows in display order" (`dataRowsInOrder` in `DataGrid.tsx`), never the rendered rows: collapsed groups hide selected rows.
- 2026-12-10: The headless bundle was at 34.56 / 35 kB before server grouping. Check `size` early when adding to `useDataGrid`.
- 2026-12-10: Renamed `@normanaranez/react-datagrid` to `@normanaranez/react-gridwise` (repo `normanaranez/react-gridwise`). The old npm package stops at 0.2.0. `package.json` `repository` must match the GitHub repo, or the provenance check fails when publishing. The docs base path comes from the repo name (`DOCS_BASE` in `docs.yml`).
- 2026-12-11: `pnpm test:e2e:docker` relinks `node_modules` to the container's store (`/work/...`), so a later host `pnpm add` fails with `ERR_PNPM_UNEXPECTED_STORE`. Run `pnpm install --frozen-lockfile` on the host first.
- 2026-12-11: Undo and redo test keys must press Ctrl *or* Meta, not both: TanStack hotkeys match modifiers exactly, so `{ ctrlKey: true, metaKey: true }` fires nothing.
- 2026-12-11: Tree data aggregates read leaf rows through their own reader, so wrapping a column's accessor (the edit overlay) didn't reach parent totals. A wrapper that changes values must hand the tree accessor a leaf reader (`SET_LEAF_READER`).
- 2026-12-11: `ref.expandAll()` opened only tree data until 0.6; it now opens row groups too.
- 2026-12-11: In jsdom, keys and paste fired on the grid have the grid as target; in a real browser the target can be an element inside the cell. Filter grid key/paste listeners by "not an editor or control", never by exact target, and keep an e2e for real paste.
- 2026-12-11: Column filter values are objects (`{ kind: 'text', op: 'equals', value }`); a bare string filters nothing.
- 2026-12-11: `vite preview` answers unknown paths with `index.html` and a 200, so an e2e check that a static file exists must also assert the content type isn't `text/html`.
- 2026-12-11: `@tanstack/react-hotkeys` registers with `afterDelegatedHandlers: true`, so grid shortcuts listen on the **document**. A React `stopPropagation` anywhere above a grid (a detail panel) silences that grid's shortcuts. Ignore keys by checking the target (`run` in `useGridHotkeys`, `isGridTarget`), never by stopping them.
- 2026-12-11: ARIA allows `aria-expanded` on a row only in a `treegrid`, and a row may only contain cells. Detail panels put `aria-expanded` on the expand button and sit in a spanning `gridcell`; axe catches both.
- 2026-12-11: Tests silence `console.log`. For a throwaway probe, write to `process.stderr`.
- 2026-12-11: `sanitizeConfig` stamps `schemaVersion`, so anything comparing configs (`configsEqual`, views' "modified") must ignore it, and a stored config (view, import, storage) must go through `upgradeSchema` *before* it is merged with the current one, or it inherits the current version and skips its migrations.
- 2026-12-11: `closest('[data-dg-detail]')` also finds an *outer* grid's panel around a nested grid. Bound such checks to this grid or row (`rowEl.contains(panel)`).
- 2026-12-11: With `expanded === true` ("Expand all") TanStack's `row.toggleExpanded()` treats every row as open, so it can't open a last-level server group. Toggle group rows with `toggleGroupRow` (`features/grouping/toggleGroup.ts`); server grouping overrides `getIsRowExpanded`.
- 2026-12-11: Undo must decide "row is gone" from the data source, not the row model: rows in closed groups or hidden by a tree filter aren't in the model but still exist (`getSourceRow`).
- 2026-12-11: Every way a config comes in (storage, views, import, `initialConfig`, `setConfig`) runs `upgradeSchema` first, so library migrations must be no-ops on configs already current (pinned in `config.test.ts`).
- 2026-12-11: A `null` cell never matches a number filter that has a value, whatever the op. Test filter behaviour with a row the filter should remove, not a blank one.
- 2026-12-11: TanStack's `row.toggleExpanded` ignores `getIsRowExpanded`. To change a row method, add a feature after `rowExpandingFeature` that wraps the prototype (`serverGroupExpandingFeature`); spread it in after `tableFeatures()`, which rejects unknown keys.
- 2026-12-11: Compare server cursors by value (`sameCursor`), never `Object.is`: servers rebuild object cursors on every response. A test of a would-be infinite request loop must cap its mock's calls and throw, or the worker dies out of memory instead of failing.
- 2026-12-14: Row virtualizer offsets start *below* the in-flow sticky top stack (header + pinned top rows), so `scrollToIndex` aligning to the end needs `scrollPaddingEnd` = top stack + bottom stack, measured (`useStickyStacks`), not row-height multiples (borders). Host Playwright lacks system libs here; only `pnpm test:e2e:docker` runs.
- 2026-12-14: The live region (`Announcer`) renders only when something announces (editable columns, `rowDrag`). A new feature that announces must make sure it's rendered, or its messages vanish silently.
- 2026-12-14: A control inside a cell that handles its own keys (the row-drag grip) must be skipped in `useGridHotkeys`' `run` by target (`[data-dg-drag-handle]`), or Space and the arrows also select rows and move focus.
- 2026-12-14: `page.mouse` works in viewport coordinates: for an example below the fold, `scrollIntoViewIfNeeded` the grid *and* the row before dragging, or the mouse lands on nothing and the test fails with no drag at all.
- 2026-12-14: Moved `@normanaranez/react-gridwise` to `@gridwise/react` (npm org `gridwise`) so `@gridwise/vue` and `@gridwise/svelte` can follow. The old package stops at 1.3.0 (deprecate it with `npm deprecate`). The GitHub repo and docs URL did not change: replace only the package name, never `normanaranez/react-gridwise` in URLs.
- 2026-12-16: Row hover and selected-row highlights never showed on data rows (both repos): the rules painted the row's wrapper, under the regions' opaque `bg-dg-bg`. Cells now paint them (`styles.css`). Check a highlight with a computed-style e2e, not by reading the CSS.
- 2026-12-16: A colour using an undefined variable (`var(--dg-header)`; the token is `--dg-header-bg`) computes to transparent without any error. An e2e for a colour must assert it isn't `rgba(0, 0, 0, 0)`, not only that it differs from a neighbour.
- 2026-12-17: Playwright's `locator.isVisible()` never waits (its `timeout` is ignored), so `master-detail.spec` decided "no nested grid" before the 300 ms orders loaded and failed under load (both repos). Wait for the loading state to end, then count. And anything painted on `bg-dg-header` takes `text-dg-header-text`, never `text-dg-muted` (the sidebar strip was unreadable on dark headers; `sidebar-strip.spec` checks contrast).
- 2026-12-17: Playwright's headless Chromium hides scrollbars (`--hide-scrollbars`), so they take no room and scrollbar-width bugs pass every test. Turn the flag off per file (`test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })`, top level only), as `fit-scrollbars.spec` does. `fitColumns` grids keep `scrollbar-gutter: stable` so the fit can't loop with the scrollbars.
- 2026-12-17: `clientWidth` rounds to whole pixels, sometimes up: at 150% display scale (4K Windows) a 17.33px scrollbar leaves 1857.35px that it calls 1858, and `fitColumns` overflowed by a fraction, which Windows Chrome shows as a scrollbar (headless Linux doesn't). Fit to the floor of a block child's width (`innerWidth`); emulate with `deviceScaleFactor: 1.5` and a `::-webkit-scrollbar` of 17.33px.
- 2026-12-26: A nested grid sits inside the outer grid's scroll element and may reuse its row ids. Look rows up with `ownElement` (`components/ownElement.ts`), never `scrollRef.querySelector('[data-row-id=…]')`.
- 2026-12-26: TanStack Pacer cancels pending calls on unmount. For a write that must not be lost, pass `onUnmount: (d) => d.flush()`.
- Earlier: CI e2e runs in `mcr.microsoft.com/playwright:v1.65.2-noble`; the image has no corepack, so the script installs pnpm with `npm i -g --prefix /tmp/pnpm`. Re-record visual baselines only inside that image.
- Earlier: changesets/action v2 renamed its inputs; npm publish from CI needs a token that can bypass 2FA; GitHub Pages must use "GitHub Actions" as its source (the Jekyll build fails).
- Earlier: `pkill` patterns can match and kill the shell running them. Stop processes by PID.

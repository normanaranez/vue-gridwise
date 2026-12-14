# Phase 1 — Scaffold & Library Spike Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Set up the `vue-gridwise` monorepo the way `react-gridwise` is set up, so that a minimal `<DataGrid>` builds, type-checks, lints, tests, renders in the docs site, passes a Docker e2e smoke test and SSR. Then prove, or disprove, that the official Vue libraries can match React's behaviour before Phase 2 starts.

**Architecture:** A pnpm workspace with `packages/datagrid` (`@gridwise/vue`), `apps/docs` (Vite + Vue Router + MDX), `examples/repro-template` and `e2e/`. Every config file is copied from its React twin in `../react-gridwise` and changed only where Vue requires it. The spike adds permanent **dependency contract tests** (hotkeys, pacer) and a throwaway dnd page. Results and any budget changes go into `docs/DECISIONS.md`.

**Tech Stack:** pnpm 12.28, Node 24, TypeScript 7 (+ TS 5.9 for `vue-tsc` if Gate G1 says so), Vue ^3.5, Vite 8, `@vitejs/plugin-vue`, `@vitejs/plugin-vue-jsx`, Vitest 5 + jsdom + `@testing-library/vue` + `@vue/test-utils`, Tailwind v4, oxlint, size-limit, Playwright 1.65.2 (Docker), Changesets, MDX 3 (`@mdx-js/rollup` + `@mdx-js/vue`), Vue Router 5, shiki.

**Spec:** `docs/superpowers/specs/2026-12-14-vue-port-design.md`

## Global Constraints

- **Never modify anything in `../react-gridwise`.** Read it, copy from it.
- Package `@gridwise/vue`, version `0.1.0`, MIT, `"type": "module"`, `"sideEffects": ["**/*.css"]`, ESM only, peer `vue ^3.5`.
- `repository.url` `git+https://github.com/normanaranez/vue-gridwise.git` (directory `packages/datagrid`). Homepage `https://normanaranez.github.io/vue-gridwise/`. Changesets repo `normanaranez/vue-gridwise`. Funding block copied from React. *(Assumption from the spec.)*
- Use the official Vue package for every dependency. A gap is bridged on top of the package, never by replacing it.
- Vite for everything. No VitePress or Nuxt.
- Tools and versions are those in `../react-gridwise` (root and package `package.json`) unless a Vue swap is named in the spec's Tooling table.
- Default branch `master`. Work on `feat/scaffold`. Conventional Commits. **No Claude attribution** in commits or PRs. **Commit only if the user has said to commit during execution. Otherwise leave the changes staged-ready and list them.**
- Rule 8 from React: after each task run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, and read the output.
- Budgets in Phase 1: `DataGrid (all features)` 125 kB, `Styles` 4 kB. The headless (45 kB) and vue-query entries are created in Phases 3 and 5, not here. **No empty entry points.**

## Review Focus

1. **The docs app resolves the library from source, not from `dist`.** Editing `DataGrid.vue` must hot-reload in `pnpm dev`, through aliases like React's `resolve.alias`. Task 3 test: docs `vite build` succeeds with `packages/datagrid/dist` deleted.
2. **The CSS is scanned from `.vue` files.** If `@source` misses SFCs, the utilities silently vanish from `dist/styles.css`. Task 2 test: the built CSS contains a utility used only in `DataGrid.vue` (`bg-dg-bg`).
3. **SSR-safe from day one:** importing the package in Node with no DOM must not throw. Task 1 test `tests/ssr/ssr.test.ts` → `'has no DOM globals in this environment'` + `renderToString` of `<DataGrid>`.
4. **Generic SFC types survive the build.** `dist/types/DataGrid.vue.d.ts` must keep `TData` inference. Task 2 test: the repro template's `vue-tsc --noEmit` fails on `:get-row-id="(r) => r.missing"` where `r` is typed from `:data`.
5. **Plugin install registers both names without duplicating styles.** `app.use(GridWise)` must register `DataGrid`. It must not import CSS (CSS stays an explicit import). Task 2 test `'plugin registers DataGrid globally'`.

---

### Task 1: Workspace and library package skeleton

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`, `.oxlintrc.json` (only if React has one; otherwise oxlint defaults), `.nvmrc` (if React has one)
- Create: `packages/datagrid/{package.json,vite.config.ts,tsconfig.json,tsconfig.build.json}`
- Create: `packages/datagrid/src/{index.ts,DataGrid.vue,env.d.ts}`
- Create: `packages/datagrid/tests/setup.ts` (copy React's verbatim; it has no React code)
- Test: `packages/datagrid/tests/components/DataGrid.test.ts`, `packages/datagrid/tests/ssr/ssr.test.ts`

**Interfaces:**
- Produces: root scripts `dev`, `build`, `typecheck`, `test`, `lint`, `changeset`, `version-packages`, `release`, `test:e2e`, `test:e2e:docker` with the same commands as React's root `package.json`, with `@gridwise/react` → `@gridwise/vue`.
- Produces: `DataGrid.vue`, `<script setup lang="ts" generic="TData extends RowData">`, props `{ columns: ReadonlyArray<unknown>; data?: ReadonlyArray<TData>; getRowId: (row: TData, index: number) => string; height?: number | string }` (height default `480`). It renders one root `<div class="dg-root" role="grid" :style="{ height }">`. **Scaffold only**: Phase 4's base slice replaces it.
- Produces: `src/index.ts` exporting `DataGrid`.

- [ ] **Step 1:** `git init -b master` in `vue-gridwise/`, then `git checkout -b feat/scaffold`. Copy `.gitignore` from React verbatim (its paths are the same here).
- [ ] **Step 2:** Write the root `package.json`, `pnpm-workspace.yaml` and `tsconfig.base.json` from React's. In the base tsconfig, change `"jsx": "react-jsx"` → `"jsx": "preserve"` and add `"jsxImportSource": "vue"`. In the root devDependencies, add `vue-tsc ^3.4.1`.
- [ ] **Step 3: Gate G1 (TypeScript).** Install, then run `pnpm exec vue-tsc --version` and `pnpm exec vue-tsc -p packages/datagrid/tsconfig.json --noEmit` on the skeleton.
  - **Pass with TS 7:** keep TS 7 only.
  - **Fail:** add `"typescript": "~5.9.3"` to the packages that run `vue-tsc` (as React's docs do with `typescript5`), keep `tsc` 7 for `.ts`-only checks, and record the reason in `docs/DECISIONS.md` under "G1".
- [ ] **Step 4: Write the failing tests**

`tests/components/DataGrid.test.ts`:
```ts
import { render } from '@testing-library/vue';
import { DataGrid } from '../../src';
test('renders the grid root with the default height', () => {
  const { container } = render(DataGrid, { props: { columns: [], data: [], getRowId: (_r: unknown, i: number) => String(i) } });
  const root = container.querySelector('.dg-root') as HTMLElement;
  expect(root).toHaveAttribute('role', 'grid');
  expect(root.style.height).toBe('480px');
});
```
`tests/ssr/ssr.test.ts` starts with `// @vitest-environment node`. Test `'has no DOM globals in this environment'` asserts `typeof window === 'undefined' && typeof document === 'undefined'`. Test `'renders a client-data grid'` asserts `await renderToString(h(DataGrid, {…}))` contains `class="dg-root"`.

- [ ] **Step 5:** Run `pnpm --filter @gridwise/vue exec vitest run`. Expected: FAIL (`DataGrid` not found).
- [ ] **Step 6:** Write `packages/datagrid/package.json` from React's, with these changes:
  - name, description ("AG Grid-style data grid for Vue built on TanStack Table, Virtual and Tailwind CSS")
  - keywords: swap `react*` for `vue`, `vue3`, `vue-data-grid`
  - repository, homepage, bugs
  - `peerDependencies` `{ "vue": "^3.5.0" }`
  - `dependencies`: none yet; added by the tasks that use them
  - devDependencies swapped per the spec's Tooling table
  - `exports` only `"."`, `"./styles.css"`, `"./package.json"` for now
  
  Write `vite.config.ts` from React's with `vue()` + `vueJsx()` replacing `react()`, the lib entry `{ index: 'src/index.ts' }`, the same `external`/`preserveModules`, and `test.include: ['tests/**/*.test.ts']`. Write `tsconfig.json`/`tsconfig.build.json` from React's, with `include` adding `src/**/*.vue`. Then write `DataGrid.vue` and `index.ts` per Interfaces.
- [ ] **Step 7:** Run `pnpm --filter @gridwise/vue exec vitest run`. Expected: 3 passed.
- [ ] **Step 8:** Run `pnpm lint && pnpm typecheck && pnpm test`. Expected: all green, no warnings.
- [ ] **Step 9: Commit** *(only if told to commit)*: `chore: monorepo setup with library package`.

---

### Task 2: Library build, styles, size budgets and plugin

**Files:**
- Create: `packages/datagrid/src/styles.css` (copy React's verbatim; change only the header comment and `@source './';`, which already covers `.vue`), `packages/datagrid/src/plugin.ts`, `packages/datagrid/.size-limit.json`
- Modify: `packages/datagrid/src/index.ts`, `packages/datagrid/package.json` (`build`, `size`, `prepack` scripts like React's; `build` uses `vue-tsc -p tsconfig.build.json` instead of `tsc`)
- Test: `packages/datagrid/tests/unit/plugin.test.ts`, `packages/datagrid/tests/unit/buildOutput.test.ts`

**Interfaces:**
- Consumes: `DataGrid` (Task 1).
- Produces: `src/plugin.ts`: `const GridWise: Plugin = { install(app) { app.component('DataGrid', DataGrid) } }`. The default export of `index.ts` is `GridWise`. `DataGridThemeProvider` is registered later, in the Theming slice of Phase 4, when it exists.
- Produces: `declare module 'vue' { interface GlobalComponents { DataGrid: typeof DataGrid } }` in `index.ts`.
- Produces: `dist/index.js`, `dist/types/index.d.ts`, `dist/styles.css`.

- [ ] **Step 1: Write the failing tests.**
  - `plugin.test.ts`, test `'plugin registers DataGrid globally'`: `createApp({}).use(GridWise)._context.components.DataGrid === DataGrid`.
  - `buildOutput.test.ts` is skipped unless `dist/` exists (`describe.skipIf(!existsSync(dist))`). Test `'styles include utilities used only in SFCs'`: `dist/styles.css` contains `.bg-dg-bg` and `.dg-root`. Test `'types keep the generic component'`: `dist/types/DataGrid.vue.d.ts` contains `TData`.
- [ ] **Step 2:** Run the tests. Expected: the plugin test FAILs. The build-output tests are skipped.
- [ ] **Step 3:** Implement `plugin.ts` and the `index.ts` exports. Give `DataGrid.vue`'s root the utility `bg-dg-bg`, the class React's root uses.
- [ ] **Step 4:** Copy React's `.size-limit.json` with only the "DataGrid (all features)" and "Styles" entries, `ignore: ["vue"]`.
- [ ] **Step 5:** Run `pnpm --filter @gridwise/vue build && pnpm --filter @gridwise/vue exec vitest run && pnpm --filter @gridwise/vue size`. Expected: build OK, all tests pass (the build-output tests now run), size under the budgets.
- [ ] **Step 6:** Run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: green.
- [ ] **Step 7: Commit** *(if told)*: `feat(datagrid): library build, styles, size budgets and plugin install`.

---

### Task 3: Docs site shell (Vite + Vue Router + MDX)

**Files:**
- Create: `apps/docs/{package.json,index.html,vite.config.ts,tsconfig.json,tsconfig.app.json,tsconfig.node.json}`
- Create: `apps/docs/src/{main.ts,App.vue,nav.ts,index.css,env.d.ts}`, `apps/docs/src/components/{DocLayout.vue,Example.vue,mdxComponents.ts}`, `apps/docs/src/pages/index.mdx`, `apps/docs/src/examples/BasicGrid.vue`
- Copy as-is: `apps/docs/public/**` (logos, favicon), `apps/docs/src/brand/**` if it has no React code

**Interfaces:**
- Consumes: `@gridwise/vue` through source aliases.
- Produces:
  - `nav.ts` exports `allPages: { slug: string; title: string; section: string }[]`, the same shape as React's `nav.ts`. Phase 1 has only the `''` (home) page.
  - `Example.vue` takes the prop `name: string` and lazy-loads `./examples/${name}.vue` through `import.meta.glob`. MDX uses it as `<Example name="BasicGrid" />`, the same as React.
  - `__LIB_VERSION__` is defined the same way as React's.

- [ ] **Step 1:** Write `apps/docs/package.json` from React's:
  - Scripts `dev`, `build`, `typecheck`, `lint`, `preview` the same, with `tsc -b` → `vue-tsc -b`.
  - **Drop the `api` script until Phase 6.**
  - Dependencies swapped: `react*` → `vue`, `vue-router ^5.7.1`, `@gridwise/vue workspace:*`, `@mdx-js/vue ^3.1.1`; fonts and shiki unchanged.
  - Dev dependencies swapped: `@vitejs/plugin-react` → `@vitejs/plugin-vue` + `@vitejs/plugin-vue-jsx`.
- [ ] **Step 2:** Write `vite.config.ts` from React's.
  - The MDX plugin options keep `remarkGfm`, `rehypeSlug` and `rehypeShiki`, and add `jsxImportSource: 'vue'`, `providerImportSource: '@mdx-js/vue'`.
  - Plugins: `vue()`, then `vueJsx({ include: /\.(mdx|[jt]sx)$/ })`, then `tailwindcss()`.
  - Aliases `^@gridwise\/vue$` → `lib('index.ts')` and `^@gridwise\/vue\/styles\.css$` → `lib('styles.css')`.
- [ ] **Step 3:** Write `main.ts`: `createApp(App).use(router)`. The router is created with `createWebHistory(import.meta.env.BASE_URL)` and routes built from `allPages` + `import.meta.glob('./pages/**/*.mdx')`, plus a catch-all "Page not found." route. It imports the fonts, `@gridwise/vue/styles.css` and `./index.css` in React's order. `DocLayout.vue` is a minimal header (GridWise logo + version) and a `<RouterView />`. The full site design comes in Phase 6.
- [ ] **Step 4:** Write `pages/index.mdx` with a heading "GridWise for Vue" and `<Example name="BasicGrid" />`. `BasicGrid.vue` renders `<DataGrid :columns="[]" :data="[]" :get-row-id="(r, i) => String(i)" aria-label="Basic grid" />`. Phase 4 ports React's real `BasicGrid`.
- [ ] **Step 5:** Run `rm -rf packages/datagrid/dist && pnpm --filter docs build`. Expected: build succeeds without the library's `dist` (Review Focus 1).
- [ ] **Step 6:** Run `pnpm dev`, open `http://localhost:5173`, and check that the page shows a `.dg-root` element. Edit the root class in `DataGrid.vue` and check that it hot-reloads. Revert the edit.
- [ ] **Step 7:** Run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: green.
- [ ] **Step 8: Commit** *(if told)*: `feat(docs): docs shell with vue router and mdx pipeline`.

---

### Task 4: E2E harness in Docker

**Files:**
- Create: `playwright.config.ts` (copy React's verbatim), `e2e/helpers.ts` (copy the helpers that touch no React; leave out the others until a later spec needs them), `e2e/grid.spec.ts`
- Modify: root `package.json` devDependencies: `@playwright/test ^1.65.2`, `@axe-core/playwright`, `axe-core` (the same versions as React)

**Interfaces:**
- Consumes: the docs site (Task 3).
- Produces: `pnpm test:e2e:docker` working the same as React's (`mcr.microsoft.com/playwright:v1.65.2-noble`).

- [ ] **Step 1: Write the failing test.** `e2e/grid.spec.ts`, test `'the home page renders a grid'`: `await page.goto('/')`; `await expect(page.getByRole('grid', { name: 'Basic grid' })).toBeVisible()`. In the same file, test `'the home page has no axe violations'` uses `AxeBuilder` like React's `a11y.spec.ts`.
- [ ] **Step 2:** Temporarily rename the aria-label in `BasicGrid.vue`, then run `pnpm test:e2e:docker e2e/grid.spec.ts`. Expected: FAIL (grid not found). Restore the label.
- [ ] **Step 3:** Run `pnpm install --frozen-lockfile` on the host (React lesson 2026-12-11), then `pnpm test:e2e:docker e2e/grid.spec.ts`. Expected: 2 passed.
- [ ] **Step 4: Commit** *(if told)*: `test: e2e harness in the playwright docker image`.

---

### Task 5: Repro template

**Files:**
- Create: `examples/repro-template/{package.json,index.html,vite.config.ts,tsconfig.json,README.md}`, `examples/repro-template/src/{main.ts,App.vue}`

**Interfaces:**
- Consumes: built `@gridwise/vue` (`workspace:*`), via both named import and `app.use(GridWise)`.

- [ ] **Step 1:** Port React's repro template. Use the same README text with React → Vue, `package.json` with `vue`, `@vitejs/plugin-vue`, `vue-tsc`, and `build: "vue-tsc --noEmit && vite build"`. `main.ts` does `createApp(App).use(GridWise)` and imports `@gridwise/vue/styles.css`. `App.vue` uses a named `import { DataGrid }` with typed rows `{ id: number; name: string }`.
- [ ] **Step 2: Type test (Review Focus 4).** Add to `App.vue` temporarily: `:get-row-id="(r) => r.missing"`. Run `pnpm --filter @gridwise/vue build && pnpm --filter repro-template exec vue-tsc --noEmit`. Expected: FAIL with "Property 'missing' does not exist". Remove the line and re-run. Expected: PASS.
- [ ] **Step 3:** Run `pnpm --filter repro-template build`. Expected: success.
- [ ] **Step 4: Commit** *(if told)*: `chore: repro template`.

---

### Task 6: CI, release tooling, community files and CLAUDE.md

**Files:**
- Create from React with names swapped (`@gridwise/react`→`@gridwise/vue`, `react-gridwise`→`vue-gridwise` **only in package names, repo slug and URLs that point at this repo**; links to the React docs stay):
  - `.github/workflows/{ci.yml,docs.yml,release.yml,labels.yml,needs-repro.yml}`
  - `.github/{ISSUE_TEMPLATE/*,PULL_REQUEST_TEMPLATE.md,FUNDING.yml,labels.yml}`
  - `.changeset/{config.json,README.md}`
  - `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `LICENSE` (same holder and year), `README.md` (Phase 1 version: title, one-paragraph description, status "pre-release, in development", install/quick start marked as coming)
- Create: `CLAUDE.md`
- Create: `docs/DECISIONS.md` (started here, filled by Task 7)
- Modify: `packages/datagrid/package.json` `prepack` (`cp ../../LICENSE ../../README.md .`)

**Interfaces:**
- `ci.yml` runs the same steps as React's, minus `bench` (Phase 7), with `size` for `@gridwise/vue` and `pnpm --filter repro-template exec vue-tsc --noEmit`.

- [ ] **Step 1:** Copy and adapt the files above.
- [ ] **Step 2:** Write `CLAUDE.md` with React's sections in React's order, adapted to Vue:
  - **The project:** the table of paths for this repo, plus naming: product GridWise, package `@gridwise/vue`, component `<DataGrid>`.
  - **Rules:** React's 8 rules verbatim, plus: 9. never modify `../react-gridwise`; 10. official Vue packages only, bridge gaps on top; 11. Vite only; 12. parity: every change keeps `docs/FEATURE_PARITY.md` true, and a behaviour change React doesn't have needs a DECISIONS entry.
  - **Commands:** Vue names.
  - **Testing standards:** React's, with Testing Library Vue.
  - **Code conventions:** `<script setup lang="ts">`, composables, the emit-vs-prop rule, the slot-plus-prop rule, tri-state boolean defaults, the `deep: 1` data rule.
  - **How features get built:** verbatim.
  - **Architecture notes:** React's.
  - **Self-learning:** verbatim.
  - **Lessons learned:** React's entries copied under the heading "Inherited from react-gridwise (each is a parity trap)", plus a new "This repo" list.
- [ ] **Step 3:** Run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: green. Check workflow YAML with `pnpm dlx @action-validator/cli .github/workflows/*.yml` if it's available. Otherwise review the diff against React's files.
- [ ] **Step 4: Commit** *(if told)*: `chore: ci, release tooling, community files and claude.md`.

---

### Task 7: Library spike: go/no-go gates

**Files:**
- Create: `packages/datagrid/tests/contracts/hotkeys.test.ts`, `packages/datagrid/tests/contracts/pacer.test.ts` (permanent: they guard dependency upgrades)
- Create (throwaway, deleted in Step 9): `apps/docs/src/pages/__spike-dnd.mdx`, `apps/docs/src/spike/SpikeDnd.vue`, `e2e/spike-dnd.spec.ts`, `packages/datagrid/bench/deps-size.ts`
- Modify: `packages/datagrid/package.json` dependencies, added at exact spec versions: `@tanstack/vue-table ^9.3.1`, `@tanstack/vue-virtual`, `@tanstack/vue-hotkeys`, `@tanstack/vue-pacer`, `@dnd-kit/vue` **pinned exactly** (`0.5.4`), `@dnd-kit/abstract` (same exact version), `write-excel-file ^4.1.10`
- Modify: `docs/DECISIONS.md`

**Interfaces:**
- Produces: a DECISIONS.md section "Phase 1 spike (2026-12-xx)" with gates G1–G5, each **GO** or **NO-GO**, with evidence (test names, numbers).

- [ ] **Step 1: G2, hotkeys contract tests.** In `hotkeys.test.ts`, each test mounts a component calling `useHotkeys` from `@tanstack/vue-hotkeys`:
  - `'registers on the document so keys from inside the grid reach it'`: a keydown dispatched on a child element with `bubbles: true` fires the handler.
  - `'matches modifiers exactly'`: `Mod+Z` fires for `{ ctrlKey: true, key: 'z' }` (non-mac platform) and does **not** fire for `{ ctrlKey: true, metaKey: true, key: 'z' }`.
  - `'the handler sees the event target'`: the handler's event has `target` equal to the dispatching element (needed for `isGridTarget` filtering).
  - `'stops listening after unmount'`: the handler is not called after `unmount()`.
  - `'formats bindings for display like the React package'`: `formatForDisplay('Mod+Shift+Z', { platform: 'mac' })` and the non-mac result equal the strings React's `useFormatForDisplay` produces. Get the expected strings by running the same call against `@tanstack/hotkeys` from React's `node_modules` (`../react-gridwise/node_modules`, read-only) and hard-code them in the test.
- [ ] **Step 2: G3, pacer contract tests.** In `pacer.test.ts`, with fake timers:
  - `'debouncer calls once with the latest args after the wait'`: `useDebouncer(fn, { wait: 300 })`; `maybeExecute('a')`, then `maybeExecute('b')` 100 ms later; at 399 ms `fn` hasn't been called; at 400 ms `fn` has been called once with `'b'`.
  - `'throttler runs leading and trailing like useThrottledCallback'`: compare against React's `useThrottledCallback` defaults. Read React's call sites (`VirtualBody.tsx`, `useDataGrid.ts`) for the `wait` and options in use, and assert the same call timeline.
  - `'pending calls are cancelled on unmount'`: unmount, advance the timers, `fn` not called. If the adapter doesn't cancel on its own, the test documents the `onBeforeUnmount(() => d.cancel())` bridge, and G3 is still **GO**.
- [ ] **Step 3:** Run `pnpm --filter @gridwise/vue exec vitest run tests/contracts`. Record the pass/fail for each test in DECISIONS. A failure that a thin wrapper fixes is **GO with bridge**: write the bridge signature into DECISIONS for Phase 3. A failure that can't be bridged is **NO-GO**.
- [ ] **Step 4: G4, dnd page.** `SpikeDnd.vue` renders three header-like buttons (`A`, `B`, `C`) in a `DragDropProvider` with `useSortable` each. It uses `PointerSensor` with an activation distance of 6 px, `KeyboardSensor`, and the modifier `RestrictToHorizontalAxis` from `@dnd-kit/abstract/modifiers`. The order is shown in a `<output aria-label="Order">`. Route: `/__spike-dnd`.
- [ ] **Step 5: G4 e2e.** In `e2e/spike-dnd.spec.ts`:
  - `'pointer drag reorders after 6px'`: a 4 px move doesn't start a drag; dragging `A` past `C` gives `B,C,A`.
  - `'keyboard reorders'`: focus `A`, Space, ArrowRight ×2, Space gives `B,C,A`.
  - `'vertical movement is ignored'`: dragging `A` straight down keeps `A,B,C`.
  
  Run `pnpm test:e2e:docker e2e/spike-dnd.spec.ts`.
- [ ] **Step 6: G5, size.** `bench/deps-size.ts` is an entry that imports and uses one export each from the six Vue dependencies. Measure it with `pnpm dlx size-limit` (or esbuild `--bundle --minify` + gzip). Measure the React equivalent the same way from `../react-gridwise/node_modules`, read-only, with output written to the scratch directory. Record both numbers. If Vue's deps are heavier, compute the budget raise per the spec's rule (measured difference, rounded up to the next whole kB, plus 1 kB) and write the new budgets into DECISIONS. Change `.size-limit.json` only in the Phase that hits the budget.
- [ ] **Step 7: G1 recap.** Copy the Task 1 Step 3 outcome into the spike section.
- [ ] **Step 8: Gate.** If any gate is **NO-GO**, stop. Report to the user with the evidence and a proposed alternative, as the spec requires. Don't start Phase 2.
- [ ] **Step 9:** Delete the throwaway files (`__spike-dnd.mdx`, `spike/`, `spike-dnd.spec.ts`, `bench/deps-size.ts`). Keep the `@dnd-kit/*` dependency only if G4 is GO. Keep `@tanstack/vue-hotkeys` and `@tanstack/vue-pacer`, which the contract tests import. Remove the other new dependencies until the phase that imports them, since dependencies are added by the task that uses them. Their verified versions stay recorded in DECISIONS.
- [ ] **Step 10:** Run `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm --filter @gridwise/vue size && pnpm test:e2e:docker`. Expected: green.
- [ ] **Step 11:** Update `docs/FEATURE_PARITY.md`: §1.1 plugin row → ☑, §6 stylesheet row → ◐ (pipeline done, rules come with components).
- [ ] **Step 12: Commit** *(if told)*: `test: dependency contract tests and phase 1 spike results`.

---

## After Phase 1

Report to the user: the files created, gates G1–G5 with GO/NO-GO, any budget change, and the full output of the definition-of-done commands. The next plan is **Phase 2 — Core** (copy pure modules + ~400 unit tests + `scripts/check-core-drift.mjs`). Write it only after Phase 1 is reported green.

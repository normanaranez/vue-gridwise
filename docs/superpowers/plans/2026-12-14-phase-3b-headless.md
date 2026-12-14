# Phase 3b: Grid Composables and the Headless Entry — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish spec Phase 3: port the remaining internal hooks (`useTreeData`, `useServerGroups`, `useCellEditing`, the locale provider), then `useDataGrid`, the `@gridwise/vue/headless` entry and the `Headless` example, so a Vue app can run the whole grid logic without markup.

**Architecture:** Same hook → composable rules as Phase 3a (options are `MaybeRefOrGetter`, read when used; `useState` → `shallowRef`; `useMemo` → `computed`; `useRef` → `let`; effects → watchers with `onCleanup`; results are objects of getters). `useDataGrid` builds the TanStack table with `useTable` and pushes every option change with `table.setOptions` in a **sync** watcher, so `grid.rows`, `grid.config` and friends are current right after an action, as React's `act` makes them (pinned by `tests/contracts/table.test.ts`). The instance is a `shallowReactive` object of getters with React's member names.

**Tech Stack:** Vue 3.5, `@tanstack/vue-table` 9.3, `@tanstack/vue-pacer` 0.2, Vitest + `tests/renderHook.ts`.

**Spec:** `docs/superpowers/specs/2026-12-14-vue-port-design.md` (sections `useDataGrid` (headless), Data reactivity, Testing; Order of work step 3).

## Global Constraints

- Never modify `../react-gridwise`. Copied pure files stay byte-identical except `@tanstack/react-table` → `@tanstack/vue-table`; every copied or ported file is listed in `scripts/core-drift.json` (`same` or `patch`).
- `useDataGrid(options: MaybeRefOrGetter<UseDataGridOptions<TData>>): DataGridInstance<TData>`; `UseDataGridOptions` keeps React's shape (spec).
- `data`, `columns` and pinned rows are watched with `deep: 1`; rows are copied into a `shallowRef` (raw, `markRaw`) before TanStack sees them; a field change inside a row is not picked up (spec, Data reactivity).
- Every React test has a Vue twin with the same file and test names. Allowed test changes: imports; getter options; `ref` for closure state; `await rerender(...)`; JSX → `h()`. Tests that need `<DataGrid>` wait for Phase 4 and are recorded as a patch.
- Bundle budgets: headless 45 kB, all features 125 kB.

## Review Focus

1. Options passed as a getter that rebuilds an inline object on every parent render (`treeData: { getDataPath }`): the tree, column model and table must not rebuild on unrelated changes.
2. In-place data mutation (`rows.value.push(x)`) updates `grid.rows`; `row.price = 5` does not (spec contract).
3. Server requests on a query change: one first-page request, the in-flight one aborted, late responses ignored (infinite rows, server groups, pagination together).
4. Undo/redo across edits and layout on one timeline (`grid.history`), including `canUndo` being reactive.
5. Unmount: no request, debounced write or timer survives the component.

---

### Task 1: Locale provider and small modules

**Files:** `src/features/i18n/LocaleProvider.ts` (`mergeLocale`, `LocaleProvider` component, `provideLocale`/`useLocale` via an `InjectionKey`), `src/features/grouping/groupSelection.ts` (same), `src/features/editing/editHistory.ts` (same), `src/components/Icons.ts` (React's 20 icons as functional components, same paths), `src/components/GridContext.ts` (`GridUiContextValue` with the members that exist now; Phase 4 completes it). `tests/unit/misc.test.ts` gets its `mergeLocale` block back (→ `same`).

- [ ] RED: restore the block; GREEN: port; manifest.

### Task 2: Tree data

**Files:** `src/features/tree/useTreeData.ts` (`useTreeColumns`, `useTreeModel`, `TreeState`), `src/features/tree/treeColumns.ts` (`wrapColumnsForTree`, `createTreeColumn`, `TreeCell` rendered with `h()`, injecting the grid UI context). Test: Vue-only `tests/unit/useTreeData.test.ts` — ids per node and filler, default-expanded rows opened once, client filtering keeps ancestors, a new inline `treeData` object with the same functions doesn't rebuild the model.

### Task 3: Server grouping

**Files:** `src/features/grouping/useServerGroups.ts`. Test: Vue-only `tests/unit/useServerGroups.test.ts` — top level loads on enable, a query change aborts and reloads, `loadMore` appends a level, at most `MAX_IN_FLIGHT` requests, disabled returns null and stops queued requests, unmount aborts.

### Task 4: Cell editing

**Files:** `src/features/editing/useCellEditing.ts` (history wrapped so `canUndo`/`canRedo` are reactive). Test: Vue-only `tests/unit/useCellEditing.test.ts` — start/setDraft/commit calls `onCellEdit` and writes the overlay, an invalid draft shows the error, a rejected save rolls back and shows the message, undo/redo replay, row mode commits every cell, the active row disappearing closes the editor.

### Task 5: `useDataGrid` and the headless entry

**Files:** `src/core/useDataGrid.ts`, `src/headless.ts`, `src/publicTypes.ts`, index exports (`useDataGrid`, `mergeLocale`, public types), `package.json` export `./headless` (already declared in Phase 1: verify), size budget entry. Tests: twins `tests/components/HeadlessHistory.test.ts` (the `ref` block waits for Phase 4: patch), `tests/unit/selectionPerf.test.ts`, `tests/unit/publicSurface.test.ts` (main-entry list without the Phase 4 `DataGridThemeProvider`: patch); Vue-only `tests/unit/useDataGrid.test.ts` — options as getter/ref/reactive, data push updates rows, a field change doesn't, sorting/filter actions update `rows` synchronously, pagination, tree and server-grouping smoke, unmount aborts.

### Task 6: Headless example

**Files:** `apps/docs/src/examples/Headless.vue` (React's `Headless.tsx` as a Vue SFC). Registered so the docs page can embed it in Phase 6; an e2e smoke check is added with the page.

## Phase 3 definition of done

`pnpm lint && pnpm typecheck && pnpm build && CI=true pnpm test && pnpm check:drift && pnpm --filter @gridwise/vue size && pnpm --filter @gridwise/vue typecheck:dist`, then a fresh whole-phase review, FEATURE_PARITY rows updated, commit, push, tag `v0.1.0-alpha.3`, GitHub pre-release.

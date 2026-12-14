# Phase 3a: Self-contained Composables Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port React's self-contained hooks to Vue composables, with React's hook tests, and finish the pure modules whose tests needed them.

**Architecture:** Each React hook becomes a composable with the same name, file and return members.
- **Options:** `MaybeRefOrGetter<Options>`, read through `toValue` inside `computed`s and handlers, never destructured once at setup.
- **State:** `useState` → `ref`/`shallowRef`, `useMemo` → `computed`, `useRef` → a plain `let` (no re-render to survive), `useEffect` → `onMounted`/`watch`, cleanup in `onBeforeUnmount`.
- **Return value:** an object of getters over that state, so `result.current.config` stays live after changes, like React's value after a re-render.
- **Callbacks:** `onChange` callbacks fire synchronously inside the action, as in React.
- **Tests:** a Vue `renderHook`/`act`/`waitFor` helper with React Testing Library's shape keeps the test bodies; the drift patches record the per-call change of passing options as a getter.

**Tech Stack:** Vue 3.5, `@vue/test-utils` (mount), `@tanstack/vue-pacer` (`useDebouncer` + `maybeExecute`), Vitest fake timers.

**Spec:** `docs/superpowers/specs/2026-12-14-vue-port-design.md` (Order of work §3, `useDataGrid`, Data reactivity, Official-library gaps)

## Global Constraints

- Never modify `../react-gridwise`.
- Same file, folder and exported names as React. Every copied file goes in `scripts/core-drift.json`, and `pnpm check:drift` stays green.
- A React test keeps its name and assertions. Allowed changes:
  - imports;
  - `renderHook((p) => useX({...}))` → `renderHook((p) => useX(() => ({...})))`;
  - a closure variable that React's bare `rerender()` re-reads becomes a `ref`;
  - `act` and `waitFor` from `tests/renderHook.ts`.
- Debounce and throttle use `@tanstack/vue-pacer` with React's wait times and cancel on unmount (contract test G3). Never use the core package or a hand-written timer.
- Definition of done per task: `pnpm lint && pnpm typecheck && pnpm test && pnpm check:drift`.

## Review Focus

1. **Stale reads:** a composable member that is a plain value captured at setup, not a getter, goes stale after the first change. Each test reads after an action.
2. **Options changing after setup:** controlled `config`, `storage`, `fetchPage` and `query` must be read when used, not when set up.
3. **Unmount:** pending debounced persists and in-flight fetches must not run after unmount.
4. **Async storage adapters:** `hydrated` flips only after the promise settles. A rejected promise still hydrates.
5. **Out-of-order fetch responses** (`useInfiniteRows`): a stale page must not overwrite a newer query's rows.

---

### Task 1: Test helper and `useRowSelection`

**Files:** `tests/renderHook.ts`, `tests/unit/renderHook.test.ts` (new), `src/features/selection/useRowSelection.ts` (the composable added; the patch shrinks to the Vue changes), `tests/unit/selection.test.ts` (restore the `useRowSelection` block).

**Interfaces:** Produces the helpers below, used by every later hook test:
- `renderHook<P, R>(cb: (props: P) => R, opts?: { initialProps?: P }): { result: { readonly current: R }, rerender(props?: P): void, unmount(): void }`. `props` is a `shallowReactive` object, and `rerender(next)` replaces its keys.
- `act(fn: () => unknown): void` runs `fn`. If `fn` returns a promise, it returns a promise that resolves after the promise and a `nextTick`.
- `waitFor` is re-exported from `@testing-library/vue`.

- [ ] Write `renderHook.test.ts`:
  - `result.current` reflects a ref the composable returns as a getter, after `act`.
  - `rerender({ n: 2 })` reaches a getter option.
  - `unmount` runs `onBeforeUnmount`.
- [ ] RED (helper missing). Implement, then GREEN.
- [ ] Restore the `useRowSelection` describe block (RED: no export). Port the composable (GREEN). Regenerate the patches.

### Task 2: `storageAdapters` and `useGridConfig`

**Files:** `src/features/persistence/{storageAdapters,useGridConfig}.ts`, twin `tests/unit/useGridConfig.test.ts`. The index exports the four storage adapters.

- [ ] Copy the test with the allowed changes (RED). Copy `storageAdapters` (same). Port `useGridConfig`: debounced persist via `useDebouncer`; the storage read in `onMounted` with the `cancelled` guard; `hydrated` as a ref. GREEN. Add to the manifest.

### Task 3: `useViews`

**Files:** `src/features/persistence/views.ts` (pure functions the same, `useViews` ported), twin `tests/unit/views.test.ts`.

- [ ] RED, then port, then GREEN, then manifest, as in Task 2.

### Task 4: `useInfiniteRows`

**Files:** `src/features/infinite/useInfiniteRows.ts`, twin `tests/unit/useInfiniteRows.test.ts`.

- [ ] RED, then port, then GREEN, then manifest. Watch the query by value (`stableStringify`), as React's effect dependency does. Keep the request-id guard for out-of-order responses.

### Task 5: Cell range, clipboard and hotkey helpers

**Files:**
- `src/features/range/{useCellRange,clipboard}.ts` (both pure) and twin `tests/unit/clipboard.test.ts`.
- `src/features/hotkeys/useGridHotkeys.ts`: `defaultHotkeys`, `resolveHotkeys` and the key types. The DOM-bound `useGridHotkeys` composable arrives with the base grid (Phase 4), recorded as a patch.
- Twin `tests/unit/editingSurface.test.ts`.
- `misc.test.ts` gets its `resolveHotkeys` block back.
- The index exports `defaultHotkeys`.

- [ ] RED, then copy, then GREEN, then manifest. Then the 3a definition of done: `pnpm lint && pnpm typecheck && pnpm build && CI=true pnpm test && pnpm check:drift && pnpm --filter @gridwise/vue size && pnpm --filter @gridwise/vue typecheck:dist`.

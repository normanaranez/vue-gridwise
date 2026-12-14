# GridWise for Vue (`@gridwise/vue`) — design

## Intent

`@gridwise/react` 1.3.1 is a stable, AG Grid-style data grid. The npm org `gridwise` was created so the same grid can ship for other frameworks (`@gridwise/vue`, later `@gridwise/svelte`). This project builds **`@gridwise/vue`**: the same grid for Vue 3. It has every feature, option, event, behaviour, style, string and type of the React package, written as idiomatic Vue.

The Vue repo is built and run **the way `react-gridwise` was**: the same monorepo shape, tools, process, rules and order of work. Where the original port prompt and the React repo's conventions disagree, the React repo wins (user, 2026-12-14).

Success means a Vue developer gets exactly what a React developer gets. That covers the same props (in Vue form), the same behaviour with the same edge cases, the same look (identical CSS), the same docs and examples, and the same quality bar: tests, e2e, accessibility scans, size budgets and SSR.

## Goals

1. **Full parity** with `@gridwise/react` 1.3.1, tracked row by row in `docs/FEATURE_PARITY.md`.
2. **Idiomatic Vue 3.** `<script setup lang="ts">` SFCs, composables, `provide`/`inject`, emits, slots, `v-model`, `defineExpose`, and full Volar autocomplete.
3. **The same repo and process as React**, so maintaining both feels like one project.
4. **Official Vue libraries only.** Each React dependency is replaced by its official Vue package. An alternative is used only when no official one exists (user, 2026-12-14).
5. **Vite everywhere**: library build, docs site, repro template (user, 2026-12-14).

## Non-goals

- New features React doesn't have. The one exception is Vue-only plumbing that's needed to be idiomatic: plugin install, `GlobalComponents` typing, slots alongside render props, and `v-model:config`.
- Vue 2, Nuxt-specific modules, Options API support.
- A shared `@gridwise/core` package. That would require changing the React repo, which is read-only for this project. It can be a later project.
- Changing anything in `react-gridwise`.

## Anti-goals (a failure even if it "works")

- Behaviour that silently differs from React: other defaults, other event order or payloads, other keyboard handling, other ARIA.
- CSS that drifts from React's, which would break themes and presets shared across both.
- Deep reactivity on large row arrays that makes the 10k-row live demo slower than React's (60 fps, 12k cell updates/s).
- Stubs, `TODO`s, or a feature marked done without its ported tests.

## Constraints

- **Read-only React source** (`../react-gridwise`).
- **Repo conventions** copied from `react-gridwise/CLAUDE.md`. They become this repo's `CLAUDE.md`, adapted to Vue:
  - Ask before any public API change. This spec *is* the public API approval.
  - Write tests first.
  - Run the app and the tests after each step.
  - Feature branches `feat/*` off `master`.
  - Conventional Commits.
  - **No Claude attribution.**
  - Never commit, push, tag or publish without being asked.
  - No secrets.
  - Record lessons in `CLAUDE.md`.
  - Full test suites for every feature a change touches.
- **Peer dependency `vue ^3.5`**, raised from the prompt's 3.4 because the official `@dnd-kit/vue` requires 3.5. It also gives us `useTemplateRef` and stable `defineModel`.
- **Bundle budgets** equal React's: all features 125 kB, headless 45 kB, styles 4 kB.
- **Assumption:** the GitHub repo is `normanaranez/vue-gridwise`, with docs at `https://normanaranez.github.io/vue-gridwise/`. It feeds `package.json` `repository` (npm provenance must match), the Changesets changelog and `DOCS_BASE`. One-line changes if wrong.

## Approaches

| | Approach | Trade-off |
| --- | --- | --- |
| **A (chosen)** | **SFC port with copied core.** Framework-free modules are copied 1:1. Hooks become composables. Each React component becomes a `.vue` file with the same name, in the same folder, with the same Tailwind class strings. | Idiomatic Vue, as the prompt asks. React↔Vue files pair 1:1, so parity is reviewable. Each component needs more care than a mechanical translation. |
| B | Vue JSX port, nearly line for line from the React TSX | The most mechanical approach with the easiest diffs, but un-Vue-like, weaker slot and event typing in Volar, and against the prompt. |
| C | Extract a shared grid engine with thin Vue wrappers | Helps a future Svelte port, but reshapes the logic so it no longer mirrors React (parity harder to prove), and doing it properly means touching the React repo. |

The user accepted A on 2026-12-14. JSX is used only where templates can't express something: the column render functions that users write, and internal render helpers built with `h()`.

## Repo layout (mirrors `react-gridwise`)

```
vue-gridwise/
├─ packages/datagrid/          # @gridwise/vue (published)
│  ├─ src/
│  │  ├─ index.ts  headless.ts  vueQuery.ts  publicTypes.ts  types.ts  styles.css  plugin.ts
│  │  ├─ DataGrid.vue                        # ← DataGrid.tsx
│  │  ├─ core/                               # ← core/* (pure files copied; useDataGrid.ts → composable)
│  │  ├─ components/{Body,Header,Menu,Overlay,Sidebar,Toolbar}/*.vue
│  │  ├─ features/<area>/                    # same folders as React: pure .ts copied, hooks → use*.ts, components → .vue
│  │  └─ theme/{tokens.ts,presets/*,DataGridThemeProvider.vue}
│  ├─ tests/{unit,components,ssr}/           # same file names as React (.test.ts)
│  ├─ bench/run.ts
│  ├─ .size-limit.json  vite.config.ts  tsconfig.json  tsconfig.build.json  CHANGELOG.md
├─ apps/docs/                  # Vite + Vue + Vue Router + MDX docs site (← React apps/docs)
│  ├─ src/{pages,examples,components,brand,styles,generated}/  scripts/generate-api.ts
├─ examples/repro-template/    # Vite + Vue bug-repro starter
├─ e2e/                        # Playwright specs, same names as React's
├─ docs/
│  ├─ FEATURE_PARITY.md  DECISIONS.md  MIGRATING_FROM_REACT.md
│  └─ superpowers/{specs,plans}/
├─ .changeset/  .github/{workflows,ISSUE_TEMPLATE}/  CLAUDE.md  CONTRIBUTING.md  CODE_OF_CONDUCT.md  SECURITY.md  LICENSE  README.md
├─ package.json  pnpm-workspace.yaml  tsconfig.base.json  playwright.config.ts
```

The prompt's `playground/` is the docs site's examples plus its Playground page, as in React. The prompt's `tests/core/` maps to `tests/unit/`, React's name.

## Tooling (React's, swapped for the official Vue equivalents)

| Concern | React repo | Vue repo |
| --- | --- | --- |
| Package manager | pnpm 12.28, workspaces | same |
| Language | TypeScript 7, strict, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` | same `tsconfig.base.json` (`jsx: preserve`, `jsxImportSource: vue`), **`vue-tsc`** for type checks |
| Build | Vite 8 lib mode, ESM only, `preserveModules`, deps external, `tsc` declarations | Vite 8 + `@vitejs/plugin-vue` (+ `plugin-vue-jsx`), same lib settings, **`vue-tsc -p tsconfig.build.json`** for declarations |
| CSS | Tailwind v4 CLI → `dist/styles.css` | same, with `@source` scanning `.vue` |
| Tests | Vitest 5 + jsdom + Testing Library React | Vitest 5 + jsdom + **`@testing-library/vue`** (same queries, so assertions port as-is) + `@vue/test-utils` for emits, expose and slots |
| E2E | Playwright 1.65 in Docker, axe, visual snapshots | same image and scripts |
| Lint | oxlint | oxlint (with its Vue support), plus `vue-tsc` |
| Size | size-limit | same budgets |
| Release | Changesets + GitHub Actions, provenance | same |
| Docs | Vite + React Router + MDX (`@mdx-js/rollup`) + shiki | Vite + **Vue Router** + MDX via **`@mdx-js/rollup` with `jsxImportSource: 'vue'` and `@mdx-js/vue`** (MDX's official Vue support) + shiki |

## Dependencies (official Vue packages; verified on npm 2026-12-14)

| React dependency | Vue dependency | Notes |
| --- | --- | --- |
| `@tanstack/react-table` ^9.3.1 | `@tanstack/vue-table` ^9.3.1 | `useTable`, `FlexRender`, table-core features re-exported; the custom `serverGroupExpandingFeature` ports as-is |
| `@tanstack/react-virtual` | `@tanstack/vue-virtual` | `useVirtualizer` |
| `@tanstack/react-hotkeys` 0.35 | `@tanstack/vue-hotkeys` 0.37 | `useHotkeys`, `useFormatForDisplay`; same document-level registration and target filtering |
| `@tanstack/react-pacer` | `@tanstack/vue-pacer` 0.2 | Has no `useDebouncedCallback`/`useThrottledCallback`; use `useDebouncer`/`useThrottler` + `.maybeExecute()` with the same wait times, cancelled on unmount |
| `@dnd-kit/core` 6, `sortable`, `modifiers`, `utilities` | `@dnd-kit/vue` 0.5 (+ `@dnd-kit/abstract/modifiers`) | The newer dnd-kit API. `DragDropProvider`, `useSortable`, `useDroppable`, `PointerSensor` (6 px activation distance), `KeyboardSensor`, axis modifiers. Pinned to an exact version since it's pre-1.0 |
| `write-excel-file` | same | framework-free |
| peer `@tanstack/react-query` (optional) | peer `@tanstack/vue-query` (optional) | `./vue-query` entry |

## Public API (needs approval)

### Package

- Name **`@gridwise/vue`**, version **0.1.0**, MIT, `"type": "module"`, `"sideEffects": ["**/*.css"]`.
- ESM only, the same layout as React:

```jsonc
"exports": {
  ".":            { "types": "./dist/types/index.d.ts",    "import": "./dist/index.js" },
  "./headless":   { "types": "./dist/types/headless.d.ts", "import": "./dist/headless.js" },
  "./vue-query":  { "types": "./dist/types/vueQuery.d.ts", "import": "./dist/vue-query.js" },
  "./styles.css": "./dist/styles.css",
  "./package.json": "./package.json"
}
```

### Exports

Exactly the React export lists (`FEATURE_PARITY.md` §1), with the same names and shapes, plus:

- **default export** `GridWise` plugin: `app.use(GridWise)` registers `DataGrid` and `DataGridThemeProvider` globally. Named imports stay the recommended path.
- `GlobalComponents` augmentation for both components.
- `provideDataGridTheme(value)`: a composable form of the theme provider.

Type changes forced by the framework. These are the only ones:

| React type | Vue type | Where |
| --- | --- | --- |
| `ReactNode` | `VNodeChild` | `emptyState`, `loadingState`, render-prop return values |
| `ComponentType<CellEditorProps>` | `Component` (props: `CellEditorProps`) | `meta.editor` |
| `React.MouseEvent<HTMLElement>` | `MouseEvent` | `CellEventParams.event`, `row-click`, `row-double-click` |
| TanStack types from `@tanstack/react-table` | the same types from `@tanstack/vue-table` | `GridColumnDef`, `GridRow`, `GridCell`, `GridHeader`, `GridColumn` |

### Prop, event and slot types *(decided 2026-12-14: the user left Vue-side choices to me)*

- **`DataGridProps<TData>` keeps React's exact shape**: all 82 members, including the 17 `onX` callbacks and `'aria-label'`. `UseDataGridOptions` is still `Omit<DataGridProps, DataGridUiProps> & { systemColumns? }`, as in React, so headless code and shared configs are identical across frameworks.
- **Three new type exports** describe the component as Vue sees it:
  - `DataGridComponentProps<TData>`: the props `DataGrid.vue` declares. It is `DataGridProps` minus the 17 notification callbacks, with `ariaLabel` in place of `'aria-label'`, and with the `VNodeChild`/`Component` types.
  - `DataGridEmits<TData>`: the 17 events plus `update:config`, in `defineEmits` type-literal form.
  - `DataGridSlots<TData>`: `empty`, `loading`, `error`, `toolbar`, `detail` and `tree-label` with their slot props, in `defineSlots` form.
- `publicTypes.test` pins all four. `generate-api.ts` builds the props table from `DataGridComponentProps`, the events table from `DataGridEmits` and the slots table from `DataGridSlots`.

### `<DataGrid>`

`DataGrid.vue` is a generic SFC: `<script setup lang="ts" generic="TData extends RowData">`.

**Props.** All 82 React props keep their names (camelCase in TS; kebab-case works in templates) and their defaults, **except** the ones that become emits or slots below. The full table is in `FEATURE_PARITY.md` §2.

**Boolean props** need care. Vue turns an absent boolean prop into `false`, but React relies on `undefined` in several places:

- Every optional boolean prop gets an explicit default in `withDefaults`. It's React's default when React has one (`showToolbar: true`, `cellSelection: true`).
- Tri-state props default to **`undefined`**: `checkboxSelection` (unset means "show when `selectionMode` is `'multiple'`"), `manualSorting` and `manualFiltering` (unset means "true for server data").
- A test pins each of these.

**Events (17).** React's notification callbacks become emits with **identical arguments**:

| React prop | Vue event | Payload |
| --- | --- | --- |
| `onConfigChange` | `config-change` (+ `update:config`, see v-model) | `(config, change)` |
| `onPaginationChange` | `pagination-change` | `(state)` |
| `onRowDrop` | `row-drop` | `(event)` |
| `onRowClick` | `row-click` | `(row, event: MouseEvent)` |
| `onRowDoubleClick` | `row-double-click` | `(row, event: MouseEvent)` |
| `onCellClick` | `cell-click` | `(params)` |
| `onSortChange` | `sort-change` | `(sorting)` |
| `onFilterChange` | `filter-change` | `(filters, globalFilter)` |
| `onColumnOrderChange` | `column-order-change` | `(columnOrder, { columnId })` |
| `onColumnSizingChange` | `column-sizing-change` | `(columnSizing)` (debounced, as in React) |
| `onColumnPinningChange` | `column-pinning-change` | `(columnPinning, { columnIds, side })` |
| `onColumnVisibilityChange` | `column-visibility-change` | `(visibility)` |
| `onSelectionChange` | `selection-change` | `(selection, selectedRows)` |
| `onScrollEnd` | `scroll-end` | `()` |
| `onExport` | `export` | `(options)` |
| `onRenderError` | `render-error` | `(error, { rowId, columnId })` |
| `onDetailExpandedChange` | `detail-expanded-change` | `(row, expanded)` |

**Callbacks that stay function props.** Vue lets a declared prop `onFoo` be bound as `@foo`, so these still read like events. They must be props because React checks whether they're set and awaits their result:

| Prop | Bind as | Why it can't be an emit |
| --- | --- | --- |
| `onCellEdit` | `@cell-edit="save"` or `:on-cell-edit` | The returned Promise drives the saving state and reverts on reject; presence matters |
| `onCellsEdit` | `@cells-edit` | Promise awaited; presence switches between one batch call and per-cell `onCellEdit` |
| `onCellContextMenu` | `@cell-context-menu` | Presence suppresses the browser's context menu |

Function props that return values are unchanged: `getRowId`, `fetchPage`, `fetchGroups`, `fetchAllForExport`, `getFilterOptions`, `isRowSelectable`, `canDropRow`, `hasDetail`, `migrate`, `getContextMenuItems`.

**v-model.** `config` (controlled) supports **`v-model:config`**. On every layout change the grid emits `update:config` with the new config, then `config-change` with `(config, change)`. Without `config` the grid manages its own layout from `initialConfig`, exactly as in React. No other v-models: React has no other controlled state.

**Slots.** Each React render prop has a slot. The render-function prop is also kept, for parity and for passing options around in code. **A slot wins over the prop.**

| React prop | Slot | Slot props | Kept prop (Vue type) |
| --- | --- | --- | --- |
| `emptyState` | `#empty` | none | `emptyState?: VNodeChild` |
| `loadingState` | `#loading` | none | `loadingState?: VNodeChild` |
| `errorState(error, retry)` | `#error` | `{ error, retry }` | `errorState?: (error, retry) => VNodeChild` |
| `toolbar(defaultToolbar)` | `#toolbar` | `{ defaultToolbar }`: a component, render with `<component :is="defaultToolbar" />` | `toolbar?: (defaultToolbar: VNode) => VNodeChild` |
| `renderDetail(row)` | `#detail` | `{ row }` | `renderDetail?: (row) => VNodeChild` |
| `treeData.column.renderLabel(row, label)` | `#tree-label` | `{ row, label }` | `renderLabel?: (row, label) => VNodeChild` |

A `#detail` slot turns on master-detail (the expand column) exactly like `renderDetail`. Master-detail still turns row grouping off and is ignored with `treeData`.

**Column renderers.** `header`, `cell` and `footer` in column defs return `VNodeChild` (a string, `h(...)`, or JSX when the app uses `@vitejs/plugin-vue-jsx`) and are rendered with `FlexRender`. No per-column slots: that would be API React doesn't have.

**Custom editors** (`meta.editor`). This is a Vue component that receives `CellEditorProps` as props. `onChange`, `onCommit` and `onCancel` arrive as props, so an editor may declare them as props *or* as emits `change`/`commit`/`cancel`. Both work because Vue maps `onX` props to listeners.

**Attributes.** The root renders a single element, so `class`, `style` and other attributes fall through to it, alongside `classNames.root`. `aria-label` is a declared prop (`ariaLabel`) with the same default (`locale.grid`). `dir`, `height` and the rest are unchanged.

**Imperative API.** `defineExpose` exposes all 25 `DataGridRef<TData>` methods with identical names and signatures. Usage: `const grid = useTemplateRef<DataGridRef<Row>>('grid')`. `canUndo()` and `canRedo()` read the current reactive state, so they're never stale where React's "as of the last render" could be (intentional; listed in DECISIONS).

### `useDataGrid` (headless)

```ts
function useDataGrid<TData extends RowData>(
  options: MaybeRefOrGetter<UseDataGridOptions<TData>>,
): DataGridInstance<TData>
```

- `UseDataGridOptions` keeps React's shape, including `systemColumns`. Callbacks such as `onConfigChange` stay plain functions in options, because a composable has no emits.
- It accepts a plain object, a reactive object, a ref, or a getter (`() => ({ columns, data: rows.value, … })`), so changes to options are reactive.
- It returns a **`shallowReactive`** instance with React's exact member names (`table`, `rows`, `pagination`, `config`, `configApi`, `history`, `columnTree`, `columnIndex`, `getColumnInfo`, `getLabel`, `data`, `selection`, `tree`, `allRowIds`, `isGroupRow`, `serverGroups`, `groupingEnabled`, `grouped`, `actions`, `views`, `locale`, `options`, `editing`). `grid.rows` and `grid.config` are reactive reads in templates and `computed`.
- Methods are stable references. Row arrays and the layout config are `shallowRef`s updated immutably.

### Data reactivity *(decided 2026-12-14)*

- `data`, `columns`, `pinnedTopRows` and `pinnedBottomRows` are watched **one level deep** (`watch(source, …, { deep: 1 })`, Vue 3.5). Replacing the array **and** changing it in place (`push`, `splice`, `rows[i] = row`, `length = 0`) both update the grid.
- Changing a field *inside* a row object (`row.price = 5`) is **not** picked up, as in React. Replace the row or the array. This keeps the cost at O(rows) per change, without walking every row's fields, so the 10k-row live demo stays at React's speed.
- Internally the grid copies the user's array into a `shallowRef` (raw rows via `toRaw`; amended in Phase 3: not `markRaw`, which changes the app's own objects) before TanStack sees it, so TanStack never walks Vue proxies.
- `MIGRATING_FROM_REACT.md` and the data docs state this contract. Tests cover: a push updates the rows; a field change does not; a 10k-row replace stays within the bench budget.

### `<DataGridThemeProvider>` / `provideDataGridTheme`

Props `theme`, `colorMode`, `density`, plus a default slot. It provides through a typed `InjectionKey`. A grid's own props win, as in React.

### `./vue-query`

```ts
function useGridInfiniteQuery<TData>(options: UseGridInfiniteQueryOptions<TData>): GridInfiniteQuery<TData>
// options: { queryKey: MaybeRefOrGetter<QueryKey>; fetchPage; pageSize?: number /* 100 */; staleTime?: number }
// returns: { dataSource: ComputedRef<ExternalDataSource<TData>>; gridProps: { onSortChange; onFilterChange }; query: Ref<DataQuery> }
```

Usage: `<DataGrid :data-source="q.dataSource.value" v-bind="q.gridProps" … />`. `v-bind` attaches `onSortChange`/`onFilterChange` as `sort-change`/`filter-change` listeners. The behaviour matches React exactly: query key `[...queryKey, query]`, the cursor-to-page map, guarded `fetchNextPage`, `retry` refetches, and `totalCount` comes from the last page.

### Unchanged public contracts

These are copied byte for byte and pinned by tests:

- `GridConfig` and its `SCHEMA` migrations. Stored configs move freely between the React and Vue grids.
- The 154 locale keys.
- The 26 token CSS variables plus 3 density variables.
- The 16 `classNames` slots.
- The 18 default hotkeys.
- Data attributes (`data-dg-*`, `data-row-id`).
- `TREE_COLUMN_ID`.
- Storage key format.

## Behaviour

Behaviour is React's, area by area (`FEATURE_PARITY.md` §5), including every lesson in React's `CLAUDE.md`. That file's lessons are copied into the Vue `CLAUDE.md` because each one is a parity trap. Vue-specific rules:

- **Portals → `<Teleport to="body">`** for menus/popovers, the shortcuts dialog and the row-drag preview. These are disabled during SSR, so the root stays a single element.
- **Effects.** `useEffect` → `watch`/`onMounted` with the same cleanup. `useLayoutEffect` → `onMounted` + `watch(…, { flush: 'post' })`. The isomorphic guard becomes "only in `onMounted`".
- **Focus moves in `requestAnimationFrame`**, as in React, so the ported focus tests keep their `waitFor`.
- **The cell error boundary** uses `onErrorCaptured` and returns `false`. It shows the error mark and emits `render-error`.
- **Overlay store.** `useSyncExternalStore` → a `shallowRef` version counter. The row model rebuilds only when values change, as in React.
- **Hot paths** (per-row checks, scroll, pointer move) stay O(1) and are throttled with the same wait times. No deep watchers on `data`.

## Docs, site and release

- `apps/docs` mirrors React's site page for page: the overview, 22 feature pages, 6 API pages, 4 advanced pages, and Getting started, Headless, Hotkeys, Performance, Recipes, Theming, Versioning, Changelog, Contributing and Playground. All 53 examples are ported as `.vue` files with `columns.ts` and `mockApi.ts`. `InfiniteReactQuery` becomes `InfiniteVueQuery`.
- `scripts/generate-api.ts` generates the props, events, slots and ref tables from `types.ts` JSDoc, as React does.
- `docs/MIGRATING_FROM_REACT.md` shows every API that changed shape, React and Vue side by side. `docs/DECISIONS.md` records each dependency and every intentional difference.
- **Release:** Changesets. The first published version is **0.1.0**, once every `FEATURE_PARITY.md` row is ☑ and the definition of done passes. Publishing happens only when the user asks.

## Testing

- **Every React test has a Vue twin with the same file name and test name**: 743 tests across `unit`, `components` and `ssr`.
  - Unit tests of copied pure modules run unchanged.
  - Hook tests (`useGridConfig`, `useInfiniteRows`, `views`) run the composables inside a test component.
  - Component tests port to `@testing-library/vue` using the same jsdom recipes (`mouseDown`/`mouseUp` to focus, keys sent to the grid element).
- **Vue-only tests:**
  - `v-model:config` round trip.
  - Every emit's payload against React's callback arguments.
  - Each slot and its slot props.
  - Slot wins over prop.
  - All 25 exposed methods.
  - `@cell-edit` returning a Promise.
  - Tri-state boolean defaults.
  - Plugin install.
  - Theme provider injection.
  - Listener cleanup on unmount.
- **SSR:** `@vue/server-renderer` `renderToString` covers the 5 React SSR cases (no DOM globals, no fetching, no storage).
- **E2E:** all 16 React specs, run against the Vue docs site in the same Docker image, with the same axe pages list and freshly recorded visual baselines.
- **Drift check:** `scripts/check-core-drift.mjs` diffs the copied pure modules, locale and theme presets against `../react-gridwise`. It's a local script; CI can't see the sibling repo.
- **Size:** size-limit with React's budgets. **Bench:** a ported `bench/run.ts`.
- **Definition of done**, as in React: `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm --filter @gridwise/vue size`, plus `pnpm test:e2e:docker` when UI, keyboard, focus, layout or ARIA changed.

## Order of work (one plan per phase)

React's rules say a step is done only when its tests (and e2e for UI, keyboard, focus, layout or ARIA) pass. So the UI phase is built in **feature slices**. Each slice brings its components, component tests, docs example pages and e2e spec together. *(Builder's call: the alternative, examples and e2e at the end, would leave every UI area unable to reach ☑ until the last phase.)*

1. **Scaffold.**
   - Monorepo and tooling.
   - CI workflows.
   - The docs-site shell, so examples have a home from the start.
   - An empty `DataGrid` that builds, tests, lints and renders in the docs app, with a Docker e2e smoke spec.
   - `CLAUDE.md`, `CONTRIBUTING.md` and community files.
   - **Library spike with go/no-go gates** (see *Official-library gaps*): `vue-hotkeys` registration and timing, `vue-pacer` debounce and throttle, `@dnd-kit/vue` sorting, and a first size measurement.
2. **Core.** Copy pure modules and their unit tests; drift check.
3. **Composables + headless entry.** `useDataGrid` and all internal composables, hook tests, `HeadlessHistory`, and the `Headless` example.
4. **Feature slices**, in this order:
   1. Base grid and virtualization
   2. Columns and header (reorder, resize, pin, align)
   3. Filters
   4. Selection and range
   5. Sidebar, toolbar and menus
   6. Export
   7. Persistence and views
   8. Editing, paste and fill
   9. Grouping and server grouping
   10. Tree data
   11. Master-detail
   12. Row drag
   13. Pinned rows
   14. Pagination
   15. Theming
   16. i18n/RTL
   17. Hotkeys

   Each slice is component code, its React component tests ported, its example pages, its e2e spec and its `FEATURE_PARITY.md` rows set to ☑.
5. **`./vue-query` entry** and the `InfiniteVueQuery` example.
6. **The rest of the docs site.** The overview/landing page, the API pages from `generate-api.ts`, guides, Playground, and the remaining examples such as `KitchenSink` and `PerfBench`.
7. **Cross-cutting checks:** a11y pages list, visual baselines, SSR suite, size budgets, bench.
8. **README, MIGRATING, DECISIONS, changeset for 0.1.0.** Final parity audit.

Each phase ends green on the definition of done.

## Official-library gaps *(builder's call, from the user's rule)*

The user's rule: use the official Vue package when one exists. So:

- **A gap in an official package** (a missing helper, a different API shape) is bridged with a thin wrapper *on top of* the package, never by swapping it for the core package or hand-written code. Example: `useDebouncer().maybeExecute()` stands in for `useDebouncedCallback`.
- **If an official package can't reproduce React's behaviour at all,** even with a wrapper (for example, hotkeys can't register on the document or can't match modifiers exactly), stop and report with a proposed alternative. This applies to every dependency, not only dnd-kit. The Phase 1 spike finds these early.
- **Budgets follow React's own rule.** Start from React's numbers (125 / 45 / 4 kB). Raise a budget only by the measured amount, rounded up to the next whole kB, plus 1 kB, and record the reason in DECISIONS. Styles stay ≤ 4 kB because the CSS is identical.

## Left to the builder

- Internal file splits inside a feature folder, as long as each React file has an obvious Vue counterpart.
- How `GridUiContext` is split into injection keys.
- The docs site's visual design, which follows React's.
- Exact `@dnd-kit/vue` wiring. It must reproduce React's sensors, the 6 px activation, keyboard sorting, axis restriction and the "can't drop across parent groups" rule. If it can't, stop and report rather than hand-roll a replacement (the official-library rule).

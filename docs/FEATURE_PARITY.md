# vue-gridwise — Feature Parity Inventory

Source of truth: `react-gridwise/packages/datagrid` (`@gridwise/react` **1.3.1**), read in full on 2026-12-14; updated to **3.0.0** (commit `2b78929`, `toolbarControls` and sidebar tabs) and **4.0.0** (commit `ca59f50`, AG Grid-style sidebar panels, `SidebarTabs.test` twins) and **4.1.0** (commit `a54d184`, `groupPanelSize` and `groupPanelHeight`) and **4.2.0** (commit `c87a63e`, group panel chip dragging) on 2026-12-15, and **4.3.0** (commit `6ea3001`, centred ungrouped headers and the tidier views panel) and **4.3.1** (commit `dfce02c`, popovers focus on open, which Vue already did) and **4.4.0** (commit `cbc6253`, column colours and the row highlight fix) and **4.5.0** (commit `0b99b6c`, size columns to fit) on 2026-12-16, and **4.6.0** (commit `2b7b287`, external controls, `sidebar.buttons`, the deprecated `sidebarToggle` and the overview's Custom tab) and **4.6.1** (commit `ab7d19b`, sidebar strip contrast on dark headers) and **4.6.2** (commit `133280f`, `fitColumns` keeps the scrollbar gutter) and **4.7.0** (commit `d78d309`, the `width` prop) and **4.7.1** (commit `e57b2a9`, `fitColumns` fits the true width on high-DPI displays) on 2026-12-17.
The pin moved to **4.16.0** (commit `c33b8fa`) on 2026-12-30: everything React added in between was already ported, release by release, and every React test has a twin. The counts below are those of the first inventory.
Status legend: `☐ todo` · `◐ in progress` · `☑ done + tested` · `⚠ needs decision` (see §0).

**Scope at a glance**

| | React | Count |
| --- | --- | --- |
| Library source | `src/**` | ~13,800 lines, 106 files |
| Unit + component + SSR tests | `tests/**` | 50 files, **759 tests** (743 at 1.3.1 + 16 in 2.0/3.0) |
| E2E (Playwright + axe + visual) | `e2e/*.spec.ts` | 16 specs |
| Live examples (docs site) | `apps/docs/src/examples` | 53 examples + `mockApi.ts` |
| `<DataGrid>` props | `DataGridProps` | 83 (82 + `toolbarControls` in 2.0) |
| Ref methods | `DataGridRef` | 25 |
| Locale strings | `GridLocale` | 154 keys |
| Package entries | `.`, `./headless`, `./react-query`, `./styles.css` | 4 |

> This is a data grid (AG Grid-style, on TanStack Table v9 + TanStack Virtual + dnd-kit + Tailwind v4), not a layout grid. The component is **`<DataGrid>`**, so the prompt's `GridWise` / `GridItem` examples don't apply. The Vue component keeps the name `DataGrid`.

---

## 0. Decisions

All decisions are final in the design doc: [`superpowers/specs/2026-12-14-vue-port-design.md`](superpowers/specs/2026-12-14-vue-port-design.md). The doc wins over anything below. In summary:

- **Package:** `@gridwise/vue` 0.1.0. ESM only. Entries `.`, `./headless`, `./vue-query`, `./styles.css`. Peer dependency `vue ^3.5`.
- **Repo and process:** a pnpm monorepo that mirrors `react-gridwise`, using its rules, tools and CI. The docs site is Vite + Vue Router + MDX. `react-gridwise` is never modified.
- **Dependencies:** official Vue packages (`@tanstack/vue-table`, `vue-virtual`, `vue-hotkeys`, `vue-pacer`, `vue-query`, `@dnd-kit/vue`). Gaps are bridged with thin wrappers on top of them.
- **API:**
  - 17 notification callbacks become emits.
  - `onCellEdit`, `onCellsEdit` and `onCellContextMenu` stay function props, still bindable as `@…`.
  - `v-model:config`.
  - Six slots, each alongside its kept render-function prop.
  - `defineExpose` with all 25 ref methods.
  - Tri-state boolean props default to `undefined`.
  - `DataGridProps` keeps React's shape, plus `DataGridComponentProps`, `DataGridEmits` and `DataGridSlots`.
  - `data`/`columns` are watched one level deep.
- **Tests:** all 743 React tests have twins. All 16 e2e specs are ported, plus size budgets and SSR.

**React bugs:** none confirmed during discovery. Per §7, anything that looks like a bug while porting will be flagged here and asked about, never silently fixed or copied.

---

## 1. Public exports

### 1.1 Main entry `.` (React `src/index.ts`)

| Export | Kind | Vue equivalent | Status |
| --- | --- | --- | --- |
| `DataGrid` | component | `DataGrid.vue` (generic SFC) | ☑ done (Phase 4) |
| `useDataGrid` | hook | composable `useDataGrid` | ☑ done |
| `DataGridInstance`, `GridActions`, `DataState`, `UseDataGridOptions` | types | same names | ☑ done |
| `GridConfigApi`, `UpdateOptions`, `ColumnNode`, `ColumnInfo`, `RowSelectionApi`, `TreeState`, `ServerGroupsApi`, `ServerNode`, `ViewsApi`, `InfiniteStatus`, `DataQuery`, `MigrateFn` (`publicTypes.ts`) | types | same names | ☑ done |
| `DataGridThemeProvider` | component | `DataGridThemeProvider.vue` + `provideDataGridTheme()` (D18) | ☑ done (Phase 4.15; `ThemeProvider` tests, `visual.spec`) |
| `themes`, `defaultTheme`, `materialTheme`, `antdTheme`, `bootstrapTheme`, `chakraTheme`, `shadcnTheme` | theme presets | same (pure TS, copied) | ☑ done |
| `elementPlusTheme` (`themes.elementPlus`) | — (Vue only) | Element Plus preset, from Element Plus's own CSS variables and table sizes (user, 2026-12-14) | ☑ done (ThemeProvider.test) |
| `ThemeName`, `GridTokens`, `DensityTokens`, `ThemeOverrides` | types | same | ☑ done (exported; Phase 4.15) |
| `defaultDensity` | constant | same | ☑ done |
| `en`, `de`, `fr`, `es`, `ja`, `ar` | locales | same (from `@gridwise/core`) | ☑ done (`Locales` tests) |
| `mergeLocale` | function | same (moved into a non-component module) | ☑ done |
| `localStorageAdapter`, `sessionStorageAdapter`, `noopStorageAdapter`, `memoryStorageAdapter` | storage | same | ☑ done |
| `CONFIG_VERSION`, `configsEqual` | config | same | ☑ done |
| `defaultHotkeys` | constant | same (Mod+C, Mod+V, Mod+A, Space, Mod+F, Alt+ArrowDown, Mod+Shift+L/C/R/P, Mod+B, Mod+Z, Mod+Shift+Z, Mod+E, Shift+/, Alt+Enter, Delete, Mod+D) | ☑ done |
| `aggregations` | constant | same | ☑ done |
| `TextFilterValue`, `NumberFilterValue`, `DateFilterValue`, `SetFilterValue`, `ColumnFilterValue` | types | same | ☑ done (filterFns, publicTypes) |
| `matchFilter` | function | same | ☑ done |
| `TREE_COLUMN_ID` | constant (`'dg-tree'`) | same | ☑ done |
| All of `types.ts`: `Align Density ColorMode PinSide FilterType SelectionMode SidebarTab BivariantFn ExportCellValue AggregationKind EditMove CellEditorProps GridColumnMeta GridColumnDef GridColumn GridRow GridCell GridHeader SortItem FilterItem AlignmentConfig GridConfig GridConfigInput ConfigChangeMeta StorageAdapter GridView ViewsState FetchPageParams FetchPageResult FetchPage GroupResult FetchGroupsParams FetchGroupsResult FetchGroups FetchAllParams ExternalDataSource SelectionState CellEventParams ContextMenuItem ContextMenuParams ExportFormat ExportScope ExportOptions RowDropEvent CellEditParams HotkeysOptions GridHotkeyAction SidebarOptions ClassNameSlot PaginationState GridPaginationApi DataGridProps TreeDataCommonOptions TreeDataOptions GridHistory DataGridRef GridEditingApi GridFeatures GridLocale ShortcutLabel GridTheme ThemeInput` | types | same names and shapes. Only `ReactNode`→`VNodeChild`, `ComponentType`→`Component`, `React.MouseEvent`→`MouseEvent` change (D11, D16) | ☑ done |
| *(new, Vue-only)* default export plugin `{ install }` + `GlobalComponents` augmentation | plugin | registers `DataGrid`, `DataGridThemeProvider` | ☑ done (registers `DataGrid` and `DataGridThemeProvider`; plugin.test) |

### 1.2 Headless entry `./headless`

| Export | Vue equivalent | Status |
| --- | --- | --- |
| `useDataGrid` + instance types + `publicTypes` | same | ☑ done |
| `matchFilter`, `matchText`, `matchNumber`, `matchDate`, `matchSet`, `matchGlobal` + all filter types (`TextFilterOp`, `NumberFilterOp`, `DateFilterOp`, …) | same (pure) | ☑ done |
| `isRowSelected`, `toggleRow`, `setRowsSelected`, `selectAllAcrossPages`, `countSelected` | same (pure helpers in `features/selection/useRowSelection.ts`, as in React) | ☑ done |
| `toTsv`, `parseTsv`, `toCsv` | same | ☑ done |
| `configsEqual`, `CONFIG_VERSION`, 4 storage adapters, `en`, `TREE_COLUMN_ID`, all `types.ts` | same | ☑ done (headless entry and storage adapters: Phase 3) |
| Must **not** export the helpers deprecated in 0.5 (`publicSurface.test.ts`) | same assertion | ☑ done |

### 1.3 `./react-query` → `./vue-query` (D5)

| Export | Vue equivalent | Status |
| --- | --- | --- |
| `useGridInfiniteQuery(options)` → `{ dataSource, gridProps, query }` | same name, `@tanstack/vue-query`, refs/computed return | ☑ done (Phase 5: `src/vueQuery.ts`, ReactQueryAdapter twin + 3 Vue-only tests, e2e) |
| `UseGridInfiniteQueryOptions` (`queryKey`, `fetchPage`, `pageSize`=100, `staleTime`), `GridInfiniteQuery` | same | ☑ done (Phase 5: `src/vueQuery.ts`, ReactQueryAdapter twin + 3 Vue-only tests, e2e) |
| Behaviour: query key = `[...queryKey, query]`; cursor→page map; `fetchNextPage` guarded by `hasNextPage && !isFetchingNextPage`; `retry` = refetch; `totalCount` from the last page | same | ☑ done (Phase 5: `src/vueQuery.ts`, ReactQueryAdapter twin + 3 Vue-only tests, e2e) |

### 1.4 CSS

| Export | Vue equivalent | Status |
| --- | --- | --- |
| `@gridwise/react/styles.css` | `@gridwise/vue/styles.css` (+ alias `style.css`) (D4, D8) | ☑ done (`styles.css` and the `style.css` alias; packageManifest.test) |

---

## 2. Component API

### `<DataGrid>` props (`DataGridProps<TData>`, 82 members)

Generic component: `<script setup lang="ts" generic="TData extends RowData">`.

| Prop | Type | Req | Default | Description | Vue equivalent | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `columns` | `ReadonlyArray<GridColumnDef<TData>>` | ✔ |  | Column definitions. Nest `columns` inside a definition to make a header group. | prop (required). Column `header`/`cell`/`footer` render fns return `VNodeChild` (TanStack `FlexRender` for Vue) | ☑ done (every component test) |
| `data` | `ReadonlyArray<TData>` |  |  | Client-side rows. Mutually exclusive with `fetchPage` and `dataSource`. | prop (same name) | ☑ done (every component test) |
| `fetchPage` | `FetchPage<TData>` |  |  | Server-side infinite loading. | prop (same name) | ☑ done (InfiniteCursor, ApiRenames, ServerGrouping, Pagination twins; grid.spec infinite) |
| `dataSource` | `ExternalDataSource<TData>` |  |  | Rows loaded by an external loader such as React Query. | prop (same name) | ☑ done (ApiRenames) |
| `fetchAllForExport` | `(params: FetchAllParams) => Promise<TData[]>` |  |  | Server data: loads every row matching the current sort and filters for an `'all'` export. Without it, an `'all'` export of server data includes only the loaded rows. | prop (same name) | ☑ done (Phase 4.6; Vue-only `Export.test.ts`) |
| `getFilterOptions` | `( columnId: string, context: { signal: AbortSignal; columnFilters: FilterItem[]; globalFilter: string }, ) => Promise<string[]> \| string[]` |  |  | Server data: the distinct values a set filter offers for a column. Called when the filter opens. `signal` aborts when it closes; `columnFilters` are the *other* columns' filters (so a user can still re-pick values this column's own filter hides) and `globalFilter` is the quick search. One-argument functions still work. | prop (same name) | ☑ done (twins `getFilterOptions context` and the open-sidebar one) |
| `pageSize` | `number` |  | 100 (25 with `pagination`) | Rows per `fetchPage` request and groups per `fetchGroups` request; with `pagination`, rows per page. | prop (same name) | ☑ done (Phase 4.14; `Pagination` twins, `pagination.spec`) |
| `pagination` | `boolean` |  |  | Shows rows one page at a time, with a pager under the grid, instead of scrolling through them all. Works with `data` and `fetchPage`; ignored (with a development warning) with `fetchGroups` or `dataSource`. | prop (same name) | ☑ done (Phase 4.14; `Pagination` twins, `pagination.spec`) |
| `pageSizeOptions` | `number[]` |  | [10, 25, 50, 100] | Page sizes offered in the pager. | prop (same name) | ☑ done (Phase 4.14; `Pagination` twins, `pagination.spec`) |
| `onPaginationChange` | `(state: PaginationState) => void` |  |  | Called when the page or the page size changes. | emit `pagination-change` (same args) → `@pagination-change` | ☑ done (Phase 4.14; `Pagination` twins, `pagination.spec`) |
| `pinnedTopRows` | `TData[]` |  |  | Rows kept above the scrolling rows. Rendered with the columns' renderers; not sorted, filtered, paged, selected, edited or exported. | prop (same name) | ☑ done (Phase 4.13; `PinnedRows` twins, `pinned-rows.spec`) |
| `pinnedBottomRows` | `TData[]` |  |  | Rows kept below the scrolling rows (above the footer totals). Same rules as `pinnedTopRows`. | prop (same name) | ☑ done (Phase 4.13; `PinnedRows` twins, `pinned-rows.spec`) |
| `cellContextMenu` | `boolean` |  |  | Right-clicking a cell (or the ContextMenu key / Shift+F10 on the focused cell) opens the grid's cell menu. Extend it with `getContextMenuItems` (`kind: 'cell'`). Default false: the browser's menu. | prop (same name) | ☑ done (Phase 4.5; twins in `CellMenu.test.ts`, e2e `cell-menu.spec`) |
| `rowDrag` | `boolean` |  | false | Adds a grip to each row for dragging it to a new place (pointer, or Space and the arrow keys on the grip). The grid doesn't move the row: it calls `onRowDrop` and you update `data`. Disabled while sorted or grouped. | prop (same name) | ☑ done (Phase 4.12; `RowDrag` twins, `row-drag.spec`) |
| `onRowDrop` | `(event: RowDropEvent<TData>) => void` |  |  | Called when a dragged row is dropped. Move the row in your data (with tree data, `'inside'` makes it a child). | emit `row-drop` (same args) → `@row-drop` | ☑ done (Phase 4.12; `RowDrag` twins, `row-drag.spec`) |
| `canDropRow` | `BivariantFn<[event: RowDropEvent<TData>], boolean>` |  |  | Return `false` to refuse a drop position. A tree row can never be dropped on itself or its descendants. Default: every drop allowed. | prop (same name) | ☑ done (Phase 4.12; `RowDrag` twins, `row-drag.spec`) |
| `fillHandle` | `boolean \| 'series'` |  | false | Shows a fill handle at the corner of the selected cells: drag it to copy their values into neighbouring cells, like a spreadsheet. `Mod+D` fills down. Needs editable columns. One undo step; `onCellsEdit` gets `source: 'fill'`. | prop (same name) | ☑ done (Phase 4.8; `FillHandle` twins, e2e) |
| `loadMoreThreshold` | `number` |  | 10 | Infinite loading: how many rows before the end the next page is requested. | prop (same name) | ☑ done (Phase 4.16; ApiRenames twin) |
| `getRowId` | `(row: TData, index: number) => string` | ✔ |  | Returns a stable, unique id for a row. Selection, expansion and edits are kept by this id. | prop (required) | ☑ done (every component test) |
| `manualSorting` | `boolean` |  |  | Sorting runs on the server. Defaults to `true` when `fetchPage` or `dataSource` is set. | prop (same name) | ☑ done (PropCoverage) |
| `manualFiltering` | `boolean` |  |  | Filtering runs on the server. Defaults to `true` when `fetchPage` or `dataSource` is set. | prop (same name) | ☑ done (PropCoverage) |
| `rowHeight` | `number` |  |  | Row height in pixels. Default: the theme's height for the current density. | prop (same name) | ☑ done (PropCoverage, VirtualBody) |
| `dynamicRowHeight` | `boolean` |  |  | Measure each row's real height (variable row heights). | prop (same name) | ☑ done (PropCoverage) |
| `overscan` | `number` |  | 8 | Rows rendered above and below the visible area, for smoother scrolling. | prop (same name) | ☑ done (PropCoverage) |
| `columnOverscan` | `number` |  | 2 | Columns rendered beyond each side of the visible area. | prop (same name) | ☑ done (PropCoverage) |
| `height` | `number \| string` |  | 480 | Grid height: a number in pixels or any CSS length (e.g. `'100%'`). | prop (same name) | ☑ done (component tests) |
| `width` | `number \| string` |  | `'100%'` | Grid width: a number in pixels or any CSS length; fills the container, also in a flex row (`'auto'` sizes by content). The root is `box-sizing: border-box`. React 4.7. | prop (same name, numbers become `px`) | ☑ done (twin `DataGrid` "width", `e2e/grid-size`) |
| `fitColumns` | `boolean` |  |  | Sizes the columns to fill the grid's width on first render and when the width or visible columns change; within `minSize`/`maxSize`, no undo steps. React 4.5. | prop (same name, default `false`) | ☑ done (twin `FitColumns`, `e2e/fit-columns`, `e2e/fit-scrollbars` incl. 150% scale, React 4.7.1) |
| `defaultColumn` | `Partial<GridColumnDef<TData>>` |  |  | Options applied to every column; each column's own definition overrides them. | prop (same name) | ☑ done (PropCoverage) |
| `columnRenaming` | `boolean` |  | false | Lets users rename columns: header menu, or `F2` on a header. | prop (same name) | ☑ done (twin `ColumnRename`, `e2e/column-renaming`) |
| `selectionMode` | `SelectionMode` |  | 'none' | Row selection: none, one row, or many rows. | prop (same name) | ☑ done (Vue-only `Selection.test.ts`) |
| `checkboxSelection` | `boolean` |  |  | Adds a checkbox column for selecting rows. When set to `true`, clicking a row no longer selects it. Left unset, the checkbox column shows when `selectionMode` is `'multiple'` and clicking a row still selects it. | prop (same name) | ☑ done (`SelectionColumn.ts`) |
| `isRowSelectable` | `(row: TData) => boolean` |  |  | Return `false` for rows the user can't select; their checkbox is disabled. Default: every row. | prop (same name) | ☑ done |
| `cellSelection` | `boolean` |  | true | Cell range selection (click and drag, Shift+click, Shift+arrows) and copying it. | prop (same name) | ☑ done (twin `renamed props`; e2e `copies a cell range as TSV`) |
| `copyHeaders` | `boolean` |  | false | Copying cells or rows puts the column headers on the first line. | prop (same name) | ☑ done (e2e copy range) |
| `floatingFilters` | `boolean` |  | false | Shows a row of filters under the column headers. | prop (same name) | ☑ done (twin `classNames.filterCell`) |
| `filterConditions` | `1 \| 2` |  | 1 | How many conditions a text, number or date filter can hold, joined by "and" or "or". | prop (same name) | ☑ done (`FilterConditions` twins, e2e `filter-conditions.spec.ts`) |
| `dateFilterPresets` | `DateFilterPreset[]` |  | ['today', 'last7Days', 'thisMonth'] | The presets a date filter offers, in order. | prop (same name) | ☑ done (`DatePresets` twins, e2e `date-presets.spec.ts`) |
| `exportDefaults` | `Partial<ExportOptions>` |  |  | Options for every export; `exportData`'s own win. | prop (same name) | ☑ done (`ExportOptions` twins, e2e `export-options.spec.ts`) |
| `showToolbar` | `boolean` |  | true | Shows the toolbar above the grid. Choose its controls with `toolbarControls`. | prop (same name) | ☑ done (Phase 4.5) |
| `toolbarControls` | `ToolbarControls` |  | { search: true } | Which built-in toolbar controls show (React 2.0). | prop (same name) | ☑ done (`ToolbarControls.test` twin, 5 tests) |
| `theme` | `ThemeInput` |  |  | Theme overrides for this grid. Takes precedence over a surrounding `ThemeProvider`. | prop (same name) | ☑ done (Phase 4.15; `ThemeProvider` tests, `visual.spec`) |
| `colorMode` | `ColorMode` |  |  | Light or dark colors. Default: the surrounding `ThemeProvider`'s mode, otherwise `'light'`. | prop (same name) | ☑ done (Phase 4.15; `ThemeProvider` tests, `visual.spec`) |
| `locale` | `Partial<GridLocale>` |  |  | Replaces some or all of the built-in English UI text. | prop | ☑ done (Phase 4.16; `LocaleProp` tests, `grid.spec` RTL pin) |
| `dir` | `'ltr' \| 'rtl'` |  |  | Text direction. `'rtl'` mirrors the layout and the arrow keys. | prop (same name) | ☑ done (Phase 4.16; DataGridBehaviour RTL twins, `grid.spec` RTL pin) |
| `classNames` | `Partial<Record<ClassNameSlot, string>>` |  |  | Extra CSS classes for parts of the grid. | prop `classNames` (same slots). Root `class`/`style` fall through natively | ☑ done (ClassNames.test) |
| `sidebar` | `SidebarOptions` |  |  | Sidebar settings: whether it's available, its side, its tabs and (React 4.6) `buttons: false` to hide the strip. | prop (same name) | ☑ done (Phase 4.5) |
| `initialConfig` | `Partial<GridConfig>` |  |  | Starting layout when the grid manages its own config. A config loaded from `storage` replaces it. | prop (same name) | ☑ done (Phase 4.7; `ConfigModel.test.ts`) |
| `config` | `GridConfigInput` |  |  | Controlled layout. The grid shows this config and reports every change through `onConfigChange`; update it there. | prop `config` + **`v-model:config`** (emits `update:config`) | ☑ done (`v-model:config`; `ConfigModel.test.ts`) |
| `onConfigChange` | `(config: GridConfig, change: ConfigChangeMeta) => void` |  |  | Called after every layout change (and when a stored config loads), with the new config and what changed. | emit `config-change` (config, change) **and** `update:config` (config) for `v-model:config` | ☑ done (emit `config-change` + `update:config`; `ConfigModel.test.ts`) |
| `storage` | `StorageAdapter` |  |  | Saves the layout and the user's views, and loads them on mount. Use it to keep the layout between visits. | prop (same name) | ☑ done (Phase 4.7; remount restores, e2e reload) |
| `storageKey` | `string` |  | 'datagrid' | Prefix of the storage keys (`<key>:config`, `<key>:views`). Give each grid its own. | prop (same name) | ☑ done (Phase 4.7) |
| `configVersion` | `number` |  | 1 | Your app's config version. Raise it when stored configs need `migrate`. | prop (same name) | ☑ done (`useGridConfig` twins) |
| `migrate` | `(config: Record<string, unknown>, fromVersion: number) => Partial<GridConfig>` |  |  | Upgrades a stored config saved under an older `configVersion`. Returns the fields to change. | prop (same name) | ☑ done (`useGridConfig` twins) |
| `views` | `GridView[]` |  |  | Built-in saved views, listed before the user's own. They are read-only. | prop (same name) | ☑ done (Phase 4.7; views tab tests) |
| `hotkeys` | `HotkeysOptions` |  |  | Keyboard shortcut settings: turn them off, or change or disable single shortcuts. | prop (same name) | ☑ done (MasterDetail, PasteClear, misc tests) |
| `onRowClick` | `(row: GridRow<TData>, event: React.MouseEvent<HTMLElement>) => void` |  |  | Called when a row is clicked. | emit `row-click` (same args) → `@row-click` | ☑ done (emit; PropCoverage) |
| `onRowDoubleClick` | `(row: GridRow<TData>, event: React.MouseEvent<HTMLElement>) => void` |  |  | Called when a row is double-clicked. | emit `row-double-click` (same args) → `@row-double-click` | ☑ done (emit; MasterDetail) |
| `onCellClick` | `(params: CellEventParams<TData>) => void` |  |  | Called when a cell is clicked. | emit `cell-click` (same args) → `@cell-click` | ☑ done (emit; PropCoverage) |
| `onCellContextMenu` | `(params: CellEventParams<TData>) => void` |  |  | Called when a cell is right-clicked. When set, the browser's own context menu is suppressed. | function prop `onCellContextMenu` (bind as `@cell-context-menu`): presence suppresses the browser menu, so it must be a declared prop, not an emit | ☑ done (prop; CellMenu) |
| `onSortChange` | `(sorting: SortItem[]) => void` |  |  | Called when the sorting changes, with the sorted columns in priority order. | emit `sort-change` (same args) → `@sort-change` | ☑ done (emit; DataGridBehaviour, PropCoverage) |
| `onFilterChange` | `(filters: FilterItem[], globalFilter: string) => void` |  |  | Called when a column filter or the quick search changes, with all column filters and the search text. | emit `filter-change` (same args) → `@filter-change` | ☑ done (column filters 4.3, toolbar search 4.5) |
| `onColumnOrderChange` | `(columnOrder: string[], meta: { columnId: string }) => void` |  |  | Called after a column is moved, with the new order of every leaf column id. | emit `column-order-change` (same args) → `@column-order-change` | ☑ done (emit; ApiRenames) |
| `onColumnSizingChange` | `(columnSizing: Record<string, number>) => void` |  |  | Called (debounced) after columns are resized, with every column's width. | emit `column-sizing-change` (same args) → `@column-sizing-change` | ☑ done (emit; ApiRenames) |
| `onColumnPinningChange` | `( columnPinning: { left: string[]; right: string[] }, meta: { columnIds: string[]; side: PinSide \| false }, ) => void` |  |  | Called after a column is pinned or unpinned, with the whole pinning and what changed. | emit `column-pinning-change` (same args) → `@column-pinning-change` | ☑ done (twin `ApiRenames`) |
| `onColumnVisibilityChange` | `(visibility: Record<string, boolean>) => void` |  |  | Called when columns are shown or hidden, with every column's visibility. | emit `column-visibility-change` (same args) → `@column-visibility-change` | ☑ done (emit; PropCoverage) |
| `onSelectionChange` | `(selection: SelectionState, selectedRows: TData[]) => void` |  |  | Called when the selection changes, with the selection state and the selected rows. With `mode: 'all'` on the server, `selectedRows` holds only the loaded ones. | emit `selection-change` (same args) → `@selection-change` | ☑ done (emit `selection-change`, Vue-only test) |
| `onScrollEnd` | `() => void` |  |  | Called once when the user scrolls to the last row and there are no more pages to load. | emit `scroll-end` (same args) → `@scroll-end` | ☑ done (emit; InfiniteCursor) |
| `onExport` | `(options: ExportOptions) => void` |  |  | Called after an export file is written, with the options used (including the resolved `scope`). | emit `export` (same args) → `@export` | ☑ done (emit `export`, payload pinned in `Export.test.ts`) |
| `onRenderError` | `(error: unknown, info: { rowId: string; columnId: string }) => void` |  |  | Called when a custom cell renderer throws. The cell shows an error mark instead; the rest of the grid keeps working. | emit `render-error` (same args) → `@render-error` | ☑ done (emit; DataGridBehaviour) |
| `getContextMenuItems` | `(params: ContextMenuParams<TData>) => ContextMenuItem[]` |  |  | Changes the items of a column's header menu. Gets the built-in items and returns the items to show. | prop (same name) | ☑ done (header menu 4.2, `kind: 'cell'` 4.5) |
| `emptyState` | `ReactNode` |  |  | Shown when there are no rows to display. | slot `#empty` (prop also accepts `VNodeChild` / `Component`) | ☑ done (slot wins: `VueSurface`) |
| `loadingState` | `ReactNode` |  |  | Shown instead of the built-in loading state while the first rows load. | slot `#loading` (prop also accepts `VNodeChild` / `Component`) | ☑ done (slot wins: `VueSurface`) |
| `errorState` | `(error: unknown, retry: () => void) => ReactNode` |  |  | Renders the error state when loading fails. `retry` loads again. | scoped slot `#error="{ error, retry }"` + render-fn prop `(error, retry) => VNodeChild` | ☑ done (slot wins: `VueSurface`) |
| `toolbar` | `(defaultToolbar: ReactNode) => ReactNode` |  |  | Renders the toolbar. Gets the built-in toolbar, so you can wrap it, add to it or replace it. | scoped slot `#toolbar="{ defaultToolbar }"` (`defaultToolbar` is a component: `<component :is="defaultToolbar" />`) + render-fn prop `(defaultToolbar: VNode) => VNodeChild` | ☑ done (Phase 4.5) |
| `onCellEdit` | `(params: CellEditParams<TData>) => Promise<void> \| void` |  |  | Called once per changed cell. Return a Promise to show a saving state; reject to undo the change in the grid and show an error (the Error's message, or the locale's `editSaveFailed`). | function prop `onCellEdit` (bind as `@cell-edit`): its returned Promise is awaited (saving/revert), and presence matters | ☑ done (function prop, bindable as `@cell-edit`; editing twins) |
| `onCellsEdit` | `(edits: CellEditParams<TData>[]) => Promise<void> \| void` |  |  | Called once for a batch: a paste, a range clear, an undo/redo, or a saved row. When omitted, batches call `onCellEdit` once per cell. Rejecting fails the whole batch. | function prop `onCellsEdit` (bind as `@cells-edit`): Promise awaited; presence switches batch vs per-cell | ☑ done (function prop, bindable as `@cells-edit`; editing twins) |
| `editMode` | `'cell' \| 'row'` |  | 'cell' | 'cell' edits one cell at a time; 'row' edits every editable cell of a row together and saves them as one batch. | prop (same name) | ☑ done (`RowEditing` twins) |
| `renderDetail` | `(row: GridRow<TData>) => ReactNode` |  |  | Renders a detail panel under a row when it's expanded (master-detail). Adds an expand column. Ignored with `treeData`, and turns row grouping off. | scoped slot `#detail="{ row }"` + render-fn prop `(row) => VNodeChild`. Either one turns on the expand column | ☑ done (Phase 4.11; `MasterDetail` twins, `master-detail.spec`) |
| `hasDetail` | `BivariantFn<[row: TData], boolean>` |  |  | Which rows have a detail panel. Other rows get no expand arrow and can't be expanded. Default: every row. | prop (same name) | ☑ done (Phase 4.11; `MasterDetail` twins, `master-detail.spec`) |
| `detailHeight` | `'auto' \| number` |  | 'auto' | Detail panel height: `'auto'` fits the content; a number fixes the height and the panel scrolls. | prop (same name) | ☑ done (Phase 4.11; `MasterDetail` twins, `master-detail.spec`) |
| `detailExpandMode` | `'single' \| 'multiple'` |  | 'multiple' | `'single'` keeps at most one detail panel open. | prop (same name) | ☑ done (Phase 4.11; `MasterDetail` twins, `master-detail.spec`) |
| `onDetailExpandedChange` | `BivariantFn<[row: TData, expanded: boolean], void>` |  |  | Called when a detail panel opens or closes, by the user or from code. | emit `detail-expanded-change` (same args) → `@detail-expanded-change` | ☑ done (Phase 4.11; `MasterDetail` twins, `master-detail.spec`) |
| `showGroupPanel` | `boolean` |  |  | Shows the group panel above the headers, where users drop columns to group rows by them. | prop (same name) | ☑ done (Phase 4.9; `RowGrouping` twins, `grouping.spec`) |
| `groupPanelSize` | `'small' \| 'medium' \| 'large'` |  | 'small' | Size of the group panel's chips, text and buttons. | prop (same name) | ☑ done (React 4.1; `RowGrouping` twins) |
| `groupPanelHeight` | `number` |  | 40 | Minimum height of the group panel in pixels. Chips stay vertically centred; the panel grows if they wrap. | prop (same name) | ☑ done (React 4.1; `RowGrouping` twins) |
| `showFooterTotals` | `boolean` |  |  | Shows a footer row with each column's `meta.aggregation` total over the loaded, filtered rows. | prop (same name) | ☑ done (Phase 4.9) |
| `showSelectionSummary` | `boolean` |  |  | Shows the average, count, minimum, maximum and sum of the selected cells below the grid. | prop (same name) | ☑ done (`SelectionSummary` twins, e2e `sums up the selected cells`) |
| `fetchGroups` | `FetchGroups` |  |  | Server grouping: loads groups level by level. With `fetchPage`, opened last-level groups load their rows through `fetchPage` with `groupKeys`. Without it, grouping a server grid groups only the loaded rows. | prop (same name) | ☑ done (Phase 4.9; `ServerGrouping` twins) |
| `groupDefaultExpanded` | `number` |  |  | Levels of groups open at first: 0 none (default), n levels, -1 all. On the server, last-level groups never open by themselves. | prop (same name) | ☑ done (Phase 4.9) |
| `treeData` | `TreeDataOptions<TData>` |  |  | Show rows as a tree (like AG Grid's tree data). Give one of `getDataPath`, `getChildren` or `getParentId`. Not combined with `renderDetail` or row grouping. | prop. `column.renderLabel` returns `VNodeChild`; also scoped slot `#tree-label="{ row, label }"` | ☑ done (Phase 4.10; `TreeData` twins, `tree.spec`) |
| `aria-label` | `string` |  |  | Accessible name of the grid. Default: the locale's `grid` text. | attr `aria-label` (declared prop `ariaLabel`, so `aria-label="…"` works and is typed) | ☑ done (VueSurface, a11y e2e) |

### Imperative API (`DataGridRef<TData>`, 25 methods)

React: `forwardRef` + `useImperativeHandle`. Vue: `defineExpose` with the same names and signatures. Type exported as `DataGridRef<TData>`; usage `const grid = ref<DataGridRef<Row>>()`.

| Method | Signature | Description | Vue | Status |
| --- | --- | --- | --- | --- |
| `getConfig` | `() => GridConfig` | Returns the current layout. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `setConfig` | `(config: Partial<GridConfig>) => void` | Applies the given layout fields; the others stay as they are. Can be undone. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `resetConfig` | `() => void` | Restores the starting layout (`initialConfig` and the column definitions). The sidebar stays open or closed. Can be undone. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `exportConfig` | `() => string` | Returns the current layout as a JSON string, e.g. to download or share. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `importConfig` | `(json: string) => void` | Applies a layout from `exportConfig` JSON. Invalid JSON is ignored. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `undo` | `() => void` | Undoes the latest edit or layout change. | exposed, same | ☑ done (round trip in `ConfigModel.test.ts`; e2e) |
| `redo` | `() => void` | Redoes the latest undone step. | exposed, same | ☑ done (round trip in `ConfigModel.test.ts`) |
| `canUndo` | `() => boolean` | Whether `undo` has a step to undo, as of the last render (call it after React has re-rendered). | exposed; "as of last render" becomes "as of the last flush". Note in DECISIONS | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `canRedo` | `() => boolean` | Whether `redo` has a step to redo, as of the last render. | exposed; "as of last render" becomes "as of the last flush". Note in DECISIONS | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `getSelectedRows` | `() => TData[]` | Returns the selected rows' data. With server data, only the loaded rows. | exposed, same | ☑ done |
| `getSelectionState` | `() => SelectionState` | Returns the selection by row id; `mode: 'all'` means every row except `excludedIds`. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `clearSelection` | `() => void` | Deselects every row. | exposed, same | ☑ done |
| `selectAll` | `(options?: { acrossPages?: boolean }) => void` | Selects every row. `acrossPages` (server data) selects rows that aren't loaded yet too. | exposed, same | ☑ done (twin `selectAll takes an options object`) |
| `exportData` | `(options: ExportOptions) => Promise<void>` | Downloads a CSV or Excel file. Resolves when the file is written. | exposed, same | ☑ done (Phase 4.6) |
| `copySelection` | `() => Promise<string>` | Copies the selected cell range, or else the selected rows, or else the focused cell, as tab-separated text. Resolves with the copied text (empty when there was nothing to copy). | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `autosizeColumns` | `(columnIds?: string[]) => void` | Fits columns to their content. Default: every resizable column. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `sizeColumnsToFit` | `() => void` | Sizes the visible columns to fill the grid's width, as `fitColumns` does (records an undo step). React 4.5. | exposed, same | ☑ done (twin `FitColumns`, `VueSurface` "exposes all 26") |
| `setSearch` | `(text: string) => void` | Searches all columns, like the toolbar's search box (which shows the same text). React 4.6. | exposed, same | ☑ done (twins `ExternalControls`, `VueSurface` "exposes all 30") |
| `openSidebar` | `(tab?: SidebarTab) => void` | Opens the sidebar on a panel; without `tab`, the last one shown. Does nothing with the sidebar off. React 4.6. | exposed, same | ☑ done (twins `ExternalControls`, `e2e/external-controls`) |
| `closeSidebar` | `() => void` | Closes the sidebar. React 4.6. | exposed, same | ☑ done (twins `ExternalControls`) |
| `openShortcuts` | `() => void` | Opens the keyboard shortcuts dialog. React 4.6. | exposed, same | ☑ done (twins `ExternalControls`) |
| `views` | `ViewsApi` | Saved views: live `state`, `activeView`, `modified` and the view actions. React 4.6 (getters plus `flushSync`). | exposed: `grid.views` itself, whose fields are already live getters and whose actions apply at once | ☑ done (twins `ExternalControls`) |
| `setPagination` | `(next: Partial<PaginationState>) => void` | Pagination: goes to a page and/or changes the page size. | exposed, same | ☑ done (Phase 4.14; `Pagination` twins) |
| `scrollToRow` | `(index: number) => void` | Scrolls so the row at this display index is at the top. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `refresh` | `() => void` | Server data: reloads the rows from the first page. Does nothing for client data. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `focus` | `() => void` | Moves keyboard focus to the grid. | exposed, same | ☑ done (Phase 4.17; `VueSurface` "exposes all 26", feature twins) |
| `expandAll` | `() => void` | Opens every row group, tree parent, or detail panel (`detailExpandMode: 'multiple'` only). | exposed, same | ☑ done (grouping twins) |
| `collapseAll` | `() => void` | Closes every row group, tree parent, or detail panel. | exposed, same | ☑ done (grouping twins) |
| `setDetailExpanded` | `(rowId: string, expanded: boolean) => void` | Master-detail: opens or closes a row's detail panel. Respects `hasDetail` and `detailExpandMode`. | exposed, same | ☑ done (Phase 4.11; `MasterDetail` twins) |
| `startEditing` | `(rowId: string, columnId: string) => void` | Opens the editor on a cell (cell mode) or on the cell's row (row mode). No-op when the cell isn't editable. | exposed, same | ☑ done (`CellEditing` twins) |
| `stopEditing` | `(options?: { cancel?: boolean }) => void` | Closes the open editor: commits by default, or discards with `{ cancel: true }`. | exposed, same | ☑ done (`CellEditing` twins) |

### Column meta (`GridColumnMeta`, on `columnDef.meta`)

| Key | Type | Default | Description | Vue | Status |
| --- | --- | --- | --- | --- | --- |
| `align` | `Align` |  | Cell content alignment. Numbers default to right, text to left. | same | ☑ done (DataGridBehaviour, columns tests) |
| `headerAlign` | `Align` |  | Header label alignment. Independent from `align` and from parent groups. | same | ☑ done (DataGridBehaviour, columns tests) |
| `label` | `string` |  | Plain-text label used in menus, the sidebar and exports when `header` is a function. | same | ☑ done (CellMenu, export tests) |
| `pinnable` | `boolean` | true | Set to `false` to stop users pinning the column (header menu, sidebar, shortcut, or dragging it into a pinned area). | same | ☑ done (header menu, shortcut, sidebar) |
| `movable` | `boolean` | true | Set to `false` to stop users dragging the column to a new position. Others can still be dropped next to it; use `lockPosition` to prevent that too. | same | ☑ done (e2e `grid.spec`) |
| `resizable` | `boolean` | true | Set to `false` to stop users resizing or autosizing the column. | same | ☑ done (columns.test) |
| `sortable` | `boolean` | true | Set to `false` to stop users sorting by the column. | same | ☑ done (DataGridBehaviour, columns tests) |
| `filterable` | `boolean` | true | Set to `false` to hide the column's filter. | same | ☑ done |
| `filterType` | `FilterType` |  | Which filter the column shows. Default: `'number'` or `'date'` from `dataType`, otherwise `'text'`. | same | ☑ done (twins `NumberDateFilters`) |
| `filterOptions` | `ReadonlyArray<string>` |  | Static options for the set filter. Client grids derive them from data when omitted. | same | ☑ done |
| `hideable` | `boolean` | true | Set to `false` to stop users hiding the column. | same | ☑ done (columns.test) |
| `renamable` | `boolean` |  | With `columnRenaming`, whether users can rename the column. Default: `true` when `header` is a string. | same | ☑ done (twin `ColumnRename`) |
| `lockPosition` | `boolean` |  | Keeps the column at its position: it cannot be dragged and others cannot be dropped past it. | same | ☑ done (e2e `locked column cannot be moved or passed`) |
| `exportable` | `boolean` | true | Set to `false` to leave the column out of CSV/Excel exports and copied rows. | same | ☑ done (export unit twins; used by `exportData`) |
| `valueFormatter` | `BivariantFn<[value: unknown, row: unknown], string>` |  | Formats the value for display, copy and export. | same | ☑ done (misc, export, RowGrouping tests) |
| `exportValue` | `BivariantFn<[value: unknown, row: unknown], ExportCellValue>` |  | Overrides the value written to CSV/Excel and copied. | same | ☑ done (export unit twins; used by `exportData`) |
| `dataType` | `'text' \| 'number' \| 'date' \| 'boolean'` |  | Marks the value as numeric for default alignment, filters and Excel output. | same | ☑ done (EditingCore, editParse tests) |
| `editable` | `boolean \| BivariantFn<[row: unknown], boolean>` |  | Lets users edit this column's cells. A function decides per row (it gets the app's source row). Group rows, auto-created tree parents and server group rows are never editable. | same | ☑ done (editing twins) |
| `editor` | `'text' \| 'number' \| 'select' \| 'date' \| 'checkbox' \| ComponentType<CellEditorProps>` |  | Built-in editor, or your own component. Default: from `dataType` (number → 'number', date → 'date', boolean → 'checkbox', otherwise 'text'). | `ComponentType<CellEditorProps>` → Vue `Component` receiving `CellEditorProps` as props (`onChange`/`onCommit`/`onCancel` can be declared as props **or** emits `change`/`commit`/`cancel`) | ☑ done (editing twins; custom component per `CellEditorProps`) |
| `editorOptions` | `ReadonlyArray<{ label: string; value: unknown }>` |  | Choices for the 'select' editor (also passed to custom editors as `options`). | same | ☑ done (editing twins) |
| `validate` | `BivariantFn<[value: unknown, row: unknown], string \| null \| undefined>` |  | Returns an error message to block an edit, or null/undefined to accept it. Runs on commit and for each pasted value. | same | ☑ done (editing twins) |
| `valueParser` | `BivariantFn<[text: string, row: unknown], unknown>` |  | Turns pasted or typed text into the column's value. Default: by editor type (numbers accept `1234.5` and the locale's format). | same | ☑ done (editing twins) |
| `aggregation` | `AggregationKind \| BivariantFn<[values: unknown[]], unknown>` |  | How the column is summarized in group rows, tree parents and footer totals (`showFooterTotals`): a built-in kind, or a function that gets the values and returns the summary. | same | ☑ done (grouping twins) |
| `headerBgColor` | `string` |  | Background of the column's header cell: any CSS colour (React 4.4). | same | ☑ done (twin `ColumnColors`) |
| `cellBgColor` | `string \| BivariantFn<[value: unknown, row: unknown], string \| null \| undefined>` |  | Background of the column's data cells: one colour, or a function of the value and source row; not group rows or footer totals; hover, selection and ranges show over it (React 4.4). | same | ☑ done (twin `ColumnColors`, `e2e/column-colors`) |
| `fit` | `boolean` |  | Set to `false` to keep the column at its own width when columns are sized to fit (`fitColumns`). @default true. React 4.5. | same | ☑ done (twin `FitColumns`) |

### `CellEditorProps` (custom editor contract)

| Prop | Type | Req | Description | Status |
| --- | --- | --- | --- | --- |
| `value` | `unknown` | ✔ | The current draft value. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |
| `row` | `unknown` | ✔ | The app's source row object, without edits applied. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |
| `columnId` | `string` | ✔ | Id of the column being edited. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |
| `onChange` | `(value: unknown) => void` | ✔ | Updates the draft value. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |
| `onCommit` | `(move?: EditMove) => void` | ✔ | Commits the current draft. `move` says where focus goes next, as Enter or Tab would. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |
| `onCancel` | `() => void` | ✔ | Discards the draft and closes the editor. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |
| `error` | `string` |  | Validation or save error to show. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |
| `options` | `ReadonlyArray<{ label: string; value: unknown }>` |  | `meta.editorOptions`, for select-like editors. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |
| `ariaLabel` | `string` | ✔ | Accessible name for the input, e.g. "Edit Price". Put it on the focusable element. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |
| `initialText` | `string` |  | Text that started the edit when the user typed a character; the editor should start with it. | ☑ done (Phase 4.8; custom editors in `CellEditing`/`EditingReviewFixes` twins) |

### `useDataGrid()` return (`DataGridInstance<TData>`)

Vue: composable `useDataGrid(options)` returns a `shallowReactive` object with these same member names (so `grid.rows`, `grid.config` read reactively in templates and `computed`). `table` is the `@tanstack/vue-table` instance. `options` accepts a plain object, a reactive object, or a getter (`MaybeRefOrGetter`).

| Member | Type | Description | Status |
| --- | --- | --- | --- |
| `table` | `ReactTable<GridFeatures, TData>` | The underlying TanStack Table instance. | ☑ done (all React tests have passing Vue twins, same names) |
| `rows` | `GridRow<TData>[]` | The rows to render, in display order: data rows plus group rows when grouped. Collapsed rows are left out. With `pagination`, only the current page's rows. | ☑ done (all React tests have passing Vue twins, same names) |
| `pagination` | `GridPaginationApi \| null` | Pagination state and actions, or null without `pagination` (or with `fetchGroups` / `dataSource`). | ☑ done (Phase 4.14; `Pagination` twins) |
| `config` | `GridConfig` | The current layout. | ☑ done (all React tests have passing Vue twins, same names) |
| `configApi` | `GridConfigApi` | Layout state and actions. Undo and redo are in `history`. | ☑ done (all React tests have passing Vue twins, same names) |
| `history` | `GridHistory` | Undo and redo for edits and layout changes, on one timeline. | ☑ done (all React tests have passing Vue twins, same names) |
| `columnTree` | `ColumnNode[]` | Column hierarchy in the current display order. | ☑ done (all React tests have passing Vue twins, same names) |
| `columnIndex` | `Map<string, ColumnNode>` | Every column and column group by id, as nodes of `columnTree`. | ☑ done (all React tests have passing Vue twins, same names) |
| `getColumnInfo` | `(id: string) => ColumnInfo \| undefined` | A column's definition details (label, meta, parent group), or undefined for an unknown id. | ☑ done (all React tests have passing Vue twins, same names) |
| `getLabel` | `(id: string) => string` | A column's plain-text label: the title the user gave it, else `meta.label`, else a string `header`, else the id. | ☑ done (all React tests have passing Vue twins, same names) |
| `data` | `DataState` | Loading state and actions for the rows. | ☑ done (all React tests have passing Vue twins, same names) |
| `selection` | `RowSelectionApi & { /** How many rows are selected; undefined when every row is selected and the server total is unknown. */ count: number \| undefined; /** The selected rows' data (on the server, only the loaded rows). */ selectedRows: () => TData[]; /** Checkbox state; with tree data a parent is `mixed` when some of its rows are selected. */ checkState: (id: string) => 'checked' \| 'mixed' \| 'unchecked'; }` | Row selection state and actions. | ☑ done (all React tests have passing Vue twins, same names) |
| `tree` | `(TreeState<TData> & { expandAll: () => void; collapseAll: () => void }) \| null` | Tree data state, or null when `treeData` isn't set. | ☑ done (all React tests have passing Vue twins, same names) |
| `allRowIds` | `string[]` | Every selectable data row id: all tree nodes, all filtered rows when grouped (collapsed ones too), else the rows. | ☑ done (all React tests have passing Vue twins, same names) |
| `isGroupRow` | `(row: GridRow<TData>) => boolean` | True for a group header row. | ☑ done (all React tests have passing Vue twins, same names) |
| `serverGroups` | `Omit<ServerGroupsApi<TData>, 'tree'> \| null` | Server grouping state (`fetchGroups` + `fetchPage` while grouped), else null. | ☑ done (all React tests have passing Vue twins, same names) |
| `groupingEnabled` | `boolean` | Row grouping is available (off with `treeData` or `renderDetail`). | ☑ done (all React tests have passing Vue twins, same names) |
| `grouped` | `boolean` | Rows are currently grouped. | ☑ done (all React tests have passing Vue twins, same names) |
| `actions` | `GridActions` | Layout actions: move, pin, align, hide, filter, sort, group and reset columns. | ☑ done (all React tests have passing Vue twins, same names) |
| `views` | `ViewsApi` | Saved views: the list, the active one, and actions to apply, save, rename or delete them. | ☑ done (all React tests have passing Vue twins, same names) |
| `locale` | `GridLocale` | The UI text in use: English merged with the `locale` option. | ☑ done (all React tests have passing Vue twins, same names) |
| `options` | `UseDataGridOptions<TData>` | The options `useDataGrid` was called with. | ☑ done (all React tests have passing Vue twins, same names) |
| `editing` | `GridEditingApi<TData>` | Cell editing state and actions. | ☑ done (all React tests have passing Vue twins, same names) |

### `GridActions` (`grid.actions`)

| Member | Type | Description | Status |
| --- | --- | --- | --- |
| `moveColumn` | `(activeId: string, overId: string) => boolean` | Moves a column (or column group) to where `overId` is. Returns `false` when the move isn't allowed (a locked or unmovable column, or a different parent group). | ☑ done (all React tests have passing Vue twins, same names) |
| `canMoveColumn` | `(id: string) => boolean` | Whether the user may drag this column (`movable` isn't `false` and it isn't `lockPosition`). | ☑ done (header drag) |
| `pinColumn` | `(id: string, side: PinSide \| false) => void` | Pins a column (or group) to a side, or unpins it with `false`. | ☑ done (all React tests have passing Vue twins, same names) |
| `cyclePin` | `(id: string) => void` | Steps a column's pinning: unpinned → left → right → unpinned. | ☑ done (all React tests have passing Vue twins, same names) |
| `getPinSide` | `(id: string) => PinSide \| false` | The side a column is pinned to, or `false`. | ☑ done (all React tests have passing Vue twins, same names) |
| `setAlign` | `(id: string, target: 'cell' \| 'header', align: Align) => void` | Sets a column's cell or header alignment. | ☑ done (all React tests have passing Vue twins, same names) |
| `renameColumn` | `(id: string, label: string \| undefined) => void` | Gives a column another title; `undefined` or an empty one restores the original. | ☑ done (twin `ColumnRename`) |
| `getAlign` | `(id: string) => Required<AlignmentConfig>` | A column's current cell and header alignment, including defaults. | ☑ done (twins `alignment independence`) |
| `setVisibility` | `(ids: string[], visible: boolean) => void` | Shows or hides columns. Groups apply to their leaf columns; columns with `hideable: false` aren't hidden. | ☑ done (all React tests have passing Vue twins, same names) |
| `setColumnFilter` | `(id: string, value: ColumnFilterValue \| undefined) => void` | Sets a column's filter; `undefined` clears it. | ☑ done (all React tests have passing Vue twins, same names) |
| `clearFilters` | `() => void` | Clears every column filter and the quick search. | ☑ done (all React tests have passing Vue twins, same names) |
| `setGlobalFilter` | `(value: string) => void` | Sets the quick search text. | ☑ done (all React tests have passing Vue twins, same names) |
| `setSorting` | `(sorting: SortingState) => void` | Replaces the sorting. | ☑ done (all React tests have passing Vue twins, same names) |
| `toggleSidebar` | `(open?: boolean) => void` | Opens or closes the sidebar; toggles it when `open` is omitted. Not recorded for undo. | ☑ done (all React tests have passing Vue twins, same names) |
| `setDensity` | `(density: Density) => void` | Sets the row density. | ☑ done (all React tests have passing Vue twins, same names) |
| `setGrouping` | `(grouping: string[]) => void` | Sets the grouped column ids, outermost first; `[]` ungroups. | ☑ done (all React tests have passing Vue twins, same names) |
| `setColumnSizes` | `(sizes: Record<string, number>) => void` | Sets the width of the given columns, in pixels. Other columns keep theirs. | ☑ done (all React tests have passing Vue twins, same names) |
| `resetColumn` | `(id: string) => void` | Resets a column's (or group's) title, width, visibility, alignment and pinning to the defaults. | ☑ done (all React tests have passing Vue twins, same names) |
| `resetColumns` | `() => void` | Resets the whole layout, like `ref.resetConfig()`. | ☑ done (all React tests have passing Vue twins, same names) |

### `DataState` (`grid.data`)

| Member | Type | Description | Status |
| --- | --- | --- | --- |
| `status` | `InfiniteStatus` | `'loading'` for the first page, `'loadingMore'` for later ones, `'error'` after a failure. Client data is always `'success'`. | ☑ done (all React tests have passing Vue twins, same names) |
| `error` | `unknown` | The last loading error, or a falsy value. | ☑ done (all React tests have passing Vue twins, same names) |
| `hasNextPage` | `boolean` | Whether more rows can be loaded. Always `false` for client data. | ☑ done (all React tests have passing Vue twins, same names) |
| `isFetching` | `boolean` | A request is in flight. | ☑ done (all React tests have passing Vue twins, same names) |
| `totalCount` | `number \| undefined` | Total rows if known: the data length on the client, the server's `totalCount` otherwise. | ☑ done (all React tests have passing Vue twins, same names) |
| `isServer` | `boolean` | The rows come from `fetchPage` or `dataSource`. | ☑ done (all React tests have passing Vue twins, same names) |
| `fetchNextPage` | `() => void` | Loads the next page. Does nothing for client data. | ☑ done (all React tests have passing Vue twins, same names) |
| `retry` | `() => void` | Loads again after an error. | ☑ done (all React tests have passing Vue twins, same names) |
| `refresh` | `() => void` | Reloads the server rows from the first page. Does nothing for client data. | ☑ done (all React tests have passing Vue twins, same names) |

### `GridEditingApi` (`grid.editing`)

| Member | Type | Description | Status |
| --- | --- | --- | --- |
| `mode` | `'cell' \| 'row'` | The `editMode` in use. | ☑ done (all React tests have passing Vue twins, same names) |
| `active` | `{ rowId: string; columnId: string } \| null` | The cell whose editor has focus, or null. | ☑ done (all React tests have passing Vue twins, same names) |
| `activeRowId` | `string \| null` | Row mode: the row being edited, or null. | ☑ done (all React tests have passing Vue twins, same names) |
| `isEditable` | `(row: GridRow<TData>, columnId: string) => boolean` | Whether the user may edit this cell (`meta.editable`; never group or filler rows). | ☑ done (all React tests have passing Vue twins, same names) |
| `start` | `(rowId: string, columnId: string, initialText?: string) => void` | Opens the editor on a cell (or its row in row mode). `initialText` starts the draft with typed text. | ☑ done (all React tests have passing Vue twins, same names) |
| `stop` | `(options?: { cancel?: boolean }) => void` | Closes the editor: commits by default, or discards with `{ cancel: true }`. | ☑ done (all React tests have passing Vue twins, same names) |
| `commit` | `(move?: EditMove) => void` | Commits the draft, then moves focus as Enter or Tab would (`move`). | ☑ done (all React tests have passing Vue twins, same names) |
| `getDraft` | `(rowId: string, columnId: string) => unknown` | The draft value of a cell being edited. | ☑ done (all React tests have passing Vue twins, same names) |
| `setDraft` | `(rowId: string, columnId: string, value: unknown) => void` | Updates the draft value of a cell being edited. | ☑ done (all React tests have passing Vue twins, same names) |
| `getError` | `(rowId: string, columnId: string) => string \| undefined` | Validation or save error for a cell, if any. | ☑ done (all React tests have passing Vue twins, same names) |
| `getStatus` | `(rowId: string, columnId: string) => 'saving' \| 'saved' \| undefined` | Save state of a cell while `onCellEdit` runs (`'saving'`) and just after it succeeds (`'saved'`). | ☑ done (all React tests have passing Vue twins, same names) |
| `paste` | `(text: string) => void` | Pastes TSV text at the range or focused cell, as the paste event does. | ☑ done (all React tests have passing Vue twins, same names) |
| `clear` | `() => void` | Clears the range or focused cell, as Delete does. | ☑ done (all React tests have passing Vue twins, same names) |

### `GridPaginationApi` (`grid.pagination`)

| Member | Type | Description | Status |
| --- | --- | --- | --- |
| `pageCount` | `number \| undefined` | Number of pages, when known (client data, or `fetchPage` returned `totalCount`). | ☑ done (all React tests have passing Vue twins, same names) |
| `rowCount` | `number \| undefined` | Rows across all pages, when known. | ☑ done (all React tests have passing Vue twins, same names) |
| `canPreviousPage` | `boolean` | Whether there is a page before this one. | ☑ done (all React tests have passing Vue twins, same names) |
| `canNextPage` | `boolean` | Whether there is a page after this one. | ☑ done (all React tests have passing Vue twins, same names) |
| `setPagination` | `(next: Partial<PaginationState>) => void` | Goes to a page and/or changes the page size. | ☑ done (Phase 4.14; `Pagination` twins) |

### `HotkeysOptions`

| Member | Type | Description | Status |
| --- | --- | --- | --- |
| `enabled` | `boolean` | Set to `false` to turn off the grid's keyboard handling: shortcuts and arrow-key navigation. | ☑ done (MasterDetail, PasteClear, misc tests) |
| `bindings` | `Partial<Record<GridHotkeyAction, string \| null>>` | Override or disable (`null`) individual shortcuts by action id. | ☑ done (MasterDetail, PasteClear, misc tests) |

### `SidebarOptions`

| Member | Type | Description | Status |
| --- | --- | --- | --- |
| `enabled` | `boolean` | Whether the sidebar (and its toolbar toggle) is available. It starts closed unless `initialConfig.sidebarOpen` is true. | ☑ done (Phase 4.5) |
| `position` | `'left' \| 'right'` | Which side of the grid the sidebar opens on. | ☑ done (Phase 4.5) |
| `columns` / `filters` / `views` | `boolean` | Turn each tab on (React 3.0): only Columns by default; one tab hides the tab strip; none means no sidebar or toggle. Resolver `components/Sidebar/sidebarTabs.ts` (copied, drift `same`). | ☑ done (`SidebarTabs.test` twin, 11 tests) |
| `tabs` | `SidebarTab[]` | The order of the tabs; a listed tab is on unless its flag is `false`. | ☑ done (Phase 4.5; `SidebarTabs.test`) |
| `defaultTab` | `SidebarTab` | The tab shown first. Default: the first tab shown. | ☑ done (Phase 4.5; `SidebarTabs.test`) |

### `TreeDataCommonOptions` (`treeData`; plus one of `getDataPath` / `getChildren` / `getParentId`, and `getLabel`)

| Member | Type | Description | Status |
| --- | --- | --- | --- |
| `column` | `{ /** Header text. Default: the locale's `treeColumn` ("Group"). */ header?: string; /** Column width in pixels. */ size?: number; /** Smallest width the user can resize the column to. */ minSize?: number; /** Show the number of children after a parent's label. */ showChildCount?: boolean; /** Custom label content; indentation and the expand button are added around it. */ renderLabel?: (row: GridRow<TData>, label: string) => ReactNode; }` | The automatic tree column (id `dg-tree`). | ☑ done (TreeData, treeColumns tests) |
| `defaultExpanded` | `number` | How many levels start expanded: 0 = none (default), 1 = top level, -1 = all. | ☑ done (`TreeData` twins) |
| `isOpenByDefault` | `(row: TData, depth: number) => boolean` | Decide per row whether it starts expanded. Overrides `defaultExpanded`. | ☑ done (tree unit twins) |
| `excludeChildrenWhenFiltering` | `boolean` | By default, when a parent matches a filter all of its children are shown. Set this to show only the children that match too (ancestors of matches are always kept). | ☑ done (PropCoverage) |
| `selectDescendants` | `boolean` | Selecting a parent selects all its descendants. Default true. | ☑ done (PropCoverage) |

### `<DataGridThemeProvider>`

| Prop | Type | Description | Vue | Status |
| --- | --- | --- | --- | --- |
| `theme` | `ThemeInput` | Theme for every grid below. A grid's own `theme` wins | prop | ☑ done (Phase 4.15; `ThemeProvider` tests, `visual.spec`) |
| `colorMode` | `ColorMode` | Default mode for grids below | prop | ☑ done (Phase 4.15; `ThemeProvider` tests, `visual.spec`) |
| `density` | `Density` | Default density for grids below | prop | ☑ done (kept as in React: shadowed by the grid's config density; DECISIONS 4.15) |
| `children` | `ReactNode` | | default slot | ☑ done (default slot) |

---

## 3. Hooks → composables

Public hooks are `useDataGrid` and `useGridInfiniteQuery`, specified above. The internal hooks below become internal composables in the same file and folder as React's (CLAUDE.md), and each keeps the behaviour of its React source.

| React hook (file) | Responsibility | Vue composable | Status |
| --- | --- | --- | --- |
| `useDataGrid` (`core/useDataGrid.ts`) | Column model, config, data modes, sort/filter, selection, grouping, tree, views, editing, history | `useDataGrid` | ☑ done (all React tests have passing Vue twins, same names) |
| `useGridConfig` (`features/persistence/useGridConfig.ts`) | Controlled/uncontrolled config, undo/redo stack, storage load/save (debounced), `onConfigChange` meta, schema upgrade | `useGridConfig` | ☑ done (twin `useGridConfig.test.ts`) |
| `useViews` (`features/persistence/views.ts`) | Saved views: apply/save/rename/delete/default, built-in read-only views, "modified" detection | `useViews` | ☑ done (twin `views.test.ts`) |
| `useInfiniteRows` (`features/infinite/useInfiniteRows.ts`) | `fetchPage` paging, cursor compare by value (`sameCursor`), abort on query change, out-of-order responses, refresh/retry, pagination mode | `useInfiniteRows` | ☑ done (twin `useInfiniteRows.test.ts`) |
| `useRowSelection` (`features/selection/useRowSelection.ts`) | Id-keyed selection, `mode:'all'` + `excludedIds`, O(1) check state, tree descendants, group leaves | `useRowSelection` | ☑ done (twin `selection.test.ts`) |
| `useTreeData` / `useTreeModel` / `useTreeColumns` (`features/tree/*`) | Tree from `getDataPath`/`getChildren`/`getParentId`, filler parents, parent aggregates, tree filtering, `SET_LEAF_READER` | same names | ☑ done (all React tests have passing Vue twins, same names) |
| `useRowGrouping` (`features/grouping/useRowGrouping.ts`) | Client grouping, `groupDefaultExpanded`, blanks → "(Blank)", aggregates | `useRowGrouping` | ☑ done (copied byte-for-byte) |
| `useServerGroups` (`features/grouping/useServerGroups.ts`) | Lazy paged server groups, render-driven loading, `JSON.stringify(path)` keys, `serverGroupExpandingFeature` | `useServerGroups` | ☑ done (all React tests have passing Vue twins, same names) |
| `useCellEditing` (`features/editing/useCellEditing.ts`, 768 lines) | Cell/row edit modes, drafts, validate, parse, async save states, paste/clear, edit overlay, undo integration | `useCellEditing` | ☑ done (all React tests have passing Vue twins, same names) |
| `useCellRange` (`features/range/useCellRange.ts`) | Click-drag / Shift+click / Shift+arrow ranges, copy | `useCellRange` | ☑ done (pure helpers, twin `clipboard.test.ts`) |
| `useFillHandle` (`features/fill/useFillHandle.ts`) | Drag fill, Mod+D fill down, one undo step, `source:'fill'` | `useFillHandle` | ☑ done (Phase 4.8; composable, drift-exempt) |
| `useRowDrag` (`features/rowDrag/useRowDrag.ts`) | Pointer + keyboard row drag, auto-scroll, drop slots, tree "inside", `canDropRow`, announcements | `useRowDrag` | ☑ done (Phase 4.12) |
| `useMasterDetail` (`features/detail/useMasterDetail.tsx`) | Expand column, `hasDetail`, single/multiple, detail height, focus in/out of panel | `useMasterDetail` | ☑ done (Phase 4.11) |
| `useGridVirtualizer` (`features/virtual/useGridVirtualizer.ts`) | Row + column virtualization, dynamic row height, overscan, `scrollPaddingEnd` from sticky stacks | `useGridVirtualizer` (`@tanstack/vue-virtual`) | ☑ done (PropCoverage, e2e) |
| `useStickyStacks` (`features/pinnedRows/useStickyStacks.ts`) | Measures header + pinned top/bottom stacks | `useStickyStacks` (ResizeObserver, SSR-guarded) | ☑ done (pinned-rows e2e) |
| `useGridHotkeys` (`features/hotkeys/useGridHotkeys.ts`) | Configurable shortcuts on the document with target filtering (`isGridTarget`, `[data-dg-drag-handle]`), arrow/Home/End/PageUp/PageDown/Enter/Escape/F2 navigation keys | `useGridHotkeys` (`@tanstack/vue-hotkeys`) | ☑ done (Phase 4.17; ApiRenames hotkey twin, Hotkeys page, cleanup test) |
| `useWarnOnce` (`core/warnOnce.ts`) | Dev-only warnings | `useWarnOnce` | ☑ done (Pagination and ServerGrouping "warns once" twins) |
| `useLocale` / `useThemeContext` / grid UI context | Context readers | `inject` helpers (§4) | ☑ done (inject helpers) |

---

## 4. Context providers → provide/inject

| React context | Provides | Consumers | Vue (same module as React's provider) | Status |
| --- | --- | --- | --- | --- |
| `ThemeContext` (`theme/ThemeProvider.tsx`) | `{ theme?, colorMode?, density? }` | `DataGrid` (merged under its own props) | `DataGridThemeKey: InjectionKey<ThemeContextValue>`, default `{}` | ☑ done (Phase 4.15) |
| `LocaleContext` (`features/i18n/LocaleProvider.tsx`) | merged `GridLocale` (default `en`) | every component with UI text | `LocaleKey` | ☑ done (provideLocale/useLocale) |
| `GridUiContext` (`components/GridContext.tsx`) | grid instance, UI props, virtualizer, refs, focus/range/editing/drag state shared across header, body, menus and sidebar | all internal components | `GridUiKey`, with `useGridUi()` throwing outside a grid | ☑ done (all React tests have passing Vue twins, same names) |

---

## 5. Behaviours

Each row is ported from the named React source and verified by the ported tests in §7. Component tests use `@vue/test-utils`; things jsdom can't do are covered by e2e.

| Area | Behaviour (as implemented in React) | React source | Status |
| --- | --- | --- | --- |
| **Data modes** | Client `data`; server `fetchPage` (infinite); external `dataSource`; tree data; server grouping. `manualSorting`/`manualFiltering` default to true for server data. `loadMoreThreshold` (10); `onScrollEnd` fires once at the end | `core/useDataGrid.ts`, `features/infinite` | ☑ done (component tests) |
| **Pagination** | `pagination` with pager, `pageSizeOptions`, `pageSize` 25 by default with pagination, page index sent to `fetchPage`, dev warning and ignored with `fetchGroups`/`dataSource` | `features/pagination` | ☑ done (Phase 4.14; `Pagination` twins, `pagination.spec`) |
| **Virtualization** | Rows + columns, `overscan` 8, `columnOverscan` 2, `dynamicRowHeight`, `scrollToRow`, sticky header and pinned stacks | `features/virtual`, `components/Body/VirtualBody.tsx` | ☑ done (all React tests have passing Vue twins, same names) |
| **Sorting** | Multi-sort (priority order), `sortable:false`, `onSortChange`, sort indicator | `features/sort` | ☑ ported (`DataGridBehaviour` sorting twins, e2e `grid.spec` sorting) |
| **Filtering** | Text/number/date/set filters (object values `{kind, op, value}`), floating filter row (debounced), global quick filter (debounced), filter chips, highlight matches, `getFilterOptions` with abort and other columns' filters, set options derived on the client, `null` never matches a number filter | `features/filter` | ☑ done (editors, floating row, chips, server options 4.3; global search 4.5). "Highlight matches" has no code in React at 47b1c58, so nothing to port |
| **Columns** | Header groups (nested `columns`; a column outside any group spans every header row with its label centred, React 4.3), drag reorder with `movable`/`lockPosition`/same-parent rule, resize + debounced `onColumnSizingChange`, autosize, pin left/right (`pinnable`) + cycle, show/hide (`hideable`), per-column cell and header alignment, `defaultColumn`, system columns (`__` ids, `dg-tree`) | `core/columnTree.ts`, `core/columns.ts`, `features/dnd`, `features/resize` | ☑ done (Phase 4.2; show/hide in the sidebar 4.5) |
| **Header menu** | Sort/pin/align/hide/group/autosize/reset items, `getContextMenuItems` (`kind:'header'`), keyboard-operable menu with `menuitem`/`menuitemcheckbox` | `components/Header/HeaderMenu.tsx`, `components/Menu` | ☑ done (`HeaderMenu.vue`, `Menu/Menu.vue`, `Menu/Popover.vue`; the filter item opens the filter popover from Phase 4.3) |
| **Cell menu** | `cellContextMenu`: right-click, ContextMenu key or Shift+F10; `getContextMenuItems` (`kind:'cell'`) | `features/menu/CellMenu.tsx` | ☑ done (Phase 4.5) |
| **Sidebar** | Columns tab (tree with reorder, visibility, pin), filters tab, views tab, row-groups section; `position`, `tabs`, `defaultTab`, `enabled`; open state in config | `components/Sidebar` | ☑ done (Phase 4.5: columns tree with reorder, visibility and pin; filters; views; row-groups section) |
| **Toolbar** | Search, views, undo/redo, density, export (the sidebar toggle is deprecated since React 4.6 / Vue 2.6: the sidebar's strip, `sidebar.buttons` and `ref.openSidebar` replace it); `showToolbar`; `toolbar(default)` override; `toolbarControls` (only search by default; hidden controls' shortcuts still work) | `components/Toolbar` | ☑ done (Phase 4.5; `toolbarControls` with the 2.0 twins) |
| **Selection** | none/single/multiple, checkbox column rules (`checkboxSelection` unset vs true), `isRowSelectable`, select all across pages (`mode:'all'`), tri-state for tree/groups, `onSelectionChange(state, rows)` | `features/selection`, `features/grouping/groupSelection.ts` | ☑ done (all React tests have passing Vue twins, same names) |
| **Cell range & clipboard** | Range by drag, Shift+click, Shift+arrows; copy as TSV (range → selected rows → focused cell); `copyHeaders`; data rows in display order (collapsed groups included) | `features/range` | ☑ done (e2e `copies a cell range as TSV`) |
| **Editing** | Built-in editors text/number/select/date/checkbox + custom component; `editable` (bool/fn), `validate`, `valueParser` (locale-aware numbers), typing starts edit with `initialText`, F2/Enter, Enter/Shift+Enter/Tab/Shift+Tab moves, Escape cancels, async save with saving/saved/error states and revert on reject, `editSaveFailed`, row mode with batch save, `startEditing`/`stopEditing` | `features/editing` | ☑ done (Phase 4.8) |
| **Paste / clear** | Paste TSV from Excel/Sheets at range or focus (validated per value), Delete clears the range, batches through `onCellsEdit` or per-cell `onCellEdit` | `features/editing/pastePlan.ts`, `useCellEditing.ts` | ☑ done (`PasteClear` twins, e2e paste) |
| **Fill handle** | Corner handle drag to fill, Mod+D, `classNames.fillHandle` | `features/fill` | ☑ done (Phase 4.8) |
| **Undo/redo** | One timeline for edits and layout changes (sequence counter); toolbar, hotkeys and ref; undo decides "row is gone" from the data source | `features/editing/editHistory.ts`, `useGridConfig.ts` | ☑ done (layout 4.7; edits on the same timeline 4.8, `EditUndo` twins) |
| **Row grouping & aggregation** | Group panel drop zone (`showGroupPanel`; a header lands where it's dropped among the chips; chips reorder by pointer or keyboard and are removed by dragging them out, React 4.2), group from menu or sidebar, `groupDefaultExpanded`, "(Blank)" group, built-in and custom aggregations, footer totals (`showFooterTotals`), off with `treeData`/`renderDetail`, `toggleGroupRow` | `features/grouping` | ☑ done (Phase 4.9) |
| **Server grouping** | `fetchGroups` level by level and paged ("load more" rows), group status rows that fetch on mount, last level loads rows through `fetchPage` + `groupKeys`, aggregates from the server | `features/grouping/useServerGroups.ts`, `serverGroups.ts`, `GroupStatusRow.tsx` | ☑ done (Phase 4.9) |
| **Tree data** | 3 input styles, filler rows, `defaultExpanded`/`isOpenByDefault`, `excludeChildrenWhenFiltering`, `selectDescendants`, child count, `renderLabel`, aggregates, `treegrid` keyboard (left/right collapse/expand, `aria-level`) | `features/tree` | ☑ done (Phase 4.10) |
| **Master-detail** | Expand column, `hasDetail`, `detailHeight` auto/fixed, `detailExpandMode`, `onDetailExpandedChange`, `setDetailExpanded`, keyboard into and out of the panel, nested grids (bounded `[data-dg-detail]` checks), `aria-expanded` on the button, panel in a spanning `gridcell` | `features/detail` | ☑ done (Phase 4.11; `MasterDetail` twins, `master-detail.spec`) |
| **Row drag** | Grip per row (`[data-dg-drag-handle]`), pointer and keyboard (Space + arrows), drop before/after/inside (tree), `canDropRow`, no drop into own descendants, disabled while sorted or grouped, drag preview, announcements | `features/rowDrag` | ☑ done (Phase 4.12; `RowDrag` twins, `row-drag.spec`) |
| **Pinned rows** | `pinnedTopRows`/`pinnedBottomRows`: sticky, rendered with column renderers, excluded from sort/filter/paging/selection/editing/export | `features/pinnedRows` | ☑ done (Phase 4.13; `PinnedRows` twins, `pinned-rows.spec`) |
| **Export** | CSV and XLSX (`write-excel-file`), scope selected/loaded/all, `fetchAllForExport` with progress and cancel, `exportable`, `exportValue`, `valueFormatter`, collapsed groups export their leaves, export menu, `onExport` with resolved scope | `features/export` | ☑ done (all React tests have passing Vue twins, same names) |
| **Persistence & views** | Views panel (React 4.3): compact rows with a check on the current view, Default/Built-in tags, modified dot, icon actions on hover or focus named "<action> <view>", in-place rename (Enter saves, Escape cancels), two-click delete, Save button for unsaved changes. `storage` adapters (sync/async), `storageKey` (`<key>:config`, `<key>:views`), `configVersion` + `migrate`, internal `SCHEMA` migrations, `upgradeSchema` before merge, `exportConfig`/`importConfig` (invalid JSON ignored), built-in read-only views, default view, `configsEqual` ignoring `schemaVersion`, SSR never touches storage | `features/persistence` | ☑ done (Phase 4.7: storage, `v-model:config`, views tab; Vue-only `ConfigModel.test.ts`) |
| **Keyboard & a11y** | `role=grid`/`treegrid`, `aria-rowindex`/`colindex`/`selected`/`expanded`/`level`/`busy`/`colspan`, roving focus (moves in rAF), arrows (mirrored in RTL), Home/End, PageUp/PageDown, Enter, Escape, F2, configurable hotkeys + `hotkeys.enabled`, shortcuts dialog (Shift+/) with platform-formatted keys, live-region `Announcer` (rendered only when something announces), `aria-label` from locale | `DataGrid.tsx`, `features/hotkeys`, `components/Announcer.tsx`, `components/Overlay/ShortcutsDialog.tsx` | ☑ done (Phase 4; a11y.spec covers every page with a grid) |
| **Overlays / states** | Loading skeleton, `loadingState`, empty state, error state with retry, saving/busy flags | `components/Overlay` | ☑ done (all React tests have passing Vue twins, same names) |
| **Render errors** | Per-cell error boundary, error mark, `onRenderError(error, {rowId, columnId})` | `components/Body/CellErrorBoundary.tsx` | ☑ ported (`CellErrorBoundary` twins; `render-error` event) |
| **i18n / RTL** | `locale` merge over `en` (162 keys), `dir='rtl'` mirrors layout and arrow keys | `features/i18n` | ☑ done (Phase 4.16; `LocaleProp` tests, `grid.spec` RTL pin) |
| **Theming** | `theme` (full or overrides with `base`), presets, `colorMode`, densities (compact 28/32/8, standard 36/40/12, comfortable 48/52/16), `rowHeight` override, `--dg-*` CSS vars on root, `data-dg-theme`/`data-dg-mode`/`data-dg-density` | `theme/*` | ☑ done (Phase 4.15; `ThemeProvider` tests, `visual.spec`) |
| **SSR** | No DOM globals at module scope; renders client, server (no fetch) and grouped/RTL/themed grids; no storage on the server; isomorphic layout effect | `tests/ssr/ssr.test.tsx` | ☑ done (Phase 4.17; `ssr.test`, first loads and storage reads skipped on the server) |
| **Performance** | Throttled scroll/pointer handlers, debounced config save, filter and sizing callbacks, O(1) per-row checks, perf bench | `bench/run.ts` | ☑ done (throttling, debouncing and O(1) row checks; React's speed twins pass; `bench/run.ts` copied (drift `patch`), `pnpm --filter @gridwise/vue bench`: all 11 cases under budget) |
| **Touch / pointer** | Pointer events for resize, range, fill and row drag; dnd-kit pointer sensor with a 6 px activation distance | various | ☑ done (dnd-kit pointer sensor 6 px, resize, range, fill, row drag) |

---

## 6. Styling

| Item | React | Vue | Status |
| --- | --- | --- | --- |
| Stylesheet | `src/styles.css` → Tailwind v4 (theme + utilities, no preflight, `@layer theme, base, components, utilities`) → `dist/styles.css`, 4 kB budget | Same source; `@source` scans `.vue`; same output rules (D8) | ☑ done (build output tested; `styles.css` + `style.css` exports) |
| Utility classes | Inline in markup (`bg-dg-header`, `text-dg-muted`, `border-dg-border`, `rounded-dg`, …) | Identical strings in templates | ☑ done (visual e2e) |
| Component classes | `.dg-root`, `.dg-cell`, `.dg-cell-content`, `.dg-row`, `.dg-pinned-start`, `.dg-pinned-end`, `.dg-sticky`, `.dg-sr`, `.dg-skeleton`, `.dg-detail`, `.dg-editor`, `.dg-editor-wrap`, `.dg-edit-msg`, `.dg-fill-handle`, `.dg-drag-handle`, `.dg-drag-preview`, `.dg-range`, `.dg-overlay`, `.dg-selected`, `.dg-tab-*`, `.dg-panel-*`, `.dg-shortcuts-title`, `.dg-export-scope`, `.dg-export-format` | Same | ☑ done (visual e2e) |
| CSS variables (26 tokens + 3 density) | `--dg-bg --dg-header-bg --dg-header-text --dg-border --dg-row-hover --dg-row-selected --dg-row-stripe --dg-range-bg --dg-range-border --dg-text --dg-text-muted --dg-accent --dg-accent-text --dg-danger --dg-radius --dg-font --dg-font-size --dg-header-font-weight --dg-pinned-shadow --dg-focus-ring --dg-menu-bg --dg-menu-shadow --dg-input-bg --dg-input-border --dg-overlay-bg --dg-skeleton`, `--dg-row-height --dg-header-height --dg-cell-px` | Same names, same `themeToCssVars` | ☑ done (ThemeProvider.test, visual e2e) |
| Data attributes | `data-dg-mode`, `data-dg-theme`, `data-dg-density`, `data-dg-detail`, `data-dg-drag-handle`, `data-dg-drag-preview`, `data-dg-fill-handle`, `data-dg-sticky`, `data-row-id` | Same | ☑ done (component tests) |
| Dark variant | `@custom-variant dark` on `[data-dg-mode="dark"]` | Same | ☑ done (visual.spec dark baselines) |
| `classNames` slots (16) | `root toolbar header headerCell filterCell body row cell sidebar menu overlay editor pager pinnedRow rowDragHandle fillHandle` | Same prop | ☑ done (ClassNames.test) |
| `className` / `style` passthrough | Not a prop in React (root uses `classNames.root`) | Native `class`/`style` fall through to the root, plus `classNames` | ☑ done (PropCoverage) |

---

## 7. Tests to port (edge cases live here)

Every React test gets a Vue counterpart with the same name. `tests/core/` tests run unchanged against the copied core. Component tests swap Testing Library React for `@testing-library/vue` (same queries, so assertions port almost line for line) or `@vue/test-utils`.

| React file | Tests | Vue target | Status |
| --- | --- | --- | --- |
| unit/clipboard | 27 | tests/unit/clipboard | ☑ ported |
| unit/columnTree | 51 | tests/unit/columnTree | ☑ ported |
| unit/columns | 21 | tests/unit/columns | ☑ ported |
| unit/config | 35 | tests/unit/config | ☑ ported |
| unit/describeFilter | 2 | tests/unit/describeFilter | ☑ done (2) |
| unit/dropSlots | 8 | tests/unit/dropSlots | ☑ ported |
| unit/editOverlay | 3 | tests/unit/editOverlay | ☑ ported |
| unit/editParse | 16 | tests/unit/editParse | ☑ ported |
| unit/editingSurface | 2 | tests/unit/editingSurface | ☑ ported |
| unit/export | 28 | tests/unit/export | ☑ ported |
| unit/filterFns | 42 | tests/unit/filterFns | ☑ ported |
| unit/locale | 2 | tests/unit/locale | ☑ ported |
| unit/misc | 35 | tests/unit/misc | ☑ ported |
| unit/pastePlan | 4 | tests/unit/pastePlan | ☑ ported |
| unit/planFill | 9 | tests/unit/planFill | ☑ ported |
| unit/publicSurface | 3 | tests/unit/publicSurface | ☑ ported |
| unit/publicTypes | 9 | tests/unit/publicTypes | ☑ done (9 + 2 Vue-only: emits, slots) |
| unit/selection | 20 | tests/unit/selection | ☑ ported |
| unit/selectionPerf | 1 | tests/unit/selectionPerf | ☑ ported |
| unit/serverGroups | 7 | tests/unit/serverGroups | ☑ ported |
| unit/treeData | 18 | tests/unit/treeData | ☑ ported |
| unit/useGridConfig | 31 | tests/unit/useGridConfig | ☑ ported |
| unit/useInfiniteRows | 23 | tests/unit/useInfiniteRows | ☑ ported |
| unit/views | 31 | tests/unit/views | ☑ ported |
| components/ApiRenames | 11 | tests/components/ApiRenames | ☑ done (11 + 1 Vue-only) |
| components/CellEditing | 25 | tests/components/CellEditing | ☑ ported |
| components/CellMenu | 10 | tests/components/CellMenu | ☑ ported |
| components/ClassNames | 2 | tests/components/ClassNames | ☑ ported |
| components/DataGrid | 2 | tests/components/DataGrid | ☑ ported |
| components/DataGridBehaviour | 25 | tests/components/DataGridBehaviour | ☑ ported |
| components/EditUndo | 11 | tests/components/EditUndo | ☑ ported |
| components/EditingCore | 19 | tests/components/EditingCore | ☑ ported |
| components/EditingDataModes | 6 | tests/components/EditingDataModes | ☑ ported |
| components/EditingReviewFixes | 9 | tests/components/EditingReviewFixes | ☑ ported |
| components/FillHandle | 18 | tests/components/FillHandle | ☑ ported |
| components/HeadlessHistory | 3 | tests/components/HeadlessHistory | ☑ ported |
| components/InfiniteCursor | 1 | tests/components/InfiniteCursor | ☑ done (2) |
| components/MasterDetail | 26 | tests/components/MasterDetail | ☑ done (26 + 1 Vue-only slot test) |
| components/NumberDateFilters | 3 | tests/components/NumberDateFilters | ☑ ported |
| components/Pagination | 25 | tests/components/Pagination | ☑ done (25) |
| components/PasteClear | 8 | tests/components/PasteClear | ☑ ported |
| components/PinnedRows | 7 | tests/components/PinnedRows | ☑ done (7) |
| components/ReactQueryAdapter | 1 | tests/components/ReactQueryAdapter | ☑ done (Phase 5) |
| components/RowDrag | 22 | tests/components/RowDrag | ☑ done (22) |
| components/RowEditing | 11 | tests/components/RowEditing | ☑ ported |
| components/RowGrouping | 21 | tests/components/RowGrouping | ☑ ported |
| components/ServerGrouping | 36 | tests/components/ServerGrouping | ☑ ported |
| components/TreeData | 9 | tests/components/TreeData | ☑ ported |
| ssr/ssr | 5 | tests/ssr/ssr (`@vue/server-renderer`) | ☑ done (5 + 2 Vue-only: no storage read, no group fetch) |
| **Total** | **743** | | |

**New Vue-only tests:** `v-model:config` sync, every emit's payload against the React callback args, scoped slot props (`#error`, `#toolbar`, `#detail`, `#tree-label`, `#empty`, `#loading`), `defineExpose` (all 25 methods), function-prop listeners (`@cell-edit` returning a Promise), plugin install + global registration, theme provider inject, listener cleanup on unmount.

**E2E (D19):** `a11y, brand*, cell-menu, editing, fill-handle, grid, grouping, header, install, landing*, master-detail, pagination, pinned-rows, row-drag, tree, visual`. Specs marked * test the docs site; the docs site mirrors React's, so they are ported as-is. Status: `brand` ☑ and `install` ☑ (ported verbatim, names swapped), `grid` ☑ (every React test, incl. RTL pin and infinite scroll), `cell-menu` ☑, `editing` ☑, `fill-handle` ☑, `grouping` ☑, `tree` ☑, `master-detail` ☑, `row-drag` ☑, `pinned-rows` ☑, `pagination` ☑, `visual` ☑ (Vue baselines recorded in the CI image), `landing` ☑ (every React test, incl. the playground button, plus Vue-only live-prices and comparison tests); Vue-only `site.spec.ts` pins the shell (sidebar, drawer, table of contents, live examples, header/footer links, axe).

**Edge cases and invariants pinned by these tests** (from React's tests and CLAUDE.md lessons):
- Blank group values form one "(Blank)" group; `null` must not become `"null"`.
- New data never collapses opened rows (`autoResetExpanded: false`).
- Server group keys are `JSON.stringify(path)`, so a blank key `''` must not collide with the top level.
- "Expand all" must not download every server group: loading is render-driven.
- Export and copy use data rows in display order, so collapsed groups still export their leaves.
- Cursors are compared by value. A test of a would-be infinite request loop caps its mock's calls.
- A config from storage, a view, an import, `initialConfig` or `setConfig` goes through `upgradeSchema` before merging, and migrations are no-ops on configs that are already current.
- `configsEqual` ignores `schemaVersion`.
- A `null` cell never matches a number filter with a value.
- Undo with Ctrl **or** Meta, not both (the hotkeys match modifiers exactly).
- Shortcuts listen on the document and filter by target, never by `stopPropagation`.
- `aria-expanded` sits on the detail button, not the row, unless in a treegrid.
- Tree aggregates read edited values through `SET_LEAF_READER`.
- Per-row checks are O(1) (`selectionPerf`).
- `scrollToIndex` with `align:'end'` uses the measured sticky stacks.
- The Announcer renders only when something announces.
- The drag grip's own keys are skipped by the grid's hotkeys.

---

## 8. Playground (one page per React example)

`Alignment, ApiStorage, BasicGrid, CellEditing, CellMenu, CellRange, ColumnRenaming, ControlledConfig, CustomEditor, CustomTheme, DragAndDrop, EmptyLoading, ErrorHandling, Export, ExportAll, FillHandle, Filtering, GroupedColumns, HeaderMenu, Headless, Hotkeys, I18nRtl, InfiniteReactQuery (→ InfiniteVueQuery), InfiniteScroll, KitchenSink, MasterDetail, MasterDetailForm, MasterDetailSingle, MultiSort, Pagination, PerfBench, Persistence, PinnedRows, Pinning, Playground, QuickStart, Resizing, RowDrag, RowEditing, RowGroupingGrid, RowSelection, SavedViews, SelectAcrossPages, ServerFilters, ServerGroupingGrid, ServerPagination, Sidebar, SpreadsheetEditing, Theming, TreeData, TreeDataOrgChart, TreeRowDrag, UrlState, Virtualization`. That's 53 `.vue` pages (54 with React 2.0's `ToolbarControls`) sharing ported `columns.ts` + `mockApi.ts`. Status: ☑ 54/54: every React example, including `ToolbarControls` (React 2.0), `Headless`, `InfiniteVueQuery`, `KitchenSink`, `Playground` and `PerfBench` (1.0), and (BasicGrid, QuickStart, MultiSort, Virtualization, EmptyLoading, ErrorHandling, GroupedColumns, Resizing, Pinning, Alignment, DragAndDrop, HeaderMenu, Filtering, ServerFilters, RowSelection, SelectAcrossPages, CellRange, Sidebar, CellMenu, Export, ExportAll, Persistence, SavedViews, ControlledConfig, ApiStorage, UrlState, CellEditing, CustomEditor, RowEditing, SpreadsheetEditing, FillHandle, RowGroupingGrid, ServerGroupingGrid, TreeData, TreeDataOrgChart, MasterDetail, MasterDetailForm, MasterDetailSingle, RowDrag, TreeRowDrag, PinnedRows, Pagination, ServerPagination, Theming, CustomTheme, I18nRtl, InfiniteScroll, Hotkeys).

---

## 9. Docs site

| React | Vue | Status |
| --- | --- | --- |
| Shell: `DocLayout` (sidebar with filter, mobile drawer, table of contents, skip link), `SiteHeader`, `SiteFooter`, `BrandLogo`, `ThemeToggle`, `SponsorButton`/`CoffeeButton`, `RepoLinks`, `Icons` | Same markup and classes as SFCs; `DocsSettingsProvider` → `provideDocsSettings()` (provide/inject) | ☑ done |
| `ExampleSettings` (grid theme preset + RTL) | Same: theme picker (GridWise + the seven presets, stored as `docs:theme`) and RTL toggle; labelled in the mobile drawer | ☑ done |
| `ExampleFrame` (`DataGridThemeProvider` + `dir`) | Same: `DataGridThemeProvider` with `gridThemeFor(themeName)` and the colour mode, plus `dir` | ☑ done |
| `CodeBlock`, `InstallTabs`, `Example`, `LiveExample`, MDX `a`/`Callout` | Same; examples are `.vue`, highlighted as `vue` | ☑ done |
| `PropsTable`, `generate-api.ts`, `AdvancedBadge`, `Kbd` | `components/PropsTable.vue` (plus a Vue-only `events` flag for `DataGridEmits`; loaded async), `scripts/generate-api.ts` → `src/generated/api.json` (`pnpm --filter docs api`, run before `dev`/`build` as in React; Node type stripping instead of `tsx`), `AdvancedBadge.vue`, `Kbd.vue`; all registered in `mdxComponents.ts`. Every `<PropsTable>` in React's pages is in the Vue pages | ☑ done |
| Landing page (`Overview`: hero, bento, perf showcase, code-to-result, styled showcase, comparison, community, sponsors) | Every section, with the live market grid in the hero. Differences: the badge announces the release, bundle sizes are Vue's, comparison caption says "other data grids" | ☑ done (`landing.spec` twin + live-prices test) |
| SEO build (`scripts/seo-pages.ts`: `<slug>.html` per route with its own title, description, canonical and Open Graph tags, `sitemap.xml`, noindex `404.html`; `scripts/prerender.ts`; `.html` URL cleanup and first-page preload in `main`) and the framework switcher (`brand/frameworks.ts`, `FrameworkSwitcher`, `FrameworkIcon`, landing `Frameworks`, `OtherFrameworks`) | Same files as SFCs and the same plugin; prerender runs on Node's type stripping and snapshots `#app`; the app mounts after `router.isReady()` and the first page's module (DECISIONS, docs SEO) | ☑ done (`seo.spec`, `frameworks.spec` twins) |
| Pages: Getting Started, Contributing | Ported for Vue (install, styles, plugin, entry points) | ◐ partial (Getting Started grows with the API: SSR, server data) |
| Other 41 pages | Every React page, same slugs, titles and nav order (`nav.ts`); header, footer and hero link them as React does. Vue differences: `api/props` leaves out the emitted callbacks and lists slots, `api/events` lists `DataGridEmits`, `api/ref` uses a template ref, `changelog` renders `packages/datagrid/CHANGELOG.md` (`PackageChangelog.vue`) above the 0.1.0/alpha history, `versioning` has the Vue 1.0 upgrade notes; examples `Playground.vue`, `PerfBench.vue` (DECISIONS, 1.0) | ☑ done (44 of 44 pages; axe: `a11y.spec` grids incl. `/playground`, `/api/ref`; `site.spec` scans the grid-less pages) |


# Decisions

Every dependency choice and every intentional difference from `@gridwise/react`, with the reason. The design is
[`superpowers/specs/2026-12-14-vue-port-design.md`](superpowers/specs/2026-12-14-vue-port-design.md); this file records
what was decided or found while building it.

## Dependencies

| React | Vue | Why |
| --- | --- | --- |
| `@tanstack/react-table` | `@tanstack/vue-table` | Official Vue adapter, same 9.x line |
| `@tanstack/react-virtual` | `@tanstack/vue-virtual` | Official Vue adapter |
| `@tanstack/react-hotkeys` | `@tanstack/vue-hotkeys` | Official Vue adapter |
| `@tanstack/react-pacer` | `@tanstack/vue-pacer` | Official Vue adapter (no `use*Callback` helpers; `useDebouncer`/`useThrottler` instead) |
| `@tanstack/react-query` (optional peer) | `@tanstack/vue-query` (optional peer) | Official Vue adapter |
| `@dnd-kit/core`, `sortable`, `modifiers`, `utilities` | `@dnd-kit/vue` (+ `@dnd-kit/abstract/modifiers`), exact pin | Official Vue package (the newer dnd-kit API); pre-1.0, so pinned |
| `write-excel-file` | through `@gridwise/core` | Framework-free |
| Testing Library React | `@testing-library/vue` + `@vue/test-utils` | Official counterparts; same queries keep assertions identical |
| MDX + React | MDX + `@mdx-js/vue` | MDX's official Vue support; same pipeline as React's docs |

## Tooling

- **G1 — TypeScript for `vue-tsc` (2026-12-14).** `vue-tsc` 3.4.1 fails on TypeScript 7.0.2
  (`ERR_PACKAGE_PATH_NOT_EXPORTED: ./lib/tsc`), and `@volar/typescript` declares `typescript <7`. Every package that
  runs `vue-tsc` pins `typescript ~5.9.3`; the root keeps TS 7. React's docs do the same with a `typescript5` alias.
  Revisit when Volar supports TS 7.
- **Playwright pinned exactly to 1.65.2 (2026-12-14).** `^1.65.2` resolved to 1.66.0, whose browser build is not in
  the `mcr.microsoft.com/playwright:v1.65.2-noble` image. Bump the image tag and the pin together.

- **Unpublishable until 0.1.0.** `packages/datagrid/package.json` has `"private": true` (pinned by `tests/unit/packageManifest.test.ts`) because `release.yml` runs `changeset publish` on every push to `master`, which would publish the scaffold as `0.1.0` and burn that version. Remove the flag in the change that releases 0.1.0, when the user asks. React's package has no such flag; this is temporary.
- **CI builds before testing**, so `tests/unit/buildOutput.test.ts` checks a fresh `dist/` (it fails in CI without one). `typecheck:dist` then checks `tests/types/*.vue` against the built `.d.ts` so a lost `TData` generic fails CI.

- **Label colours are quoted** in `.github/labels.yml`. Unquoted, YAML reads `008672` as a number and `EndBug/label-sync` rejects the file (React's "Sync labels" run fails the same way).
- **Every workflow that runs `pnpm test` builds first** (`tests/unit/workflows.test.ts`), because the build-output tests fail in CI without `dist/`.

- **Drift check runs in CI too** (2026-12-14). The spec planned a local-only `check-core-drift.mjs` because CI can't see the sibling repo, but `normanaranez/react-gridwise` is public: CI checks it out at the pinned commit (`scripts/core-drift.json` → `react`) and runs `pnpm check:drift`. Moving the port to a newer React commit means updating the pin and the CI `ref` together.

## Public types (2026-12-14)

- **Custom editors** (`meta.editor`) are typed `Component<CellEditorProps> | Component<…with onChange/onCommit/onCancel optional>`, so an editor type-checks whether it takes the callbacks as props or declares them as emits (`change`, `commit`, `cancel`), as the spec promises. `Component<CellEditorProps>` alone rejected emits-based SFCs and options-API editors (`tests/unit/vueTypes.test.ts`).
- **`toolbar`** is `(defaultToolbar: VNode) => VNodeChild` (spec slot table): the built-in toolbar comes as a VNode you can wrap, not any `VNodeChild`.

## Docs site (2026-12-14)

- **Shell ported in Phase 1** (spec: "the docs-site shell, so examples have a home from the start"): header, footer, sidebar, drawer, table of contents, theme toggle, install tabs and live examples match React's markup and classes. Settings use `provide`/`inject` (`provideDocsSettings`) instead of a React context.
- **Only real pages are linked.** Until every page existed, the header and footer showed a link only once its page did (`hasPage`). Since 1.0 every page is ported, so they list React's links as React does and `hasPage` is gone.
- **Landing hero.** The badge announces the release instead of a feature; the playground button is back since 1.0 (see Docs landing page).
- **Axe scans of whole pages run with reduced motion**, as React's landing scans do: pages fade in (`gw-page-in`) and a mid-fade scan fails colour contrast.

## Phase 1 spike (2026-12-14)

| Gate | Result | Evidence |
| --- | --- | --- |
| **G1** TypeScript for `vue-tsc` | **GO with TS 5.9** | See *Tooling* above. `vue-tsc` runs on `typescript ~5.9.3`. |
| **G2** `@tanstack/vue-hotkeys` 0.37 (core `@tanstack/hotkeys` 0.50) | **GO** | `tests/contracts/hotkeys.test.ts`, 16/16 (incl. a runtime `Shift+/` test): element-target scoping, exact modifiers (Ctrl+Meta+Z doesn't fire Mod+Z), `event.target` visible to the handler, `ignoreInputs`, cleanup on unmount, and `formatForDisplay` strings identical to `@tanstack/hotkeys` 0.47 under `react-hotkeys`. A mutation (`ignoreInputs: false`) fails the matching test. The help shortcut `Shift+/` fires at runtime, but `@tanstack/hotkeys` 0.50 dropped it from the typed hotkey union, so bindings are cast to the hotkey type as React already does (`hotkey as UseHotkeyDefinition['hotkey']`). |
| **G3** `@tanstack/vue-pacer` 0.2 | **GO with bridge** | `tests/contracts/pacer.test.ts`, 4/4. The adapter has no `useDebouncedCallback`/`useThrottledCallback`. The bridge is `useDebouncer(fn, { wait }).maybeExecute(...)` and `useThrottler(fn, { wait, leading: true, trailing: true }).maybeExecute(...)`. The timeline matches React's pacer core exactly (throttle 16 ms: `a` then `c`; debounce 300 ms: `b`), and pending calls are cancelled when the component unmounts. A mutation (`trailing: false`) fails. |
| **G4** `@dnd-kit/vue` 0.5.4 | **GO** | A throwaway e2e page (deleted), 4/4 in Docker: no drag until the pointer moves 6 px (`PointerSensor.configure({ activationConstraints: [new PointerActivationConstraints.Distance({ value: 6 })] })`, from `@dnd-kit/dom`), pointer reorder, keyboard reorder (Space, arrows, Space; the default `SortableKeyboardPlugin`), and the drag locked to the horizontal axis (`RestrictToHorizontalAxis` from `@dnd-kit/abstract/modifiers`, passed to `useSortable`). Mutations (a 2 px threshold; no axis modifier) each fail their test. Notes for Phase 4: reorder from `event.operation.source` (`isSortable(source)`, `initialIndex` → `index`). dnd-kit renders a feedback clone of the dragged element and its own `role="status"` live region, so e2e locators must not rely on "the only status" or "exactly one dragging element". `@dnd-kit/dom` must become a direct dependency for `PointerActivationConstraints`. |
| **G5** Bundle size | **GO, budget raised** | Measured with size-limit (same preset as React) on the runtime imports each grid makes: React's dependencies 57.35 kB, Vue's 73.62 kB (+16.27 kB). Per dependency (brotli): table −2.1, virtual 0, hotkeys +0.2, pacer −0.6, **dnd +17.4** (`@dnd-kit/vue` + `dom` + `abstract` vs legacy `@dnd-kit/core`/`sortable`/`modifiers`/`utilities`). React itself is at 124.69/125 kB (all features) and 44.82/45 kB (headless). |

### Budgets

React's rule: raise only by the measured amount, rounded up to the next whole kB, plus 1 kB.

- **DataGrid (all features): 125 → 143 kB** (+16.27 → 17 + 1 = 18). The reason is `@dnd-kit/vue`, the only official Vue dnd-kit package.
- **Headless (useDataGrid): stays 45 kB.** Its dependencies (table, pacer) are smaller in Vue. Raised to 46 kB on 2026-12-15: the group panel's eight `groupChip…` locale strings (React 4.2) took it to 45.02 kB; React's headless is 44.92 kB.
- **Styles: stays 4 kB.** Same CSS.

`.size-limit.json` moved to 143 kB in Phase 4.2, when the column drag code (`@dnd-kit/vue`) came in.

## Phase 3: composables and the headless entry (2026-12-14)

- **`useDataGrid` takes `MaybeRefOrGetter` options** and returns an object of getters with stable methods (`shallowReactive`), so `grid.rows` stays live without `.value`. React returns a fresh object every render; Vue code reads the same object, so destructuring a value (not a method) freezes it.
- **Table options are pushed with a sync watcher** (`table.setOptions` on `flush: 'sync'`), the counterpart of React passing options on every render. Pinned in `tests/contracts/table.test.ts`.
- **Rows are copied raw into a `shallowRef`** (`toRaw`, not `markRaw`) by a `deep: 1` watcher that reads `data` through its own computed, so only a new array or an in-place change re-copies. Rows reach TanStack and callbacks as the user's own objects, not proxies, and row data is never deep-watched. `markRaw` was dropped after review: it marks the app's own objects, so the app's computeds stopped seeing changes to its rows.
- **`dataSource.rows` is read by identity**, not one level deep: the Vue Query adapter replaces the array, and the in-place push contract covers `data` only.
- **`useLocale()` returns a `Ref<GridLocale>`**, and `useServerGroups` / `useTreeModel` return computed refs, because a composable's result must stay reactive after setup. Vue has no re-render to re-read a plain value.
- **Warnings say `[vue-gridwise]`** instead of `[react-gridwise]`, so users can tell which package warned.
- **Composable tests `await rerender(...)`**: the `renderHook` helper returns `nextTick()`, because Vue watchers run on the next tick where React effects run inside `act`.
- **`tests/components/HeadlessExample.test.ts` renders the docs example from the library's suite** (React has no such test), through the `@gridwise/vue/headless` alias, so the example can't silently break.
- **`HeadlessHistory.test.ts` ports only the headless block** for now; its `DataGrid` ref block needs `DataGrid.vue` and comes with Phase 4.

## Phase 4.1: the styled grid (2026-12-14)

- **Events reach `useDataGrid` only while someone listens.** React's optional callbacks let the grid skip work nobody asked for (`onSelectionChange?.(state, selectedData(state))` never builds the rows). `<DataGrid>` hands an emit-backed callback to the grid only when the parent bound that event, so the same work is skipped.
- **A cell's error fallback appears on the next tick.** `onErrorCaptured` changes state during the failing render and Vue re-renders in the next flush; React swaps synchronously. The ported `CellErrorBoundary` tests await one tick. The fallback comes from a `#fallback` slot.
- **Only `DataGrid.vue` is generic.** Inner components read everything from the grid context typed with `RowData`. vue-tsc can't infer a child SFC's type parameter from a value typed with the parent's `TData`, and the TanStack types are invariant, so generic children would need casts everywhere. Users see the same types: `TData` lives on `<DataGrid>`, its events, slots and ref.
- **React files with several components** (`Row.tsx`, `HeaderCell.tsx`, `HeaderGroupRow.tsx`, `VirtualBody.tsx`) stay one `.vue` file each: the main component in `<script setup>`, the helpers (`SkeletonRow`, `PlaceholderHeaderCell`, `windowHeaders`, `LOADING_MORE_ROWS`) exported from a plain `<script>` block. `Overlays.tsx` has no main component and becomes `Overlays.ts`. `Row.tsx`'s internal `RegionCells` is `Body/RegionCells.vue`.
- **Cells and headers take `colIndex`, not `ariaColIndex`.** vue-tsc reads an `aria-*` prop name in a template as the HTML attribute. Internal prop only.

## Phase 4.2: columns and the header (2026-12-14)

- **Column drag: siblings don't slide aside while you drag.** React's `@dnd-kit/sortable` (legacy API) shifts the other headers with transforms; the new API does it with `OptimisticSortingPlugin`, which moves the DOM nodes themselves (even from one header row into another) and then retargets the drop at the dragged column. Vue renders those nodes, so each header sortable takes `plugins: [SortableKeyboardPlugin]` and the drop goes to the hovered sibling, as React's `onDragEnd` does. Feedback during the drag is the same as React's otherwise: the drag overlay with the column's name, the accent bar on the target, the dimmed source and the announcements.
- **Same-parent rule through `accept`, nearest sibling through `closestCenter`.** React's `siblingCollision` filters drop targets to the dragged column's siblings and picks the closest centre. Each header sortable now `accept`s only sources with its `parentId` and uses `@dnd-kit/collision`'s `closestCenter` (added, exact `0.5.4`: official, already a dependency of `@dnd-kit/dom`), so a group header dragged along its row still reaches a leaf column that sits in the row below.
- **dnd-kit's live region is not moved into the grid.** React passes `accessibility.container` (the grid's portal); the new `Accessibility` plugin has no container option and appends its live region to `document.body`. Same announcements, same instructions, in English as in React.
- **Popovers teleport into the grid's portal element, not `body`.** React portals menus into a node inside the grid root so the theme's CSS variables apply; `Popover.vue` does the same with `<Teleport :to="container">`. The CLAUDE.md line "Portals are `<Teleport to=\"body\">`" means portals to outside the grid; menus stay inside it.
- **The header's filter button and popover land with the column filter (Phase 4.3).** Slice 2 builds the menu, resize and drag; rendering the filter button before `ColumnFilter` exists would open an empty dialog. The header menu's "Filter" item already opens it through `filterOpenFor`.
- **Size budget: 125 → 143 kB** for the full grid, as planned under Budgets, now that the dnd code ships (130.11 kB at this slice).

## Phase 4.3: filters (2026-12-14)

- **The global search box lands with the toolbar (Phase 4.5).** React renders `GlobalSearch` only inside `Toolbar`, so its five `global search` twins and the `grid.spec` search e2e move there too; nothing else in the grid shows it.
- **Set-filter options rebuild only when React's would.** React memoises the options (or the server loader) on the other filters and the search as a string key, plus the row count. `ColumnFilter.vue` watches those same keys; a `computed` would also rebuild when an unrelated config change (a sort) re-creates the filter list, and ask the server again. Pinned by a Vue-only test in `ApiRenames.test.ts`.
- **Filter editors emit `change`** (React passes `onChange`). Internal components only.

## Phase 4.4: selection and the announcer (2026-12-14)

- **Checkboxes stay controlled by re-syncing after the click.** React's checkbox is `readOnly` and follows `checked`; a Vue click toggles the DOM box and leaves it out of step when the state doesn't change (a rejected row). `syncChecked` puts `checked`/`indeterminate` back from the state after Vue's update. Not `preventDefault`: a browser undoes a cancelled toggle after the listeners return, *after* Vue's microtask re-render, so the box would flip back (jsdom doesn't show this; the sidebar e2e did).
- **The selection column's renderers are small components** (`SelectAllCheckbox`, `RowCheckbox`) created with `h()` in `SelectionColumn.ts`, as React's are, reading the grid through `useGridUi()` from inside `FlexRender`.
- **No React twin for the checkbox column itself.** React tests it inside the grouping, tree and editing suites (later slices); `Selection.test.ts` adds Vue-only tests now for the column and the `selection-change` payload.

## Phase 4.5: toolbar, sidebar, shortcuts dialog and cell menu (2026-12-14)

- **The export menu and the views panel came in with the toolbar**, not with their own slices (Export, Persistence): the toolbar and sidebar render them, and a toolbar without them would be a stub. Their own twins and examples still land with those slices.
- **`toolbar`'s `defaultToolbar` is a component in the slot and a VNode in the render-function prop.** A slot renders `<component :is="defaultToolbar" />`; the prop keeps React's shape (`(defaultToolbar: VNode) => VNodeChild`), as the parity row says.
- **The sidebar tree's recursive pieces (`TreeItem`, `TreeLevel`) are `defineComponent`s with written-out types.** TypeScript can't infer a pair of components that render each other.
- **Popovers take focus on mount and again in the next frame.** React focuses only in a frame; Vue mounts the popover a tick after the event, so a key pressed in between (Escape straight after a right-click) reached the cell and the menu stayed open. The frame still wins over the grid's own rAF cell focus. React had the same bug (its `cell-menu` e2e was flaky) and adopted this in 4.3.1, so it is no longer a difference; both repos pin it with the same `CellMenu` test.
- **The group-row cell-menu twin waits for row grouping** (slice 9): it needs the group panel.

## Phase 4.6: export (2026-12-14)

- **No React twin for the export UI.** React tests the export modules (copied byte-for-byte) and the CSV download in e2e; `Export.test.ts` adds Vue-only tests for the `export` emit payload (React's `onExport` argument, scope resolved), the server default scope, `fetchAllForExport` and the toolbar menu's "Selected rows".

## Phase 4.7: persistence and views (2026-12-14)

- **The docs router keeps the scroll position on a query-only change.** `UrlState` writes sorting and filters to the query with `router.replace`; React's example passes `preventScrollReset`, so `scrollBehavior` returns `false` when only the query changed.
- **Examples use `v-model:config`** where React pairs `config` with `onConfigChange` (`ControlledConfig`); the pages say so.
- **Recipes and the API pages for config and storage came in now**, ahead of the docs phase, because their examples (`UrlState`, `ControlledConfig`, `ApiStorage`) belong to this slice. Their `PropsTable`s still wait for the docs phase.
- **Vue-only tests for the Views tab.** React tests views only in `unit/views.test.ts`; `ConfigModel.test.ts` also applies a built-in view and saves and deletes one through the panel.

## Phase 4.8: editing, paste and fill (2026-12-14)

- **`CellEditor` commits on `focusout`**, React's `onBlur` (which React builds on `focusout`). Vue twins of React's `fireEvent.blur` tests fire `focusOut`, since Testing Library Vue's `blur` doesn't also dispatch it.
- **A `focusout` while the editor unmounts is ignored.** Chrome fires it when the virtualizer removes the focused input on scroll; React's root-level listener never receives events from a removed node, so its draft survives (`editing.spec`). The Vue editor sets a flag in `onBeforeUnmount`.
- **The edit move handler reads the rows as last rendered**, as React's closure does. Reading `grid.rows` live saw the commit's result (the edited row already filtered out) and sent focus to the first row (`EditingDataModes` twin).
- **`useFillHandle` is a composable rewrite**, exempt from the byte-for-byte drift check; its state is refs and its document listeners follow a watcher on "dragging".
- **The `Pager` came in with this slice** because a `FillHandle` twin pages with "Next page". Slice 14 still owns the pagination twins, examples and e2e.
- **The cell editing pages use `@cell-edit`, `edit-mode` and template refs** where React's show `onCellEdit`, `editMode` and `ref.current`. `AdvancedBadge` came over to the docs' MDX components.

## Phase 4.9: row grouping and server grouping (2026-12-14)

- **The component's props type redeclares `fetchPage`, `fetchGroups`, `canDropRow` and `hasDetail` as plain functions** (`DataGridComponentProps` in `GridContext.ts`). `defineProps` reads a `BivariantFn` as its return type, so they compiled to `Promise` and `Boolean` runtime props: every server grid warned "Invalid prop", and a left-out `canDropRow` was `false` instead of `undefined`. The public `DataGridProps` keep `BivariantFn`; the `any` cursors here accept the same typed fetchers. Pinned by `PropRuntimeTypes.test.ts`.
- **`emptyState` and `loadingState` default to `undefined`.** `VNodeChild` includes `boolean`, so they were Boolean props reading `false` when unset, and the built-in empty text and loading skeleton never showed (found by a `ServerGrouping` twin).
- **Size budget: 143 → 150 kB** for the full grid. Grouping UI took it to 143.44 kB, with detail rows, row drag and pinned rows still to come. Re-measured at the end of Phase 4.
- **The group panel is a `useDroppable` target inside the header drag context**, as in React; the drag context goes `free` when the panel shows.

## Phase 4.11: master-detail (2026-12-14)

- **The `#detail` slot turns master-detail on like `renderDetail`, and wins when both are set.** `DataGrid.vue` hands the core one `renderDetail` derived from the slot or the prop, so the expand column, `hasDetail`, grouping-off and the "forget gone panels" watcher all see the same switch.
- **The expand button opens panels through `ui.setDetail`** (internal `GridUiContextValue` member, not exported). In React the button calls `onDetailExpandedChange` from the props; in Vue that is the `detail-expanded-change` event, which only `DataGrid.vue` can emit. The button, the `toggleExpand` hotkey and `setDetailExpanded` all go through the same function.
- **The panel content renders in a child functional component inside `CellErrorBoundary`**, so `onErrorCaptured` catches what the slot or `renderDetail` throws. The row goes in as a declared prop, or the panel wouldn't re-render when the row changes.
- **Escape from a teleported popup never reaches the panel.** React's portals bubble through the React tree, so React checks `currentTarget.contains(target)`; a Vue `<Teleport>` doesn't bubble to the panel at all. The same check stays for popups rendered inside the panel.
- **The examples' panel components are `defineComponent` + `h()` in a plain `<script>` block of the same file**, so the docs' "show source" view holds the whole example (one example = one `.vue` file, as React's one `.tsx`).

## Phase 4.12: row drag (2026-12-14)

- **`useRowDrag` is a composable reading its arguments through a getter**, so every handler sees the current props as React's `latest` ref does. State is a `shallowRef`; the component reads a getter object (`ui.rowDrag`).
- **The capture listeners are added by a `flush: 'sync'` watcher** on "a row is lifted". React adds them in the effect after the lifting render; a Vue post-flush watcher would leave a gap in which a key pressed straight after Space reached the grid.
- **`onRowDrop` is the `row-drop` event**, emitted with React's single `RowDropEvent` argument. Exempt from the drift check (`scripts/core-drift.json`); `dropSlots.ts` stays a byte-identical copy.
- **System columns are added in React's order: drag, expand, selection.**

## Phase 4.13: pinned rows (2026-12-14)

- **Pinned rows render from their own core-only `useTable`**, as in React, with options pushed synchronously (`flush: 'sync'`) like the grid's own table. Each cell is a small component, so a custom `cell` renderer gets a real cell context through `FlexRender`.
- **Footer totals sit inside the sticky bottom block when there are pinned bottom rows**, as React does; without them, `FooterTotals` renders on its own as before.
- **`useRowDrag` caches its arguments in a `computed`** (fix found by this slice's full run): reading the getter per call rebuilt the arguments for every row, and React's "lifting a row in a large grid stays fast" twin went over 400 ms under load.

## Phase 4.15: theming (2026-12-14)

- **`DataGridThemeProvider` and `provideDataGridTheme` are exported, and the `GridWise` plugin registers the provider globally** (spec §4, D18). `provideDataGridTheme` takes a getter, so a theme computed from app state follows it.
- **The provider's `density` is the grid's starting density** (changed 2026-12-14 after Phase 4; it first had no effect, as in React). React drops it because the grid's config always has a density. Vue hands it to the core as `initialConfig.density` when the grid's own `initialConfig` sets none, so a grid's `initialConfig`, stored layouts and the user's choice still win. A fix React lacks.
- **Visual baselines are Vue's own**, recorded in the CI Docker image. React's baselines can't match: the example frame names `Theming.vue`, and the docs content column is 808 px wide here against React's 1032 px (a docs-shell difference, Phase 6). The grids themselves match React's screenshots by eye for every preset checked.

## Phase 4.16: i18n, RTL and the rest of pagination (2026-12-14)

- **The infinite-scroll page ships without its React Query section.** `InfiniteVueQuery` and the `./vue-query` entry are Phase 5 (spec §11 step 5); the section comes back with them. Its PropsTables wait for the docs phase, as on every ported page.
- **Slice 14's leftovers landed here**: the `InfiniteCursor` and `loadMoreThreshold` twins, the InfiniteScroll example and page, and `grid.spec`'s infinite-scroll test. The `expandAll`/`collapseAll` ApiRenames twin (slice 9's list) came with them.

## Phase 4.17: hotkeys, SSR and the Vue surface (2026-12-14)

- **First loads and storage reads are skipped while rendering on the server** (`core/ssr.ts`, `isServerRendering()`: an injected `ssrContextKey`). Vue runs `immediate` watchers during setup on the server; React's effects never run there. `useInfiniteRows`, `useServerGroups`, `useGridConfig` and `views` check it, so a server render shows the loading state and fetches nothing, as React's does. Found by the `ssr.test` twin.
- **The `#tree-label` slot now reaches the tree column.** It was declared in `DataGridSlots` and shown on the tree-data page but never read; `DataGrid.vue` now hands the core a `treeData` whose `column.renderLabel` calls the slot (the slot wins), as `#detail` does for `renderDetail`.
- **The Hotkeys example is React's at the pinned commit** (47b1c58), without `toolbarControls`/sidebar tab flags: those are React 2.0/3.0 features, ported after Phase 4.
- **`publicTypes.test.ts` is exempt from the drift check**: React's 9 tests are kept verbatim, but it adds Vue-only pins of `DataGridEmits` and `DataGridSlots`, and its `useGridInfiniteQuery` line waits for Phase 5.

## Phase 4 review fixes (2026-12-14)

- **Slots added or removed after mount take effect.** `instance.slots` isn't reactive, so `DataGrid.vue` keeps a snapshot of which slots are present (`#detail`, `#toolbar`, `#tree-label`, `#empty`, `#loading`, `#error`), refreshed in `onBeforeUpdate`; a later `#detail` turns master-detail on, as a React render prop would. The toolbar renders through the grid's own render, so its slot content stays current.
- **Pinned rows follow in-place changes** (`push`, `splice`, index assignment): `PinnedRows.vue` watches them one level deep into a raw copy, like `data`.
- **Stored layouts apply after hydration, not during it** (`core/ssr.ts`, `useClientReady()`). Reading a sync storage adapter while hydrating server HTML rendered a different layout and produced hydration mismatches. React reads storage in effects, after hydration; Vue now waits for mount when hydrating (and still applies sync storage before the first paint on a plain client mount). The default view waits too.
- **`emptyState: null` keeps the built-in "No rows" text and a falsy `loadingState` keeps the skeleton**, as React's `children ?? …` and `loadingState ? …` do.
- **Turning `rowDrag` off while a row is lifted drops the drag.** React keeps the lifted state and its window key listener; Vue clears it, so the keyboard isn't left swallowed. A fix React lacks, kept deliberately.

## After Phase 4 (2026-12-14, user: "do what is best for the package")

- **`DataGridComponentProps<TData>` is exported**, as the spec's public types list says: the props `<DataGrid>` declares, for typing wrapper components. Pinned in `publicTypes.test.ts` and the built-types check.
- **A theme provider's density applies** (see Phase 4.15).

## Docs landing page (2026-12-14)

- **The home page is React's whole landing page**, ported from the pinned commit ahead of Phase 6 because the grid features it shows were done: the live market hero, bento cards, performance showcase, code-to-result, two styled grids, comparison, features list, the "everything on" grid (`KitchenSink`), sponsors and community. `brand/gridTheme.ts` and `brand/sponsors.ts` are ported as React has them.
- **Differences:** the hero badge announces the release (the playground button returned with the playground page in 1.0); the bento card shows Vue's measured bundle sizes (147.1 / 44.8 / 3.7 kB), not React's; `MiniDemos` is one component with a `demo` prop (one SFC per file); the comparison caption says "other data grids" (MUI X has no Vue version) and links "Open an issue" to this repo.
- **`landing.spec` adds a Vue-only test that the hero's prices really stream and that Pause stops them**, which React's spec never checks.

## Element Plus (user, 2026-12-14)

- **The landing comparison compares Element Plus instead of MUI X Data Grid** (user: MUI X is React only). Every Element Plus cell was checked on 2026-12-14 against its docs source (`docs/en-US/component/table.md`, `table-v2.md`) and Table V2's grid source, which renders one grid column per row (no column virtualization). The AG Grid and TanStack source links now point at their Vue pages.
- **New Vue-only preset `elementPlusTheme` (`themes.elementPlus`, `ThemeName` gains `'elementPlus'`)**, asked for by the user. Its tokens are Element Plus's compiled CSS variables (`theme-chalk/base.css`, `dark/css-vars.css`) and its `el-table` sizes: 32/40/48px rows, 8/12/16px cell padding. A public API addition; `presets/index.ts` is now a drift `patch`. Like the other presets it follows the library's colours, not WCAG: Element Plus's `#909399` header text and `#409eff` accent are below 4.5:1 on white.
- **`elementPlusTheme` has no pinned-column shadow** (user, 2026-12-15). el-table draws its fixed-column shadow in a pseudo-element outside the column, only while scrolled; the grid's `pinnedShadow` is a box-shadow on the pinned cells, and the inset copy of el-table's value showed as a band down the body rows' outer edge only (cell backgrounds hid it in the header and footer). It is `none` in both modes; the cell borders mark the pinned edge. Pinned by `ThemeProvider.test.ts` and new `elementPlus-{light,dark}` visual baselines.
- **The docs' code blocks swap github-light's `#e36209` for `#b54708`** (3.9:1 → 5.4:1 on white) and the not-yet-highlighted `<pre>` is focusable, as Shiki's own is: the full-page axe scan of the new home page found both.

## Phase 5 and the 0.1.0 release (2026-12-15)

- **`@gridwise/vue/vue-query`**: `useGridInfiniteQuery` on `@tanstack/vue-query` (optional peer `>=5.0.0`), React's adapter line for line. As the spec says, it returns `dataSource` as a `ComputedRef` and `query` as a `Ref`; destructured at the top of `<script setup>`, templates unwrap them (`:data-source="dataSource" v-bind="gridProps"`). It needs `app.use(VueQueryPlugin)`, as React's needs a `QueryClientProvider`. The `ReactQueryAdapter` twin keeps React's file name; three Vue-only tests pin the sort/filter requery, `totalCount`/error and the in-flight `fetchNextPage` guard.
- **`@gridwise/vue/style.css`** is exported as an alias of `styles.css` (D4, D8).
- **0.1.0 is public on npm** (user, 2026-12-14: "Finish, then 0.1.0"). Every React test at 47b1c58 (743) has a passing Vue twin of the same name, so the parity rows that waited on twins are done. Still open, none of them in the package: React's `bench/run.ts`, the docs' API reference tables, headless, performance, playground, changelog and versioning pages, and the docs theme picker (Phase 6). The packed tarball was installed into a fresh Vite app and type-checked (`skipLibCheck: false`) and built before publishing.

## 1.0: React 2.0/3.0 parity and the stable release (user, 2026-12-15: "finalize all the phases … so we can release stable version")

- **`toolbarControls` and the sidebar tab flags (`sidebar.columns/filters/views`) are ported as React 2.0/3.0 have them**: same names, defaults and JSDoc in `types.ts`, `sidebarTabs.ts` copied byte-identical, and the 16 new React tests have Vue twins of the same names. The user approved this API in React; the Vue port takes it unchanged, as parity requires (Rule 1 is met by React's approved signatures).
- **The React pin moves to `2b78929` (`@gridwise/react` 3.0.0).** The drift check passes there; only line offsets moved in the `types.ts` patch.
- **Both breaking defaults ship in one release, 1.0.0**, rather than as 0.2 then 0.3: before 1.0 a breaking change is a minor bump anyway, and 1.0 is where the API is promised stable, so users upgrade once.
- **A Vue-only test (`Export.test` "the toolbar export menu …") now opts into `toolbarControls.export`**, as React adjusted its own tests that click a hidden-by-default button.
- **The docs theme picker and `ExampleFrame`'s `DataGridThemeProvider` are ported** (they waited on theming), with a Vue-only e2e test (`site.spec`), since React has none.
- **`bench/run.ts` is copied** (drift `patch`: only the package name in its comment) and runs with `tsx`, as React's does.
- **`@tanstack/vue-table` and `@tanstack/vue-hotkeys` may not install their agent `skills`** (`permissions` in `pnpm-workspace.yaml`): the package doesn't need them, and it keeps third-party agent instructions out of the repo and installs quiet.
- **The remaining docs pages are ported** (props, events, ref, column-def, headless, performance, playground, changelog, versioning), with `PropsTable` and `scripts/generate-api.ts` and every `<PropsTable>` React's pages have. Differences:
  - `generate-api.ts` runs on Node's own type stripping (`node scripts/generate-api.ts`, Node 24 in CI) instead of `tsx`, so the docs need no new dependency; it imports `typescript` (the docs pin 5.9 for `vue-tsc`) where React needs a `typescript5` alias.
  - `PropsTable` takes a Vue-only `events` flag: the events page lists `DataGridEmits` as `@name` with its arguments. The props page leaves the emitted callbacks out of `DataGridProps` and adds `DataGridSlots`; `onCellEdit`, `onCellsEdit` and `onCellContextMenu` are listed as the props they are.
  - `PropsTable` is loaded asynchronously, so the 110 kB API JSON stays out of the docs' main chunk.
  - The changelog page renders `packages/datagrid/CHANGELOG.md` (written by Changesets from 1.0.0) when it exists, through MDX (`PackageChangelog.vue`, `resolve.dedupe: ['@mdx-js/vue']`), above hand-written 0.1.0 and alpha entries. React's page is all hand-written.
  - The versioning page has Vue's history: 1.0 notes (toolbar and sidebar defaults) in place of React's 1.x–3.0 notes and the package rename, which Vue users never had.
  - The performance page lists Vue's reasons (rows kept out of deep reactivity) in place of React's memoized cells, and names `packages/datagrid/bench/run.ts`.
  - The headless page drops React's note about helpers removed in 1.0: the Vue package never exported them.
  - Pages without a grid get a whole-article axe scan in `site.spec.ts` (React's a11y spec scans only grids); `/playground` and `/api/ref` joined the a11y spec's grid list.
- **Upgrade notes say what the sidebar flags really restore** (whole-branch review, 2026-12-15): `views: true` also shows the toolbar's Views button, which a default 0.1 grid didn't have; React behaves the same, so only the wording changed. Feature pages that mention toolbar buttons say how to turn them on.

## Sidebar panels, AG Grid style (user, 2026-12-15; React 4.0 / Vue 2.0)

- **Ported from the same change in React** (`feat/sidebar-panels`, spec `react-gridwise/docs/superpowers/specs/2026-12-15-sidebar-panels-design.md`): an always-shown vertical button strip, one panel at a time with a header and close button, a raised surface (`shadow-dg-menu`). Twins of React's updated and new `SidebarTabs` tests, same names.
- **No animation**: a slide-in/out was built, then removed at the user's request ("use the original animation"); the panel appears and disappears at once, as before.
- **The sidebar is a `complementary` landmark only while a panel is open**: the always-shown strip on every grid gave the docs home page several identical "Columns" landmarks (`landmark-unique`, caught by `site.spec`). Fixed in React too.
- **Template order matches React's DOM order** (strip on the outer edge, then the panel), by looping over `['strip', 'panel']` instead of CSS `order`, so keyboard order is the same in both ports.

## Group panel chip dragging (2026-12-15, React 4.2)

- **Chips are sortable in their own `DragDropProvider` inside the panel**, as React gives them their own `DndContext`; the panel's drop zone still registers with the header context because `GroupPanel.vue`'s setup runs outside the chips' provider. Each chip is its own component (`GroupChip.vue`; React keeps `GroupChip` inside `GroupPanel.tsx`) because `useSortable` needs a setup of its own.
- **During a drag the other chips don't slide aside; the chip under the pointer gets an accent ring.** React's sortable transforms move siblings with CSS; `@dnd-kit/vue`'s equivalent is `OptimisticSortingPlugin`, which moves DOM nodes Vue renders (see column drag), so only the keyboard plugin is kept. The drop result, the keyboard keys, the drag-out removal and the announcements are the same.
- **Drag-out and the header insert position read dnd-kit 0.5's drag shape** (`operation.shape.current.center`, `boundingRectangle`) where React reads `active.rect.current.translated`.


## External controls (2026-12-17, React 4.6 / Vue 2.6)

- **`ref.views` is the grid's own `useViews` object**, not a wrapper. React builds a live object (getters on a latest-value ref, actions in `flushSync`) so app code sees a change at once; Vue's `useViews` already returns one object with live getters and applies state immediately, so the extra layer would only cost bundle size.
- **`ref.canUndo()` and `ref.canRedo()` are reactive**: they still read the history at call time (as React's do), and also track its version, so an app can wrap them in `computed`. The docs examples (`ExternalControls`, `TourCustom`) read the ref's state through `computed` instead of React's copy-on-`onConfigChange` pattern.
- **The built-in views list is derived from a narrow `computed` of the `views` option.** Derived from the whole options getter, it was a new array on every prop change, and a parent rendering `ref.views.state` with inline props re-rendered forever (React re-renders per commit and has no such loop).
- The size budget for all features moved from 150 kB to 154 kB (150.06 kB with this port).

## Docs SEO and framework switcher (2026-12-21, from React's `feat/docs-seo`)

- **Same build plugin and data as React** (`scripts/seo-pages.ts` copied as-is, `brand/frameworks.ts` with `CURRENT_FRAMEWORK = 'vue'`), so the three sites list the same frameworks and write the same head tags. Twins of React's `seo.spec` and `frameworks.spec`, with Vue's title, URLs and switcher label; the small-screen test also checks that Escape closes only the list, not the drawer.
- **The app mounts after `router.isReady()` and the first page's module have resolved.** React preloads only the page module; a Vue app mounted before the router's first navigation renders the layout without a route for a tick. Page routes render the loaded module directly once it is loaded (a small wrapper around the async component), so the prerendered `#app` is replaced by the same page, never by "Loading…". Mounting can now come after the `load` event, so `site.spec`'s header-link test waits for the header before reading its links.
- **`prerender` runs on Node's type stripping** (`node scripts/prerender.ts`), like `generate-api.ts`, instead of React's `tsx`, and snapshots `#app` (Vue's mount point) instead of `#root`.
- **Getting Started has a `description` override**: the Vue page opens with the install tabs and "Vue 3.5 or newer is required", which made a poor search snippet. `<OtherFrameworks />` sits after that sentence, since the Vue page has no package paragraph.
- **The `toolbar` and `api/ref` descriptions say `toolbar-controls` and "template ref"**, as the Vue pages do.

## Shared logic in `@gridwise/core` (2026-12-26)

- **The framework-free modules moved to `@gridwise/core`**, which the React, Vue, Svelte and Angular packages depend on, so a fix is made once. Their tests moved too. The public API, the types and the built CSS are unchanged. What moved and why is in [`core-gridwise`](https://github.com/normanaranez/core-gridwise/blob/master/docs/DECISIONS.md).
- **`types.ts` stays here.** Core has its own copy of the framework-free types; `coreTypes` checks that the two are identical.
- **Files typed with TanStack Table stay here** (`core/columns.ts`, `core/features.ts`, `features/grouping/toggleGroup.ts`, …): the adapters pin `@tanstack/table-core` to different exact versions.
- **The drift check covers only files still copied from React.** The pinned React commit didn't move; the regenerated patches add the changed imports.
- **`theme/presets/index.ts` stays**, because it adds the Element Plus preset. `themePresets.test.ts` checks every preset in it, as React's `misc.test.ts` did here.
- **`write-excel-file` is now core's dependency**, still loaded on the first Excel export (`@gridwise/core/export-excel`).

## Fixes shared by the four grids (user, 2026-12-26)

- **A pending layout save is flushed on unmount.** The pacer cancels pending calls by default, so a change made in the last 300 ms was lost. The config save passes `onUnmount: (d) => d.flush()`; the other debounced calls (filters, search, sizing callbacks) still cancel.
- **`components/ownElement.ts` finds a grid's own rows.** A grid nested in a detail panel is inside the outer grid's scroll element and may use the same row ids, so a plain `querySelector` could return its rows.
- **The detail panel's row number is `Row`'s `aria-rowindex`**, and a header dropped on the group panel is announced as "on the group-by panel".

## Renaming columns (user, 2026-12-26)

- **Users rename a column from the header menu or with `F2`, only with `columnRenaming`.** It is off by default, so existing grids don't change. There is no double-click: a click on a header already sorts.
- **The title is layout: `config.columnLabels`**, so storage, saved views and undo work without more code. The column's id never changes. `getLabel` returns the new title, so menus, filters, exports and announcements use it.
- **The rules are in `@gridwise/core`** (`setColumnLabel`, `mergeConfig`): a saved layout without `columnLabels` restores the original titles, and doesn't keep the current ones.
- **A header that is the app's own component can't be renamed** unless `meta.renamable` is `true`, because the title replaces its content.
- **`RenameInput.vue` takes focus after `nextTick`**: the closing menu gives focus back to its button first, which would blur the text box and end the rename.
- **The size limit stays at 154 kB** (measured 151.02 kB).

## Dates, copying and accents (user, 2026-12-26)

- **The logic is in `@gridwise/core` 0.3.0** (its D16–D19): local dates in copies, CSV and Excel; copying follows `meta.exportValue`; `min` and `max` of dates.
- **The three searches ignore accents** (quick search, set filter list, column list) through core's `toSearchText`. Column text filters still tell accents apart, because servers copy their semantics.
- **The tree column's `exportValue` is marked `exportOnly`**, so a copied name doesn't get the indentation that exports have.

## Continuing a series (user, 2026-12-26)

- **`fillHandle` takes `'series'`**; `true` still copies, so nothing changes on upgrade. The rules are in `@gridwise/core` 0.4.0 (its D20).
- **`Mod+D` always copies**, as in Excel.
- **The bare `fill-handle` attribute still means `true`**: Vue only does so while `boolean` comes before `'series'` in the prop's type. A test guards it.
- **The headless size limit moved from 46 kB to 48 kB** (measured 46.16 kB, rounded up, plus 1 kB): the series rules come with cell editing.

## Ready-made languages (user, 2026-12-27)

- **`de`, `fr`, `es`, `ja` and `ar` are re-exported from `@gridwise/core` 0.5.0** (its D21), next to `en`, from the main and headless entries.
- **The texts for dragging columns are locale strings.** They were hard-coded in English; the English wording is the same.
- **`useDndInstructions` keeps dnd-kit's instructions in the grid's language**: dnd-kit writes them into the page once, so changing `locale` left them (and the group panel's) in the old one.
- **The sidebar's pin menu is at most 96 px wide.** Its German, French and Spanish texts left one or two letters of each column's name.

## Selection summary (user, 2026-12-27)

- **`showSelectionSummary` is off by default**, so nothing changes on upgrade. What counts and how it is worded are in `@gridwise/core` 0.6.0 (its D22).
- **It isn't a live region** (`aria-live="off"` inside the status bar): it changes with every cell a range grows by, which a screen reader would read out each time. The text can still be read by moving to it.
- **The size limits stay** (measured 152.8 of 154 kB).

## Filter editor draft (user, 2026-12-27)

From the approved design for two-condition filters in `core-gridwise` (step 1).

- **The filter editor keeps a draft.** The grid stores only finished filters, so a condition chosen before its value was lost: the menu showed it while the grid filtered by the default one. `ColumnFilter` now holds what the user entered and sends the grid only a changed filter. The draft goes when the filter changes from elsewhere, when the popup closes and when its sidebar section is collapsed.
- **Sidebar filter sections no longer follow the filter both ways.** A section opens when its column gets a filter; after that only the user closes it. Before, emptying the value closed the section in the middle of an edit.

## Two conditions in one filter (user, 2026-12-27)

- **`filterConditions` is 1 by default**, so nothing changes on upgrade. The format, matching and texts are in `@gridwise/core` 0.7.0 (its D23), and the design is in its `docs/superpowers/specs`.
- **The option only controls what the editor offers.** A filter that already has `more` is always applied, described and editable; otherwise a saved view could filter by something nobody can see.
- **A column with its own `filterFn` isn't offered a second condition** when the grid filters, because the function doesn't know `more`. With server filtering and tree data the function isn't used.
- **An offered block nobody has touched has no "Remove condition"**: there is nothing to remove.
- **The popup is placed again when its size changes**, because the editor grows while it is open.
- **While it is open, the popup keeps its side of the header as long as it fits there**, so typing in a filter list doesn't make it jump.
- **Text still waiting in the floating filter is dropped when a filter with several conditions arrives**, because it would erase the other conditions.
- **The size limits stay** (measured 153.89 of 154 kB).

## Date presets (user, 2026-12-27)

- **`dateFilterPresets` offers today's three by default**, so nothing changes on upgrade, and a server never gets a preset it doesn't know. The presets, the menu's order and the texts are in `@gridwise/core` 0.9.0 (its D25).
- **The option only controls what the editor offers.** A preset in use always filters, shows in the chip and is in the menu.
- **Chips and the floating row show a date only for conditions that use one**, and a date typed in the floating row replaces a preset. The editor keeps the date when a preset is picked from the menu, so that going back doesn't lose it.
- **The size limit for all features moved from 154 kB to 156 kB** (measured 154.43 kB, rounded up, plus 1 kB).

## Export options (user, 2026-12-27)

- **`exportDefaults` applies to every export, so the toolbar, the cell menu and `exportData` write the same kind of file.** Its `format` and `scope` only preselect the export menu: "Export CSV" always writes a CSV. Merging, picking columns, the CSV format and the sheet name are in `@gridwise/core` 0.10.0 (its D26).
- **The export menu has no new choices.** An app that wants them offers its own buttons.
- **The menu's rows are worked out, not stored:** what the user picked, else the default, else the usual ones, as long as the menu offers it. So a default of "selected" does nothing while no row is selected.
- **After "select all" across pages, the selected rows are fetched with `fetchAllForExport`,** minus the unticked ones and those `isRowSelectable` rejects. Not with server grouping or tree data: unticking a group excludes only its loaded rows, so its other rows would end up in the file. Without that function only the loaded rows can be written, as the docs say.

## React's fixes of 2026-12-30 (user, 2026-12-30)

- **`./headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions.** They were types only, as in React before its #99.
- **React now treats the provider's `density` as Vue does,** so that is no longer a difference. `components/ProviderDensity` is React's test.
- **Already right here:** Space on a focused header leaves the row selection alone, and the "select all" box keeps its mixed mark. React needed fixes for both; `components/HeaderAndSelectAll` pins them.
- **The React pin moved** the same day, see the next section.

## The React pin moved to 4.16.0 (user, 2026-12-30)

- **The port follows React at `c33b8fa` (4.16.0)**, before that `e57b2a9` (4.7.1). Every change to React's library source between the two was compared with this repo. Its features and fixes had been ported as React released them, so no behaviour was missing.
- **Every React test has a twin with the same file name and title.** Three browser tests were missing and are here now: the header's npm and GitHub counts (`e2e/header.spec.ts`, two) and axe on an open and a failed cell editor (`e2e/a11y.spec.ts`).
- **`pnpm check:twins` keeps it that way** (user, 2026-12-30): CI fails when a React test has no twin. It parses the tests with `typescript5` (TypeScript 5.9), because TypeScript 7 has no parser API for scripts. It compares titles, not assertions, and counts a skipped test as missing.

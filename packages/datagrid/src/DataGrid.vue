<script lang="ts">
import type { RowData } from '@tanstack/vue-table';
import type { GridColumn, GridLocale } from './types';
import type { TreeState } from './features/tree/useTreeData';
import { countVisible } from '@gridwise/core';

/** Keys and pastes aimed at the grid or a cell, not at an editor or a control inside a cell, header or detail panel. */
const INTERACTIVE =
  '[data-dg-detail], .dg-editor-wrap, input, select, textarea, button, a[href], [contenteditable="true"], [tabindex]:not([role="gridcell"]):not([role="grid"]):not([role="treegrid"])';
function isGridTarget(target: EventTarget | null, grid: HTMLElement): boolean {
  if (!(target instanceof HTMLElement) || !grid.contains(target)) return false;
  const hit = target.closest(INTERACTIVE);
  return !hit || !grid.contains(hit);
}

function sumSizes<TData extends RowData>(cols: GridColumn<TData>[]): number {
  let s = 0;
  for (const c of cols) s += c.getSize();
  return s;
}

/**
 * Footer row count. In tree mode the visible rows (including folder rows and
 * excluding collapsed ones) don't compare with the data length, so count the
 * whole filtered tree against the whole tree instead.
 */
function footerCount<TData>(tree: TreeState<TData> | null, shown: number, total: number | undefined, locale: GridLocale): string {
  if (!tree) return locale.rowsCount(shown, total);
  const all = tree.model.all.length;
  const kept = countVisible(tree.visible);
  return kept === all ? locale.rowsCount(all, undefined) : locale.rowsCount(kept, all);
}
</script>

<script setup lang="ts" generic="TData extends RowData">
/**
 * The data grid component.
 *
 * @example
 * <DataGrid :columns="columns" :data="rows" :get-row-id="(r) => r.id" />
 */
import { computed, getCurrentInstance, h, onBeforeUnmount, onBeforeUpdate, ref, shallowRef, watch, type FunctionalComponent, type VNodeChild } from 'vue';
import { useFormatForDisplay } from '@tanstack/vue-hotkeys';
import {
  buildExportHeaderRows,
  defaultTheme,
  exportCsv,
  filterSelected,
  fitWidths,
  formatValue,
  getCopyValue,
  getExportValue,
  groupInsertIndex,
  innerWidth,
  isServerNode,
  mergeBounds,
  mergeExportOptions,
  parseConfig,
  pickExportColumns,
  rangeToMatrix,
  resolveHotkeys,
  resolveSidebarTabs,
  resolveTheme,
  themeToCssVars,
  toTsv,
  TREE_COLUMN_ID,
  writeClipboard,
  type ExportTable,
  type NavigationKey,
} from '@gridwise/core';
import type {
  DataGridEmits,
  DataGridRef,
  DataGridSlots,
  ExportOptions,
  GridColumnDef,
  GridConfig,
  GridRow,
  ConfigChangeMeta,
  SidebarTab,
} from './types';
import { useDataGrid, type UseDataGridOptions } from './core/useDataGrid';
import { isSystemColumn } from './core/columns';
import { useFillHandle } from './features/fill/useFillHandle';
import Pager from './features/pagination/Pager.vue';
import GroupPanel, { GROUP_PANEL_ID } from './features/grouping/GroupPanel.vue';
import FooterTotals from './features/grouping/FooterTotals.vue';
import SelectionSummary from './features/selection/SelectionSummary.vue';
import PinnedRows from './features/pinnedRows/PinnedRows.vue';
import { ownElement } from './components/ownElement';
import { provideGridUi, type DataGridComponentProps, type GridUiContextValue } from './components/GridContext';
import type { ColumnLayout } from './components/layout';
import Header from './components/Header/Header.vue';
import VirtualBody, { LOADING_MORE_ROWS } from './components/Body/VirtualBody.vue';
import ColumnDndContext, { type DropRect } from './features/dnd/HeaderDndContext.vue';
import FilterChips from './features/filter/FilterChips.vue';
import { createSelectionColumn } from './features/selection/SelectionColumn';
import { useRowDrag } from './features/rowDrag/useRowDrag';
import { createDragColumn } from './features/rowDrag/DragColumn';
import RowDragPreview from './features/rowDrag/RowDragPreview.vue';
import { createExpandColumn, detailModeOf, setAllDetails, setDetail, type DetailTable } from './features/detail/useMasterDetail';
import Announcer, { type AnnouncerHandle } from './components/Announcer.vue';
import Toolbar from './components/Toolbar/Toolbar.vue';
import ColumnsSidebar from './components/Sidebar/ColumnsSidebar.vue';
import ShortcutsDialog from './components/Overlay/ShortcutsDialog.vue';
import CellMenu, { type CellMenuTarget } from './features/menu/CellMenu.vue';
import { Empty, ErrorState, Loading } from './components/Overlay/Overlays';
import { useGridVirtualizer } from './features/virtual/useGridVirtualizer';
import { useGridHotkeys } from './features/hotkeys/useGridHotkeys';
import { provideLocale } from './features/i18n/LocaleProvider';
import { useThemeContext } from './theme/ThemeProvider';
import { toggleGroupRow } from './features/grouping/toggleGroup';
import { useWarnOnce } from './core/warnOnce';
import { useClientReady } from './core/ssr';
import { useStickyStacks } from './features/pinnedRows/useStickyStacks';
import type { EditingInternal } from './features/editing/useCellEditing';

const props = withDefaults(defineProps<DataGridComponentProps<TData>>(), {
  selectionMode: 'none',
  overscan: 8,
  columnOverscan: 2,
  loadMoreThreshold: 10,
  floatingFilters: false,
  filterConditions: undefined,
  dateFilterPresets: undefined,
  exportDefaults: undefined,
  columnRenaming: false,
  fitColumns: false,
  showToolbar: true,
  copyHeaders: false,
  height: 480,
  width: '100%',
  // Tri-state and optional booleans: unset means what React's `undefined` means, never `false`.
  checkboxSelection: undefined,
  manualSorting: undefined,
  manualFiltering: undefined,
  pagination: undefined,
  cellContextMenu: undefined,
  rowDrag: undefined,
  fillHandle: undefined,
  dynamicRowHeight: undefined,
  cellSelection: undefined,
  showGroupPanel: undefined,
  showFooterTotals: undefined,
  showSelectionSummary: undefined,
  // `VNodeChild` includes `boolean`, so these compile to Boolean props: without a default, unset reads as `false`.
  emptyState: undefined,
  loadingState: undefined,
});
const emit = defineEmits<DataGridEmits<TData>>();
const slots = defineSlots<DataGridSlots<TData>>();

const checkboxSelection = computed(() => props.checkboxSelection ?? props.selectionMode === 'multiple');
const sidebarTabs = computed(() => resolveSidebarTabs(props.sidebar));
// With every tab off there is nothing to show, so there is no sidebar or toggle.
const sidebarEnabled = computed(() => (props.sidebar?.enabled ?? true) && sidebarTabs.value.length > 0);
// The panel shown lives here, not in the sidebar, so `ref.openSidebar(tab)` can choose it.
const chosenTab = ref<SidebarTab | undefined>(props.sidebar?.defaultTab);
// A tab that isn't shown (an old defaultTab, or one turned off later) falls back to the first.
const sidebarTab = computed<SidebarTab>(() =>
  chosenTab.value && sidebarTabs.value.includes(chosenTab.value) ? chosenTab.value : (sidebarTabs.value[0] ?? 'columns'),
);
const setSidebarTab = (tab: SidebarTab) => (chosenTab.value = tab);
// Where focus goes when a panel opened from outside (no button strip) closes: the control that opened it.
let sidebarOpener: HTMLElement | null = null;
const sidebarReturnFocus = () => (sidebarOpener?.isConnected ? sidebarOpener : scrollRef.value);
const isRtl = computed(() => props.dir === 'rtl');
const classNames = computed(() => props.classNames ?? {});

/* ------------------------------ grid model ----------------------------- */

// `slots` isn't reactive, so which slots are present is snapshotted here and refreshed before every update: a slot
// the parent adds or removes later turns its feature on or off, as a React render prop does. Slot functions are read
// lazily, so their content stays current.
const SLOT_NAMES = ['detail', 'toolbar', 'tree-label', 'empty', 'loading', 'error'] as const;
type SlotName = (typeof SLOT_NAMES)[number];
const slotPresence = () => Object.fromEntries(SLOT_NAMES.map((n) => [n, !!slots[n]])) as Record<SlotName, boolean>;
const hasSlot = shallowRef(slotPresence());
onBeforeUpdate(() => {
  const next = slotPresence();
  if (SLOT_NAMES.some((n) => next[n] !== hasSlot.value[n])) hasSlot.value = next;
});

// Master-detail is on with the `#detail` slot (it wins) or `renderDetail`; the core only knows `renderDetail`.
const renderDetail = computed<((row: GridRow<TData>) => VNodeChild) | undefined>(() =>
  hasSlot.value.detail ? (row) => slots.detail!({ row }) : props.renderDetail,
);

// The `#tree-label` slot wins over `treeData.column.renderLabel`; the core only knows `renderLabel`.
const treeData = computed(() => {
  const t = props.treeData;
  if (!t || !hasSlot.value['tree-label']) return t;
  const label = (row: GridRow<TData>, text: string) => slots['tree-label']!({ row, label: text });
  return { ...t, column: { ...t.column, renderLabel: label } };
});

const systemColumns = computed<GridColumnDef<TData>[]>(() => {
  const cols: GridColumnDef<TData>[] = [];
  if (props.rowDrag) cols.push(createDragColumn<TData>());
  // Tree data uses row expansion itself, so it takes precedence over master-detail.
  if (renderDetail.value && !props.treeData) cols.push(createExpandColumn<TData>());
  if (checkboxSelection.value && props.selectionMode !== 'none') cols.push(createSelectionColumn<TData>());
  return cols;
});

// A callback is handed to the grid only while someone listens, as React's optional callback props are: the grid
// skips work (building `selectedRows`) for callbacks nobody set.
const instance = getCurrentInstance()!;
const listening = (name: string) => !!instance.vnode.props?.[name];
const onConfigChange = (config: GridConfig, change: ConfigChangeMeta) => {
  emit('update:config', config);
  emit('config-change', config, change);
};
const callbacks = (): Partial<UseDataGridOptions<TData>> => ({
  ...(listening('onConfigChange') || listening('onUpdate:config') ? { onConfigChange } : {}),
  ...(listening('onPaginationChange') ? { onPaginationChange: (s) => emit('pagination-change', s) } : {}),
  ...(listening('onSortChange') ? { onSortChange: (s) => emit('sort-change', s) } : {}),
  ...(listening('onFilterChange') ? { onFilterChange: (f, g) => emit('filter-change', f, g) } : {}),
  ...(listening('onColumnOrderChange') ? { onColumnOrderChange: (o, m) => emit('column-order-change', o, m) } : {}),
  ...(listening('onColumnSizingChange') ? { onColumnSizingChange: (s) => emit('column-sizing-change', s) } : {}),
  ...(listening('onColumnPinningChange') ? { onColumnPinningChange: (p, m) => emit('column-pinning-change', p, m) } : {}),
  ...(listening('onColumnVisibilityChange') ? { onColumnVisibilityChange: (v) => emit('column-visibility-change', v) } : {}),
  ...(listening('onSelectionChange') ? { onSelectionChange: (s, rows) => emit('selection-change', s, rows) } : {}),
  ...(listening('onDetailExpandedChange') ? { onDetailExpandedChange: (row: TData, open: boolean) => emit('detail-expanded-change', row, open) } : {}),
});

// A theme provider's density is the starting one: the grid's own `initialConfig`, stored layouts and the user's choice
// win, as in React.
const themeCtx = useThemeContext();
const initialConfig = computed(() => {
  const density = themeCtx().density;
  const own = props.initialConfig;
  return density && !own?.density ? { ...own, density } : own;
});

const grid = useDataGrid<TData>(
  () =>
    ({
      ...props,
      ...callbacks(),
      initialConfig: initialConfig.value,
      renderDetail: renderDetail.value,
      treeData: treeData.value,
      selectionMode: props.selectionMode,
      systemColumns: systemColumns.value,
    }) as UseDataGridOptions<TData>,
);
const table = grid.table;
const detailTable = table as unknown as DetailTable<TData>;
// React calls `onDetailExpandedChange`; here it's the `detail-expanded-change` event.
const onDetailToggle = (row: TData, expanded: boolean) => emit('detail-expanded-change', row, expanded);
/** Opens or closes a row's detail panel: the expand button, the hotkey and the ref all come here. */
const toggleDetail = (row: GridRow<TData>, expanded: boolean) => setDetail(detailTable, row, expanded, detailModeOf(props), onDetailToggle);
const locale = provideLocale(() => props.locale);

/* -------------------------------- theme -------------------------------- */

const theme = computed(() => resolveTheme(props.theme ?? themeCtx().theme, defaultTheme));
const colorMode = computed(() => props.colorMode ?? themeCtx().colorMode ?? 'light');
const density = computed(() => grid.config.density);
const cssVars = computed(() => themeToCssVars(theme.value, colorMode.value, density.value));
const rowHeight = computed(() => props.rowHeight ?? theme.value.density[density.value].rowHeight);
const headerHeight = computed(() => theme.value.density[density.value].headerHeight);

/* -------------------------------- layout ------------------------------- */

const rootRef = ref<HTMLDivElement | null>(null);
const scrollRef = ref<HTMLDivElement | null>(null);
const searchRef = ref<HTMLInputElement | null>(null);
const portal = shallowRef<HTMLElement | null>(null);

/** A header dropped on another header moves it there (the move rules refuse other parents). */
/** Header drop: onto the group panel groups by the column where it lands among the chips, otherwise reorders. */
const onHeaderDrop = (activeId: string, overId: string, dropRect?: DropRect | null) => {
  if (overId === GROUP_PANEL_ID) {
    const grouping = grid.config.grouping ?? [];
    const isLeaf = (grid.columnIndex.get(activeId)?.children.length ?? 0) === 0;
    if (!isLeaf || grouping.includes(activeId)) return false;
    // This grid's panel comes before any nested grid's in the DOM; its chips are its direct children.
    const panel = rootRef.value?.querySelector('[data-dg-group-panel]');
    const chips = Array.from(panel?.querySelectorAll(':scope > [data-dg-group-chip]') ?? [], (c) => c.getBoundingClientRect());
    const at = dropRect
      ? groupInsertIndex(chips, { x: dropRect.left + dropRect.width / 2, y: dropRect.top + dropRect.height / 2 }, isRtl.value)
      : grouping.length;
    grid.actions.setGrouping([...grouping.slice(0, at), activeId, ...grouping.slice(at)]);
    return true;
  }
  return grid.actions.moveColumn(activeId, overId);
};

const regions = computed(() => {
  const start = table.getStartVisibleLeafColumns();
  const center = table.getCenterVisibleLeafColumns();
  const end = table.getEndVisibleLeafColumns();
  return { start, center, end, startWidth: sumSizes(start), centerWidth: sumSizes(center), endWidth: sumSizes(end) };
});
const centerSizes = computed(() => regions.value.center.map((c) => c.getSize()));

const headerRowCount = computed(() => table.getHeaderGroups().length + (props.floatingFilters ? 1 : 0));
const loadingMore = computed(() => grid.data.isServer && grid.data.hasNextPage && grid.rows.length > 0 && grid.data.isFetching);
const rowCount = computed(() => grid.rows.length + (loadingMore.value ? LOADING_MORE_ROWS : 0));

const pinnedTopCount = computed(() => props.pinnedTopRows?.length ?? 0);
const pinnedBottomCount = computed(() => props.pinnedBottomRows?.length ?? 0);
const stacks = useStickyStacks(scrollRef, [pinnedTopCount, pinnedBottomCount, () => !!props.showFooterTotals, headerRowCount]);

const { rowVirtualizer, columnVirtualizer } = useGridVirtualizer(() => ({
  scrollRef,
  rowCount: rowCount.value,
  rowHeight: rowHeight.value,
  getRowKey: (i: number) => grid.rows[i]?.id ?? `__skeleton_${i}`,
  dynamicRowHeight: !!props.dynamicRowHeight || !!props.renderDetail || hasSlot.value.detail,
  overscan: props.overscan,
  centerColumnSizes: centerSizes.value,
  startPinnedWidth: regions.value.startWidth,
  endPinnedWidth: regions.value.endWidth,
  columnOverscan: props.columnOverscan,
  isRtl: isRtl.value,
  headerHeight: headerHeight.value * headerRowCount.value,
  // Row offsets start below the top stack, so a row aligned to the bottom must
  // clear both stacks: the top one pushes it down, the bottom one covers it.
  footerHeight: stacks.value.top + stacks.value.bottom,
}));

const layout = computed<ColumnLayout<TData>>(() => {
  const { start, center, end, startWidth, centerWidth, endWidth } = regions.value;
  const virtualColumns = columnVirtualizer.value.getVirtualItems();
  const first = virtualColumns[0]?.index ?? 0;
  const last = virtualColumns[virtualColumns.length - 1]?.index ?? center.length - 1;
  const visibleCenter = center.slice(first, last + 1);
  let offset = 0;
  for (let i = 0; i < first; i++) offset += center[i]?.getSize() ?? 0;
  const displayColumns = [...start, ...center, ...end];
  return {
    start,
    center,
    end,
    startWidth,
    centerWidth,
    endWidth,
    totalWidth: startWidth + centerWidth + endWidth,
    visibleCenter,
    centerOffset: offset,
    centerRange: [offset, offset + sumSizes(visibleCenter)],
    displayColumns,
    ariaColIndex: new Map(displayColumns.map((c, i) => [c.id, i + 1])),
  };
});

/* --------------------------- keyboard & focus -------------------------- */

let keyboardNav = false;
const editing = grid.editing as EditingInternal<TData>;
const focusedKey = computed(() => {
  const f = table.getFocusedCell();
  return f ? `${f.row.id}::${f.column.id}` : null;
});

watch(
  focusedKey,
  (_key, _old, onCleanup) => {
    const focused = table.getFocusedCell();
    if (!focused || !keyboardNav) return;
    keyboardNav = false;
    const rowIndex = grid.rows.findIndex((r) => r.id === focused.row.id);
    if (rowIndex >= 0) rowVirtualizer.value.scrollToIndex(rowIndex, { align: 'auto' });
    const centerIndex = regions.value.center.findIndex((c) => c.id === focused.column.id);
    if (centerIndex >= 0) columnVirtualizer.value.scrollToIndex(centerIndex, { align: 'auto' });
    const id = requestAnimationFrame(() => {
      // An open editor keeps focus; the cell gets it back when the editor closes.
      if (editing.active) return;
      const el = ownElement(
        scrollRef.value,
        `[data-row-id="${CSS.escape(focused.row.id)}"] [data-col-id="${CSS.escape(focused.column.id)}"]`,
      );
      el?.focus({ preventScroll: true });
    });
    onCleanup(() => cancelAnimationFrame(id));
  },
  { flush: 'post' },
);

const navColumns = computed(() => layout.value.displayColumns.filter((c) => !isSystemColumn(c.id)));

/* ------------------------------- editing ------------------------------- */

/** Focuses a cell. When its row is gone by then (filtered out by the edit), the row now at `fallbackIndex` gets it. */
const focusCell = (rowId: string, columnId: string, fallbackIndex?: number) => {
  keyboardNav = true;
  table.setFocusedCell(rowId, columnId);
  requestAnimationFrame(() => {
    // An editor opened since (Tab, double-click): it keeps focus.
    if (editing.active) return;
    let id = rowId;
    const latest = grid.rows;
    if (fallbackIndex !== undefined && latest.length && !latest.some((r) => r.id === rowId)) {
      id = (latest[Math.min(fallbackIndex, latest.length - 1)] as (typeof latest)[number]).id;
      table.setFocusedCell(id, columnId);
    }
    const el = ownElement(
      scrollRef.value,
      `[data-row-id="${CSS.escape(id)}"] [role="gridcell"][data-col-id="${CSS.escape(columnId)}"]`,
    );
    el?.focus({ preventScroll: true });
  });
};

// A new page: start at its top, and keep keyboard focus on a row that is on screen.
const pageKey = computed(() => (grid.pagination ? `${grid.pagination.pageIndex}:${grid.pagination.pageSize}` : ''));
// Read before the DOM changes: by the time the post-flush watcher runs, the focused row has left the DOM and taken
// focus with it.
let gridHadFocus = false;
watch(pageKey, () => (gridHadFocus = !!scrollRef.value?.contains(document.activeElement)), { flush: 'pre' });
watch(
  pageKey,
  () => {
    if (scrollRef.value) scrollRef.value.scrollTop = 0;
    const cell = table.getFocusedCell();
    const first = grid.rows[0];
    if (cell && first && gridHadFocus) focusCell(first.id, cell.column.id, 0);
  },
  { flush: 'post' },
);

/** The next or previous editable cell in display order, wrapping across rows; null at the grid's ends. */
const nextEditable = (rowId: string, columnId: string, dir: 1 | -1, sameRow: boolean) => {
  const rows = grid.rows;
  const cols = navColumns.value;
  let r = rows.findIndex((x) => x.id === rowId);
  let c = cols.findIndex((x) => x.id === columnId);
  if (r < 0 || c < 0) return null;
  for (let guard = 0; guard < rows.length * cols.length; guard++) {
    c += dir;
    if (c < 0 || c >= cols.length) {
      if (sameRow) return null;
      r += dir;
      if (r < 0 || r >= rows.length) return null;
      c = dir > 0 ? 0 : cols.length - 1;
    }
    const row = rows[r];
    const col = cols[c];
    if (row && col && editing.isEditable(row, col.id) && editing.editorOf(col.id) !== 'checkbox') return { rowId: row.id, columnId: col.id };
  }
  return null;
};

// After a commit closes an editor: move focus as Enter (down/up) or Tab (next/previous editable cell) would.
const announcerRef = ref<AnnouncerHandle | null>(null);
editing.setAnnouncer((text) => announcerRef.value?.announce(text));
// The rows as last rendered, like the `rows` React's handler closes over: a commit that filters or re-sorts the
// edited row away has already changed `grid.rows` when the handler runs, and focus must go by where the row *was*.
let renderedRows = grid.rows;
watch(
  () => grid.rows,
  (r) => (renderedRows = r),
  { flush: 'post' },
);
editing.setMoveHandler((move, from) => {
  const rows = renderedRows;
  if (move === 'none') {
    // Closed from code (stopEditing) while the editor had focus: keep the user's place. A blur to elsewhere
    // leaves focus where the user put it.
    if (scrollRef.value?.contains(document.activeElement)) {
      focusCell(from.rowId, from.columnId, Math.max(0, rows.findIndex((x) => x.id === from.rowId)));
    }
    return;
  }
  if (move === 'down' || move === 'up') {
    const i = rows.findIndex((x) => x.id === from.rowId);
    const target = rows[i + (move === 'down' ? 1 : -1)];
    focusCell(target && !isServerNode(target.original) ? target.id : from.rowId, from.columnId);
    return;
  }
  const next = nextEditable(from.rowId, from.columnId, move === 'next' ? 1 : -1, false);
  if (!next) {
    focusCell(from.rowId, from.columnId);
    return;
  }
  keyboardNav = true;
  table.setFocusedCell(next.rowId, next.columnId);
  editing.start(next.rowId, next.columnId);
});
onBeforeUnmount(() => {
  editing.setMoveHandler(null);
  editing.setAnnouncer(null);
});

const moveRowEditor = (rowId: string, columnId: string, move: 'next' | 'previous') => {
  const next = nextEditable(rowId, columnId, move === 'next' ? 1 : -1, true);
  if (!next) return;
  table.setFocusedCell(next.rowId, next.columnId);
  editing.start(next.rowId, next.columnId);
};

// Typing a printable character on an editable cell starts editing with it. Capture phase, so it runs
// before the grid's shortcuts (a key bound to a shortcut still types into the cell).
watch(
  () => [scrollRef.value, editing.hasEditableColumns] as const,
  ([el, editable], _old, onCleanup) => {
    if (!el || !editable) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      // Only keys aimed at the grid or a cell: an open editor, detail panels and header controls keep theirs.
      if (!isGridTarget(e.target, el) || editing.active) return;
      const f = table.getFocusedCell();
      if (!f || !editing.isEditable(f.row, f.column.id)) return;
      const editor = editing.editorOf(f.column.id);
      if (editor === 'checkbox') return;
      e.preventDefault();
      e.stopPropagation();
      editing.start(f.row.id, f.column.id, editor === 'select' ? undefined : e.key);
    };
    el.addEventListener('keydown', onKeyDown, true);
    onCleanup(() => el.removeEventListener('keydown', onKeyDown, true));
  },
  { flush: 'post' },
);

// Paste uses the browser's own paste event (Mod+V, Edit menu, context menu), so it needs no clipboard permission.
// Its binding can only be turned off.
const pasteBinding = computed(() => props.hotkeys?.bindings?.paste);
const pasteEnabled = computed(() => props.hotkeys?.enabled !== false && pasteBinding.value !== null);
useWarnOnce(
  () => props.toolbarControls?.sidebarToggle !== undefined,
  '[DataGrid] toolbarControls.sidebarToggle is deprecated and does nothing: the sidebar has its own buttons. Use ref.openSidebar() for your own control.',
);
useWarnOnce(
  () => pasteBinding.value !== undefined && pasteBinding.value !== null && pasteBinding.value !== 'Mod+V',
  "[DataGrid] hotkeys.bindings.paste can only be null (paste off). Paste follows the browser's paste shortcut.",
);
watch(
  () => [scrollRef.value, editing.hasEditableColumns, pasteEnabled.value] as const,
  ([el, editable, enabled], _old, onCleanup) => {
    if (!el || !editable || !enabled) return;
    const onPaste = (e: ClipboardEvent) => {
      if (!isGridTarget(e.target, el) || editing.active) return;
      const text = e.clipboardData?.getData('text/plain');
      if (!text) return;
      e.preventDefault();
      editing.paste(text);
    };
    el.addEventListener('paste', onPaste);
    onCleanup(() => el.removeEventListener('paste', onPaste));
  },
  { flush: 'post' },
);

const navigate = (key: NavigationKey, extend: boolean) => {
  keyboardNav = true;
  const rows = grid.rows;
  const cols = navColumns.value;
  const swap = (d: 'left' | 'right') => (isRtl.value ? (d === 'left' ? 'right' : 'left') : d);
  const focusedNow = table.getFocusedCell();
  if (key === 'activate' || key === 'edit' || key === 'editEmpty' || key === 'escape') {
    if (!focusedNow) return;
    // F2 on a header renames its column (HeaderCell), so it must not edit the cell focused before.
    if (key === 'edit' && props.columnRenaming && document.activeElement?.closest('[role="columnheader"]')) return;
    const { row, column } = focusedNow;
    if (key === 'activate' && grid.isGroupRow(row)) {
      toggleGroupRow(row);
      return;
    }
    if (key === 'escape') {
      editing.clearError(row.id, column.id);
      return;
    }
    // Backspace with a multi-cell range clears it (Macs have no Delete key).
    if (key === 'editEmpty' && table.getSelectedCellCount() > 1) {
      editing.clear();
      return;
    }
    if (!editing.isEditable(row, column.id)) return;
    if (editing.editorOf(column.id) === 'checkbox') {
      if (key === 'activate') editing.toggle(row.id, column.id);
      return;
    }
    editing.start(row.id, column.id, key === 'editEmpty' ? '' : undefined);
    return;
  }
  // Grouped rows: on a group row (any column) → expands and ← collapses or goes to the parent group;
  // ← on a data row's first column focuses its group row.
  if (grid.grouped && !extend && focusedNow && (key === 'left' || key === 'right')) {
    const row = focusedNow.row;
    const forward = key === 'right';
    const parent = row.getParentRow();
    if (grid.isGroupRow(row)) {
      if (forward !== row.getIsExpanded()) {
        toggleGroupRow(row, forward);
        return;
      }
      if (!forward && parent) {
        table.setFocusedCell(parent.id, focusedNow.column.id);
        return;
      }
      if (!forward) return;
    } else if (!forward && parent && grid.isGroupRow(parent) && focusedNow.column.id === cols[0]?.id) {
      table.setFocusedCell(parent.id, focusedNow.column.id);
      return;
    }
  }
  if (key === 'up' || key === 'down' || key === 'left' || key === 'right') {
    const dir = key === 'left' || key === 'right' ? swap(key) : key;
    // Tree data: on the tree column, → expands and ← collapses (or goes to the parent).
    const focused = table.getFocusedCell();
    if (!extend && focused && focused.column.id === TREE_COLUMN_ID && (key === 'left' || key === 'right')) {
      const row = focused.row;
      const forward = key === 'right';
      if (forward && row.getCanExpand() && !row.getIsExpanded()) {
        row.toggleExpanded(true);
        return;
      }
      if (!forward && row.getCanExpand() && row.getIsExpanded()) {
        row.toggleExpanded(false);
        return;
      }
      const parent = row.getParentRow();
      if (!forward && parent) {
        table.setFocusedCell(parent.id, TREE_COLUMN_ID);
        return;
      }
    }
    if (!table.getFocusedCell()) {
      const r = rows[0];
      const c = cols[0];
      if (r && c) table.setFocusedCell(r.id, c.id);
      return;
    }
    if (extend) table.extendCellSelection(dir);
    else table.moveCellSelection(dir);
    return;
  }
  const cur = table.getFocusedCell();
  const rowIndex = cur ? rows.findIndex((r) => r.id === cur.row.id) : 0;
  const colId = cur?.column.id ?? cols[0]?.id;
  const page = Math.max(1, Math.floor((scrollRef.value?.clientHeight ?? 400) / rowHeight.value) - headerRowCount.value);
  let r = rowIndex;
  let c = colId;
  if (key === 'home') c = cols[0]?.id;
  else if (key === 'end') c = cols[cols.length - 1]?.id;
  else if (key === 'pageUp') r = Math.max(0, rowIndex - page);
  else if (key === 'pageDown') r = Math.min(rows.length - 1, rowIndex + page);
  else if (key === 'gridStart') {
    r = 0;
    c = cols[0]?.id;
  } else if (key === 'gridEnd') {
    r = rows.length - 1;
    c = cols[cols.length - 1]?.id;
  }
  const row = rows[r];
  if (row && c) table.setFocusedCell(row.id, c);
};

/** Column the keyboard is on: the focused header or the focused cell. */
const getFocusedColumnId = (): string | null => {
  const active = document.activeElement as HTMLElement | null;
  const header = active?.closest<HTMLElement>('[role="columnheader"][data-col-id]');
  if (header && rootRef.value?.contains(header)) return header.dataset.colId ?? null;
  return table.getFocusedCell()?.column.id ?? null;
};

/**
 * Data rows in display order: a collapsed group stands for every row inside it, and group rows
 * and server placeholder rows are left out (they aren't data).
 */
const dataRowsInOrder = () =>
  table.getRowModel().rows.flatMap((r) => {
    if (isServerNode(r.original)) return [];
    if (!grid.isGroupRow(r)) return [r];
    if (r.getIsExpanded()) return [];
    return r.getLeafRows().filter((l) => !l.getIsGrouped() && !isServerNode(l.original));
  });

/* ------------------------------ clipboard ------------------------------ */

const copySelection = async (withHeaders: boolean = props.copyHeaders): Promise<string> => {
  const bounds = mergeBounds(table.getCellSelectionBounds());
  const indexes = table.getCellSelectionColumnIndexes();
  const byIndex: string[] = [];
  for (const [id, i] of Object.entries(indexes)) byIndex[i] = id;
  const modelRows = table.getRowModel().rows;
  let text = '';
  if (bounds && table.getSelectedCellCount() > 1) {
    const cols: number[] = [];
    for (let c = bounds.minColumnIndex; c <= bounds.maxColumnIndex; c++) {
      const id = byIndex[c];
      if (id && !isSystemColumn(id)) cols.push(c);
    }
    const matrix = rangeToMatrix(
      { ...bounds, minColumnIndex: 0, maxColumnIndex: cols.length - 1 },
      (r, ci) => {
        const row = modelRows[r];
        const id = byIndex[cols[ci] as number] as string;
        return row ? getCopyValue(row.getValue(id), row.original, grid.getColumnInfo(id)?.meta) : '';
      },
      withHeaders ? (ci) => grid.getLabel(byIndex[cols[ci] as number] as string) : undefined,
    );
    text = toTsv(matrix);
  } else {
    const selected = dataRowsInOrder().filter((r) => grid.selection.isSelected(r.id));
    if (selected.length) {
      const cols = navColumns.value.filter((c) => c.columnDef.meta?.exportable !== false);
      const matrix: unknown[][] = selected.map((row) => cols.map((c) => getCopyValue(row.getValue(c.id), row.original, c.columnDef.meta)));
      if (withHeaders) matrix.unshift(cols.map((c) => grid.getLabel(c.id)));
      text = toTsv(matrix);
    } else {
      const f = table.getFocusedCell();
      if (f) text = toTsv([[getCopyValue(f.getValue(), f.row.original, f.column.columnDef.meta)]]);
    }
  }
  if (text) await writeClipboard(text);
  return text;
};

/* -------------------------------- export ------------------------------- */

const exportProgress = shallowRef<{ loaded: number; total?: number } | null>(null);
const exportMenuOpen = ref(false);
let exportAbort: AbortController | null = null;

const exportData = async (given: ExportOptions) => {
  const options = mergeExportOptions(given, props.exportDefaults);
  const data = grid.data;
  const config = grid.config;
  const scope = options.scope ?? (data.isServer ? 'loaded' : 'all');
  const cols = pickExportColumns(navColumns.value, grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id)), options.columns);
  const leaves = cols.map((c) => {
    const node = grid.columnIndex.get(c.id);
    const path: { id: string; label: string }[] = [];
    let cur = node;
    while (cur) {
      path.unshift({ id: cur.id, label: grid.getLabel(cur.id) });
      cur = cur.parentId ? grid.columnIndex.get(cur.parentId) : undefined;
    }
    return { id: c.id, path };
  });
  const valueOf = (original: TData, index: number, col: GridColumn<TData>) =>
    getExportValue(col.accessorFn ? col.accessorFn(original, index) : undefined, original, col.columnDef.meta);

  let originals: TData[];
  // "Select all" across pages: the selected rows include ones that are not loaded. A group's or a tree's are not fetched:
  // the selection can't tell which of them were unticked with their group or parent.
  const selection = grid.selection.state;
  const allSelected = scope === 'selected' && selection.mode === 'all';
  const fetchSelected = allSelected && !grid.serverGroups && !grid.tree;
  if ((scope === 'all' || fetchSelected) && data.isServer && props.fetchAllForExport) {
    const controller = new AbortController();
    exportAbort = controller;
    exportProgress.value = { loaded: 0 };
    try {
      originals = await props.fetchAllForExport({
        sorting: config.sorting,
        columnFilters: config.columnFilters,
        globalFilter: config.globalFilter ?? '',
        signal: controller.signal,
        onProgress: (loaded, total) => (exportProgress.value = total === undefined ? { loaded } : { loaded, total }),
      });
    } finally {
      exportProgress.value = null;
      exportAbort = null;
    }
    if (controller.signal.aborted) return;
    if (allSelected) originals = filterSelected(originals, selection, props.getRowId);
  } else if (grid.serverGroups) {
    // Server grouping: loaded rows, whether their group is open or not.
    originals = scope === 'selected' ? grid.selection.selectedRows() : grid.serverGroups.loadedRows();
  } else if (scope === 'selected') {
    originals = dataRowsInOrder()
      .filter((r) => grid.selection.isSelected(r.id))
      .map((r) => r.original);
  } else {
    originals = dataRowsInOrder().map((r) => r.original);
  }
  const selectable = props.isRowSelectable;
  if (allSelected && selectable) originals = originals.filter((o) => selectable(o));

  const exportTable: ExportTable = {
    headerRows: buildExportHeaderRows(leaves),
    columns: cols.map((c) => ({ id: c.id, label: grid.getLabel(c.id), width: c.getSize() })),
    rows: originals.map((o, i) => cols.map((c) => valueOf(o, i, c))),
  };
  const fileName = options.fileName ?? 'export';
  const includeHeaders = options.includeHeaders ?? true;
  if (options.format === 'xlsx') {
    const { exportExcel } = await import('@gridwise/core/export-excel');
    await exportExcel(exportTable, fileName, includeHeaders, options.sheetName);
  } else {
    exportCsv(exportTable, fileName, includeHeaders, { delimiter: options.csvDelimiter, decimal: options.csvDecimal });
  }
  emit('export', { ...options, scope });
};

/* ------------------------------- autosize ------------------------------ */

const autosize = (columnIds?: string[]) => {
  const root = scrollRef.value;
  if (!root) return;
  const ids = columnIds ?? navColumns.value.map((c) => c.id);
  const sizes: Record<string, number> = {};
  for (const id of ids) {
    const col = table.getColumn(id);
    if (!col || isSystemColumn(id) || col.columnDef.meta?.resizable === false) continue;
    const selector = `[data-col-id="${CSS.escape(id)}"]`;
    let max = 0;
    root.querySelectorAll<HTMLElement>(`.dg-cell${selector} > .dg-cell-content`).forEach((el) => {
      max = Math.max(max, el.scrollWidth);
    });
    const header = root.querySelector<HTMLElement>(`[role="columnheader"]${selector}`);
    if (header) {
      const label = header.firstElementChild?.nextElementSibling ?? header.firstElementChild;
      max = Math.max(max, (label as HTMLElement | null)?.scrollWidth ?? 0, 0) + 48;
    }
    const padding = theme.value.density[density.value].cellPaddingX * 2 + 4;
    const min = col.columnDef.minSize ?? 48;
    const maxSize = col.columnDef.maxSize ?? 1000;
    sizes[id] = Math.round(Math.min(maxSize, Math.max(min, max + padding)));
  }
  if (Object.keys(sizes).length) grid.actions.setColumnSizes(sizes);
};

/* ---------------------------- size to fit ----------------------------- */

// With fitColumns, always keep the vertical scrollbar's room: the fit follows the body's width, and a scrollbar coming
// and going changes it. When rows and columns both only just overflow, each scrollbar makes the other appear and
// disappear, and the columns would refit every frame (the grid blinks).
const scrollStyle = computed(() => (props.fitColumns ? 'overflow-anchor: none; scrollbar-gutter: stable' : 'overflow-anchor: none'));

// `record` adds an undo step (menu, ref); automatic fits (`fitColumns`) don't.
const fitToWidth = (record: boolean) => {
  const width = scrollRef.value ? innerWidth(scrollRef.value) : 0;
  if (!width) return;
  let available = width;
  const fit: { id: string; size: number; minSize?: number; maxSize?: number }[] = [];
  for (const col of table.getVisibleLeafColumns()) {
    const meta = col.columnDef.meta;
    if (isSystemColumn(col.id) || meta?.fit === false || meta?.resizable === false) available -= col.getSize();
    else fit.push({ id: col.id, size: col.getSize(), minSize: col.columnDef.minSize, maxSize: col.columnDef.maxSize });
  }
  const changed: Record<string, number> = {};
  for (const [id, size] of Object.entries(fitWidths(fit, available))) {
    if (size !== table.getColumn(id)?.getSize()) changed[id] = size;
  }
  const columnIds = Object.keys(changed);
  if (!columnIds.length) return;
  if (record) grid.actions.setColumnSizes(changed);
  else grid.configApi.update((c) => ({ ...c, columnSizing: { ...c.columnSizing, ...changed } }), { type: 'resize', columnIds }, { history: false });
};
const sizeColumnsToFit = () => fitToWidth(true);

// Fit once the stored layout is read, then again when the grid's width or the visible columns change.
watch(
  () =>
    [
      scrollRef.value,
      props.fitColumns && grid.configApi.hydrated,
      table.getVisibleLeafColumns().map((c) => c.id).join('\u0000'),
    ] as const,
  ([el, on], _old, onCleanup) => {
    if (!el || !on) return;
    fitToWidth(false);
    let last = innerWidth(el);
    const observer = new ResizeObserver(() => {
      const width = innerWidth(el);
      if (width === last) return;
      last = width;
      fitToWidth(false);
    });
    observer.observe(el);
    onCleanup(() => observer.disconnect());
  },
  { immediate: true, flush: 'post' },
);

/* -------------------------------- hotkeys ------------------------------ */

const shortcutsOpen = ref(false);
const cellMenu = shallowRef<CellMenuTarget | null>(null);
// The ContextMenu key and Shift+F10 open the cell menu on the focused cell, as a right-click would.
watch(
  () => [scrollRef.value, !!props.cellContextMenu] as const,
  ([el, enabled], _old, onCleanup) => {
    if (!el || !enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) return;
      if (!isGridTarget(e.target, el) || editing.active) return;
      const f = table.getFocusedCell();
      const anchor = f
        ? ownElement(el, `[data-row-id="${CSS.escape(f.row.id)}"] [role="gridcell"][data-col-id="${CSS.escape(f.column.id)}"]`)
        : null;
      if (!f || !anchor) return;
      e.preventDefault();
      cellMenu.value = { rowId: f.row.id, columnId: f.column.id, anchor };
    };
    el.addEventListener('keydown', onKeyDown);
    onCleanup(() => el.removeEventListener('keydown', onKeyDown));
  },
  { flush: 'post' },
);
const filterOpenFor = ref<string | null>(null);
const format = useFormatForDisplay();
const bindings = computed(() => resolveHotkeys(props.hotkeys));
const formatHotkey = (action: string) => {
  const k = bindings.value[action as keyof typeof bindings.value];
  return k && props.hotkeys?.enabled !== false ? format(k as Parameters<typeof format>[0]) : undefined;
};

const alignFocused = (align: 'left' | 'center' | 'right') => {
  const id = getFocusedColumnId();
  if (!id) return;
  const isHeader = !!(document.activeElement as HTMLElement | null)?.closest('[role="columnheader"]');
  const isGroup = (grid.columnIndex.get(id)?.children.length ?? 0) > 0;
  grid.actions.setAlign(id, isHeader && isGroup ? 'header' : 'cell', align);
};

const fill = useFillHandle(table, editing, () => props.fillHandle);
const rowDrag = useRowDrag<TData>(() => {
  const labelColumn = navColumns.value[0];
  return {
    enabled: !!props.rowDrag,
    // Sorted or grouped, the screen order isn't the data order: a drop position would mean nothing.
    disabled: grid.config.sorting.length > 0 || grid.grouped,
    tree: !!grid.tree,
    rows: grid.rows,
    isDroppable: (row) => !grid.isGroupRow(row) && !isServerNode(row.original) && !grid.tree?.model.fillers.has(row.original),
    scrollRef,
    rowVirtualizer: rowVirtualizer.value,
    onRowDrop: (event) => emit('row-drop', event),
    canDropRow: props.canDropRow,
    announce: (text) => announcerRef.value?.announce(text),
    labelOf: (row) =>
      labelColumn ? formatValue(row.getValue(labelColumn.id), row.original, labelColumn.columnDef.meta, locale.value.code) || row.id : row.id,
    locale: locale.value,
    refocus: (rowId) =>
      requestAnimationFrame(() => {
        ownElement(scrollRef.value, `[data-row-id="${CSS.escape(rowId)}"] [data-dg-drag-handle]`)?.focus();
      }),
  };
});
const fillDown = () => {
  const filled = editing.fillDown();
  const c = filled && editing.getRangeContext();
  const first = c && filled && c.rows[filled.minRowIndex];
  const last = c && filled && c.rows[filled.maxRowIndex];
  const firstColumn = c && filled && c.columnIds[filled.minColumnIndex];
  const lastColumn = c && filled && c.columnIds[filled.maxColumnIndex];
  if (first && last && firstColumn && lastColumn) {
    table.selectCellRange({ anchorRowId: first.id, anchorColumnId: firstColumn, focusRowId: last.id, focusColumnId: lastColumn });
  }
};

useGridHotkeys(
  rootRef,
  scrollRef,
  () => props.hotkeys,
  () => ({
    navigate,
    editable: editing.hasEditableColumns,
    actions: {
      copy: () => void copySelection(),
      ...(editing.hasEditableColumns ? { clearCells: () => editing.clear() } : {}),
      ...(editing.hasEditableColumns && props.fillHandle ? { fillDown } : {}),
      selectAll: () => table.selectAllCells(),
      toggleRowSelection: () => {
        const f = table.getFocusedCell();
        if (!f) return;
        // Space on an editable checkbox cell flips the value instead.
        if (editing.isEditable(f.row, f.column.id) && editing.editorOf(f.column.id) === 'checkbox') {
          editing.toggle(f.row.id, f.column.id);
          return;
        }
        grid.selection.toggle(
          f.row.id,
          grid.rows.findIndex((r) => r.id === f.row.id),
        );
      },
      focusSearch: () => searchRef.value?.focus(),
      openFilter: () => {
        const id = getFocusedColumnId();
        if (id) filterOpenFor.value = id;
      },
      alignLeft: () => alignFocused('left'),
      alignCenter: () => alignFocused('center'),
      alignRight: () => alignFocused('right'),
      cyclePin: () => {
        const id = getFocusedColumnId();
        if (id) grid.actions.cyclePin(id);
      },
      toggleSidebar: () => {
        if (sidebarEnabled.value) grid.actions.toggleSidebar();
      },
      undo: () => grid.history.undo(),
      redo: () => grid.history.redo(),
      export: () => (exportMenuOpen.value = true),
      help: () => (shortcutsOpen.value = true),
      toggleExpand: () => {
        const f = table.getFocusedCell();
        if (!f) return;
        if (grid.isGroupRow(f.row)) toggleGroupRow(f.row);
        else if (props.treeData && f.row.getCanExpand()) f.row.toggleExpanded();
        else if (renderDetail.value) toggleDetail(f.row, !f.row.getIsExpanded());
      },
    },
  }),
);

/* ------------------------------ ref API -------------------------------- */

const api: DataGridRef<TData> = {
  getConfig: () => grid.config,
  setConfig: (c) => grid.configApi.setConfig(c, 'api'),
  resetConfig: () => grid.configApi.reset(),
  exportConfig: () => JSON.stringify(grid.config, null, 2),
  importConfig: (json) => {
    const parsed = parseConfig(json);
    if (parsed && typeof parsed === 'object') grid.configApi.setConfig(parsed as Record<string, never>, 'import');
  },
  undo: () => grid.history.undo(),
  redo: () => grid.history.redo(),
  canUndo: () => editing.canUndoNow(),
  canRedo: () => editing.canRedoNow(),
  getSelectedRows: () => grid.selection.selectedRows(),
  getSelectionState: () => grid.selection.state,
  clearSelection: () => grid.selection.clear(),
  selectAll: (options) => (options?.acrossPages ? grid.selection.selectAllAcrossPages() : grid.selection.setRows(grid.allRowIds, true)),
  exportData,
  copySelection: () => copySelection(),
  autosizeColumns: autosize,
  sizeColumnsToFit,
  setSearch: (text) => grid.actions.setGlobalFilter(text),
  openSidebar: (tab) => {
    if (!sidebarEnabled.value) return;
    sidebarOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (tab) setSidebarTab(tab);
    grid.actions.toggleSidebar(true);
  },
  closeSidebar: () => grid.actions.toggleSidebar(false),
  openShortcuts: () => (shortcutsOpen.value = true),
  // useViews returns one object with live fields, so a held `ref.views` always shows the current views.
  views: grid.views,
  setPagination: (next) => grid.pagination?.setPagination(next),
  scrollToRow: (index) => rowVirtualizer.value.scrollToIndex(index, { align: 'start' }),
  refresh: () => grid.data.refresh(),
  focus: () => scrollRef.value?.focus(),
  expandAll: () => {
    if (grid.tree) grid.tree.expandAll();
    else if (grid.grouped) table.toggleAllRowsExpanded(true);
    else if (renderDetail.value) setAllDetails(detailTable, true, detailModeOf(props), onDetailToggle);
  },
  collapseAll: () => {
    if (grid.tree) grid.tree.collapseAll();
    else if (grid.grouped) table.toggleAllRowsExpanded(false);
    else if (renderDetail.value) setAllDetails(detailTable, false, detailModeOf(props), onDetailToggle);
  },
  setDetailExpanded: (rowId, expanded) => {
    const row = table.getCoreRowModel().rowsById[rowId];
    if (row && renderDetail.value && !grid.tree) toggleDetail(row, expanded);
  },
  startEditing: (rowId, columnId) => {
    const row = table.getPrePaginatedRowModel().rowsById[rowId];
    if (!row || !editing.isEditable(row, columnId)) return;
    table.setFocusedCell(rowId, columnId);
    editing.start(rowId, columnId);
  },
  stopEditing: (options) => editing.stop(options),
};
defineExpose(api);

/* ------------------------- apply default view -------------------------- */

let defaultApplied = false;
// After hydration, as React's effect: a default view applied while hydrating would mismatch the server's HTML.
const clientReady = useClientReady();
watch(
  () => grid.configApi.hydrated && clientReady.value,
  (hydrated) => {
    if (defaultApplied || !hydrated) return;
    const { defaultViewId, activeViewId } = grid.views.state;
    if (defaultViewId && !activeViewId) {
      defaultApplied = true;
      grid.views.apply(defaultViewId);
    }
  },
  { immediate: true },
);

/* -------------------------------- render ------------------------------- */

const ctx: GridUiContextValue<TData> = {
  grid,
  props,
  emit: emit as GridUiContextValue<TData>['emit'],
  slots,
  rootRef,
  scrollRef,
  searchRef,
  get portal() {
    return portal.value;
  },
  get layout() {
    return layout.value;
  },
  get rowVirtualizer() {
    return rowVirtualizer.value;
  },
  get columnVirtualizer() {
    return columnVirtualizer.value;
  },
  get dynamicRowHeight() {
    return !!props.dynamicRowHeight || !!props.renderDetail || hasSlot.value.detail;
  },
  get headerRowCount() {
    return headerRowCount.value;
  },
  get classNames() {
    return classNames.value;
  },
  get rowHeight() {
    return rowHeight.value;
  },
  get headerHeight() {
    return headerHeight.value;
  },
  get isRtl() {
    return isRtl.value;
  },
  get floatingFilters() {
    return props.floatingFilters;
  },
  get filterOpenFor() {
    return filterOpenFor.value;
  },
  setFilterOpenFor: (id) => (filterOpenFor.value = id),
  autosize,
  sizeColumnsToFit,
  focusCell,
  get rowDrag() {
    return rowDrag as never;
  },
  setDetail: (row, expanded) => toggleDetail(row as GridRow<TData>, expanded),
  moveRowEditor,
  fill,
  copyRange: copySelection,
  exportData,
  get exportProgress() {
    return exportProgress.value;
  },
  cancelExport: () => exportAbort?.abort(),
  get exportMenuOpen() {
    return exportMenuOpen.value;
  },
  setExportMenuOpen: (open) => (exportMenuOpen.value = open),
  openShortcuts: () => (shortcutsOpen.value = true),
  openCellMenu: (target) => (cellMenu.value = target),
  formatHotkey,
  get getFilterOptions() {
    return props.getFilterOptions;
  },
  get getContextMenuItems() {
    return props.getContextMenuItems;
  },
};
provideGridUi(ctx);

const isInitialLoading = computed(() => grid.data.status === 'loading' && grid.rows.length === 0);
// Client rows are all here, so count the ones left by search and filters: there `totalCount` is every row.
const dataRowCount = computed(
  () => grid.pagination?.rowCount ?? (grid.tree || grid.serverGroups || !grid.data.isServer ? grid.rows.length : (grid.data.totalCount ?? grid.rows.length)),
);
const isEmpty = computed(() => !isInitialLoading.value && grid.rows.length === 0 && grid.data.status !== 'error');
const loadedSelected = computed(() => grid.rows.length > 0 && grid.rows.every((r) => grid.selection.isSelected(r.id)));
const moreThanLoaded = computed(
  () => grid.data.hasNextPage || (grid.data.totalCount !== undefined && grid.data.totalCount > grid.rows.length),
);
const errorRender = computed(() =>
  hasSlot.value.error ? (error: unknown, retry: () => void): VNodeChild => slots.error!({ error, retry }) : props.errorState,
);
// As React: a falsy `loadingState` keeps the skeleton rows; a `null` `emptyState` keeps the built-in text (`??`).
const loadingContent = computed(() => hasSlot.value.loading || !!props.loadingState);
const emptyContent = computed(() => hasSlot.value.empty || props.emptyState != null);

/** Renders a `VNodeChild` handed over as a prop (React renders a `ReactNode` prop the same way). */
const RenderNode: FunctionalComponent<{ node?: unknown }> = (p) => p.node as VNodeChild;

const showSidebar = computed(() => sidebarEnabled.value && !!grid.config.sidebarOpen);
const sidebarLeft = computed(() => props.sidebar?.position === 'left');
const viewsEnabled = computed(() => !!props.storage || !!props.views?.length || sidebarTabs.value.includes('views'));
/** The built-in toolbar, handed to the `toolbar` slot or prop (renders nothing with `showToolbar: false`). */
const DefaultToolbar: FunctionalComponent = () =>
  props.showToolbar ? h(Toolbar, { controls: props.toolbarControls, viewsEnabled: viewsEnabled.value }) : null;
const toolbarNode = (): VNodeChild =>
  slots.toolbar ? slots.toolbar({ defaultToolbar: DefaultToolbar }) : props.toolbar ? props.toolbar(h(DefaultToolbar)) : h(DefaultToolbar);

const onScrollFocus = (e: FocusEvent) => {
  if (e.target === e.currentTarget && !table.getFocusedCell()) {
    const r = grid.rows[0];
    const c = navColumns.value[0];
    if (r && c) {
      keyboardNav = true;
      table.setFocusedCell(r.id, c.id);
    }
  }
};
</script>

<template>
  <div
    ref="rootRef"
    :dir="props.dir"
    :data-dg-mode="colorMode"
    :data-dg-theme="theme.name"
    :data-dg-density="density"
    :class="`dg-root relative flex flex-col overflow-hidden border border-dg-border ${classNames.root ?? ''}`"
    :style="{
      ...cssVars,
      height: typeof props.height === 'number' ? `${props.height}px` : props.height,
      width: typeof props.width === 'number' ? `${props.width}px` : props.width,
      // border-box: the root has a border, and an app without a CSS reset would make '100%' overflow by 2px.
      boxSizing: 'border-box',
    }"
  >
    <RenderNode :node="toolbarNode()" />
    <ColumnDndContext :axis="props.showGroupPanel && grid.groupingEnabled ? 'free' : 'horizontal'" :on-move="onHeaderDrop" :get-label="grid.getLabel">
    <GroupPanel v-if="props.showGroupPanel && grid.groupingEnabled" />
    <FilterChips />
    <div
      v-if="grid.selection.state.mode === 'some' && checkboxSelection && props.selectionMode === 'multiple' && loadedSelected && moreThanLoaded"
      role="status"
      class="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs"
    >
      <span>{{ locale.rowsSelected(grid.selection.state.selectedIds.length) }}</span>
      <button type="button" class="font-semibold text-dg-accent underline" @click="grid.selection.selectAllAcrossPages()">
        {{ locale.selectAllAcrossPages(grid.data.totalCount) }}
      </button>
    </div>
    <div
      v-if="grid.selection.state.mode === 'all'"
      role="status"
      class="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs"
    >
      <span>{{ locale.allRowsSelected(grid.selection.count) }}</span>
      <button type="button" class="font-semibold text-dg-accent underline" @click="grid.selection.clear()">
        {{ locale.clearSelection }}
      </button>
    </div>
    <div class="flex min-h-0 flex-1">
      <ColumnsSidebar
        v-if="sidebarEnabled && sidebarLeft"
        :options="props.sidebar ?? {}"
        :tabs="sidebarTabs"
        :open="showSidebar"
        :tab="sidebarTab"
        :return-focus="sidebarReturnFocus"
        @tab-change="setSidebarTab"
      />
      <div
        ref="scrollRef"
        :role="grid.tree || grid.grouped ? 'treegrid' : 'grid'"
        :tabindex="focusedKey ? -1 : 0"
        :aria-label="(props as { ariaLabel?: string }).ariaLabel ?? locale.grid"
        :aria-rowcount="headerRowCount + pinnedTopCount + dataRowCount + pinnedBottomCount"
        :aria-colcount="layout.displayColumns.length"
        :aria-multiselectable="props.selectionMode === 'multiple' || undefined"
        :aria-busy="grid.data.isFetching || undefined"
        class="relative min-w-0 flex-1 overflow-auto outline-none"
        :style="scrollStyle"
        @focus="onScrollFocus"
      >
        <!-- One sticky block, so the pinned rows sit right under the header whatever its height. -->
        <div v-if="pinnedTopCount" data-dg-sticky="top" class="sticky top-0 z-30">
          <Header />
          <PinnedRows side="top" :row-index-start="headerRowCount + 1" />
        </div>
        <Header v-else />
        <template v-if="isInitialLoading">
          <Loading v-if="loadingContent">
            <component :is="slots.loading" v-if="slots.loading" />
            <RenderNode v-else :node="props.loadingState" />
          </Loading>
          <div v-else aria-busy="true" class="relative" :style="{ height: `${rowHeight * 8}px` }">
            <div
              v-for="i in 8"
              :key="i"
              class="absolute start-0 flex items-center border-b border-dg-border"
              :style="{ top: `${(i - 1) * rowHeight}px`, height: `${rowHeight}px`, width: `${layout.totalWidth}px` }"
            >
              <div v-for="c in layout.displayColumns.slice(0, 12)" :key="c.id" class="dg-cell shrink-0" :style="{ width: `${c.getSize()}px` }">
                <div class="dg-skeleton h-3 w-3/4 rounded" />
              </div>
            </div>
          </div>
        </template>
        <ErrorState v-else-if="grid.data.status === 'error' && grid.rows.length === 0" :error="grid.data.error" :retry="grid.data.retry" :render="errorRender" />
        <Empty v-else-if="isEmpty">
          <template v-if="emptyContent" #default>
            <component :is="slots.empty" v-if="slots.empty" />
            <RenderNode v-else :node="props.emptyState" />
          </template>
        </Empty>
        <VirtualBody v-else :threshold="props.loadMoreThreshold" />
        <ErrorState v-if="grid.data.status === 'error' && grid.rows.length > 0" :error="grid.data.error" :retry="grid.data.retry" :render="errorRender" />
        <div v-if="pinnedBottomCount" data-dg-sticky="bottom" class="sticky bottom-0 z-20">
          <PinnedRows side="bottom" :row-index-start="headerRowCount + pinnedTopCount + dataRowCount + 1" />
          <FooterTotals v-if="props.showFooterTotals" />
        </div>
        <FooterTotals v-else-if="props.showFooterTotals" />
      </div>
      <ColumnsSidebar
        v-if="sidebarEnabled && !sidebarLeft"
        :options="props.sidebar ?? {}"
        :tabs="sidebarTabs"
        :open="showSidebar"
        :tab="sidebarTab"
        :return-focus="sidebarReturnFocus"
        @tab-change="setSidebarTab"
      />
    </div>
    </ColumnDndContext>
    <Pager />
    <div class="flex items-center justify-between border-t border-dg-border px-2 py-1 text-xs text-dg-muted" aria-live="polite">
      <span>
        {{ grid.pagination ? locale.rowsCount(grid.pagination.rowCount ?? grid.rows.length, undefined) : footerCount(grid.tree, grid.rows.length, grid.data.totalCount, locale) }}
      </span>
      <SelectionSummary v-if="props.showSelectionSummary" />
      <span>
        <template v-if="grid.data.status === 'loadingMore'">{{ locale.loadingMore }}</template>
        <template v-if="grid.selection.count">{{ ` ${locale.rowsSelected(grid.selection.count)}` }}</template>
      </span>
    </div>
    <Announcer v-if="editing.hasEditableColumns || props.rowDrag" ref="announcerRef" />
    <div :ref="(el) => (portal = el as HTMLElement | null)" />
    <ShortcutsDialog :open="shortcutsOpen" @close="shortcutsOpen = false" />
    <CellMenu v-if="cellMenu" :target="cellMenu" @close="cellMenu = null" />
    <RowDragPreview v-if="props.rowDrag" />
  </div>
</template>

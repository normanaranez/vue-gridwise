import {
  computed,
  onScopeDispose,
  shallowReactive,
  shallowRef,
  toRaw,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue';
import { useDebouncer, useThrottler } from '@tanstack/vue-pacer';
import {
  functionalUpdate,
  useTable,
  type CellSelectionState,
  type ColumnFiltersState,
  type ColumnPinningState,
  type ColumnSizingState,
  type ColumnVisibilityState,
  type ExpandedState,
  type GroupingState,
  type RowData,
  type SortingState,
  type TableOptions,
  type Updater,
  type VueTable,
  type columnResizingState,
} from '@tanstack/vue-table';
import type {
  Align,
  AlignmentConfig,
  DataGridProps,
  Density,
  FilterItem,
  GridColumnDef,
  GridConfig,
  GridEditingApi,
  GridHistory,
  GridPaginationApi,
  GridRow,
  PaginationState,
  PinSide,
  SelectionState,
} from '../types';
import { gridFeatures, type GridFeatures } from './features';
import {
  buildTreeFromDefs,
  getDefaultAlignment,
  indexColumnDefs,
  isRenamable,
  isSystemColumn,
  asShape,
  prepareColumnDefs,
  type ColumnInfo,
} from './columns';
import {
  CONFIG_VERSION,
  countSelected,
  createOverlayStore,
  getLeafIds,
  getPinSide,
  getRootId,
  indexTree,
  normalizeFilter,
  isServerGroupOpen,
  isServerNode,
  mergeBounds,
  mergeLocale,
  moveColumn as moveColumnInTree,
  orderTree,
  pinColumn as pinColumnInTree,
  sanitizeConfig,
  setColumnLabel,
  setRowsSelected,
  setTreeRowSelected,
  stableStringify,
  treeCheckState,
  valuesEqual,
  type ColumnFilterValue,
  type ColumnNode,
  type ConfigDefaults,
  type GridLocale,
  type OverlayEntry,
} from '@gridwise/core';
import { useGridConfig, type GridConfigApi } from '../features/persistence/useGridConfig';
import { useViews, type ViewsApi } from '../features/persistence/views';
import { useInfiniteRows, type DataQuery, type InfiniteStatus } from '../features/infinite/useInfiniteRows';
import { useRowSelection, type RowSelectionApi } from '../features/selection/useRowSelection';
import { groupCheckState, groupLeafIds } from '../features/grouping/groupSelection';
import { useServerGroups, type ServerGroupsApi } from '../features/grouping/useServerGroups';
import { useWarnOnce } from './warnOnce';
import { useTreeColumns, useTreeModel, type TreeState } from '../features/tree/useTreeData';
import { useCellEditing, type RangeContext } from '../features/editing/useCellEditing';

/** Props only the styled `<DataGrid>` reads: with `useDataGrid` you render (and size, and wire up) your own markup. */
export type DataGridUiProps =
  | 'theme'
  | 'colorMode'
  | 'classNames'
  | 'height'
  | 'showToolbar'
  | 'toolbar'
  | 'sidebar'
  | 'showGroupPanel'
  | 'groupPanelSize'
  | 'groupPanelHeight'
  | 'showFooterTotals'
  | 'showSelectionSummary'
  | 'floatingFilters'
  | 'filterConditions'
  | 'dateFilterPresets'
  | 'exportDefaults'
  | 'checkboxSelection'
  | 'copyHeaders'
  | 'hotkeys'
  | 'loadingState'
  | 'emptyState'
  | 'errorState'
  | 'getContextMenuItems'
  | 'getFilterOptions'
  | 'onExport'
  | 'onRenderError'
  | 'onRowClick'
  | 'onRowDoubleClick'
  | 'onCellClick'
  | 'onCellContextMenu'
  | 'onScrollEnd'
  | 'loadMoreThreshold'
  | 'detailHeight'
  | 'detailExpandMode'
  | 'onDetailExpandedChange';

export type UseDataGridOptions<TData extends RowData> = Omit<DataGridProps<TData>, DataGridUiProps> & {
  /** Display-only columns prepended and pinned to the start (e.g. the checkbox column). */
  systemColumns?: GridColumnDef<TData>[];
};

/** Loading state of the grid's rows, the same shape for client, server and external data (`grid.data`). */
export interface DataState {
  /** `'loading'` for the first page, `'loadingMore'` for later ones, `'error'` after a failure. Client data is always `'success'`. */
  status: InfiniteStatus;
  /** The last loading error, or a falsy value. */
  error: unknown;
  /** Whether more rows can be loaded. Always `false` for client data. */
  hasNextPage: boolean;
  /** A request is in flight. */
  isFetching: boolean;
  /** Total rows if known: the data length on the client, the server's `totalCount` otherwise. */
  totalCount: number | undefined;
  /** The rows come from `fetchPage` or `dataSource`. */
  isServer: boolean;
  /** Loads the next page. Does nothing for client data. */
  fetchNextPage: () => void;
  /** Loads again after an error. */
  retry: () => void;
  /** Reloads the server rows from the first page. Does nothing for client data. */
  refresh: () => void;
}

/** Layout actions for headless UIs (`grid.actions`). Each change goes through the config, so it can be undone. */
export interface GridActions {
  /**
   * Moves a column (or column group) to where `overId` is. Returns `false` when the move isn't allowed (a locked or
   * unmovable column, or a different parent group).
   */
  moveColumn: (activeId: string, overId: string) => boolean;
  /** Whether the user may drag this column (`movable` isn't `false` and it isn't `lockPosition`). */
  canMoveColumn: (id: string) => boolean;
  /** Pins a column (or group) to a side, or unpins it with `false`. */
  pinColumn: (id: string, side: PinSide | false) => void;
  /** Steps a column's pinning: unpinned → left → right → unpinned. */
  cyclePin: (id: string) => void;
  /** The side a column is pinned to, or `false`. */
  getPinSide: (id: string) => PinSide | false;
  /** Sets a column's cell or header alignment. */
  setAlign: (id: string, target: 'cell' | 'header', align: Align) => void;
  /** A column's current cell and header alignment, including defaults. */
  getAlign: (id: string) => Required<AlignmentConfig>;
  /** Shows or hides columns. Groups apply to their leaf columns; columns with `hideable: false` aren't hidden. */
  setVisibility: (ids: string[], visible: boolean) => void;
  /** Sets a column's filter; `undefined` clears it. */
  setColumnFilter: (id: string, value: ColumnFilterValue | undefined) => void;
  /** Clears every column filter and the quick search. */
  clearFilters: () => void;
  /** Sets the quick search text. */
  setGlobalFilter: (value: string) => void;
  /** Replaces the sorting. */
  setSorting: (sorting: SortingState) => void;
  /** Opens or closes the sidebar; toggles it when `open` is omitted. Not recorded for undo. */
  toggleSidebar: (open?: boolean) => void;
  /** Sets the row density. */
  setDensity: (density: Density) => void;
  /** Sets the grouped column ids, outermost first; `[]` ungroups. */
  setGrouping: (grouping: string[]) => void;
  /** Sets the width of the given columns, in pixels. Other columns keep theirs. */
  setColumnSizes: (sizes: Record<string, number>) => void;
  /**
   * Gives a column (or column group) another title; `undefined` or an empty one restores the original. Works without
   * `columnRenaming`, which is about the grid's own UI. Does nothing for a column that isn't renamable (`meta.renamable`).
   */
  renameColumn: (id: string, label: string | undefined) => void;
  /** Resets a column's (or group's) title, width, visibility, alignment and pinning to the defaults. */
  resetColumn: (id: string) => void;
  /** Resets the whole layout, like `ref.resetConfig()`. */
  resetColumns: () => void;
}

/** What `useDataGrid` returns: the grid's state and actions, for rendering your own markup. */
export interface DataGridInstance<TData extends RowData> {
  /** The underlying TanStack Table instance. */
  table: VueTable<GridFeatures, TData>;
  /**
   * The rows to render, in display order: data rows plus group rows when grouped. Collapsed rows are left out. With
   * `pagination`, only the current page's rows.
   */
  rows: GridRow<TData>[];
  /** Pagination state and actions, or null without `pagination` (or with `fetchGroups` / `dataSource`). */
  pagination: GridPaginationApi | null;
  /** The current layout. */
  config: GridConfig;
  /** Layout state and actions. Undo and redo are in `history`. */
  configApi: GridConfigApi;
  /** Undo and redo for edits and layout changes, on one timeline. */
  history: GridHistory;
  /** Column hierarchy in the current display order. */
  columnTree: ColumnNode[];
  /** Every column and column group by id, as nodes of `columnTree`. */
  columnIndex: Map<string, ColumnNode>;
  /** A column's definition details (label, meta, parent group), or undefined for an unknown id. */
  getColumnInfo: (id: string) => ColumnInfo | undefined;
  /** A column's plain-text label: the title the user gave it, else `meta.label`, else a string `header`, else the id. */
  getLabel: (id: string) => string;
  /** Loading state and actions for the rows. */
  data: DataState;
  /** Row selection state and actions. */
  selection: RowSelectionApi & {
    /** How many rows are selected; undefined when every row is selected and the server total is unknown. */
    count: number | undefined;
    /** The selected rows' data (on the server, only the loaded rows). */
    selectedRows: () => TData[];
    /** Checkbox state; with tree data a parent is `mixed` when some of its rows are selected. */
    checkState: (id: string) => 'checked' | 'mixed' | 'unchecked';
  };
  /** Tree data state, or null when `treeData` isn't set. */
  tree: (TreeState<TData> & { expandAll: () => void; collapseAll: () => void }) | null;
  /** Every selectable data row id: all tree nodes, all filtered rows when grouped (collapsed ones too), else the rows. */
  allRowIds: string[];
  /** True for a group header row. */
  isGroupRow: (row: GridRow<TData>) => boolean;
  /** Server grouping state (`fetchGroups` + `fetchPage` while grouped), else null. */
  serverGroups: Omit<ServerGroupsApi<TData>, 'tree'> | null;
  /** Row grouping is available (off with `treeData` or `renderDetail`). */
  groupingEnabled: boolean;
  /** Rows are currently grouped. */
  grouped: boolean;
  /** Layout actions: move, pin, align, hide, filter, sort, group and reset columns. */
  actions: GridActions;
  /** Saved views: the list, the active one, and actions to apply, save, rename or delete them. */
  views: ViewsApi;
  /** The UI text in use: English merged with the `locale` option. */
  locale: GridLocale;
  /** The options `useDataGrid` was called with. */
  options: UseDataGridOptions<TData>;
  /** Cell editing state and actions. */
  editing: GridEditingApi<TData>;
}

const EMPTY: never[] = [];
const noop = () => undefined;


/**
 * The grid's logic without any markup: column model and rules, config with
 * undo/redo and persistence, data loading, sorting, filtering, selection and
 * saved views. `DataGrid` renders this; the headless entry exports it as is.
 *
 * `options` may be a plain object, a reactive object, a ref or a getter; the grid follows its changes. The
 * instance's members are reactive reads, current right after any action.
 */
export function useDataGrid<TData extends RowData>(options: MaybeRefOrGetter<UseDataGridOptions<TData>>): DataGridInstance<TData> {
  const o = computed(() => toValue(options));

  /* ------------------------------ user data ------------------------------ */

  // One level deep: replacing the array and changing it in place (push, splice, rows[i] = row) both count; a field
  // inside a row doesn't, as in React. The table gets a copy of raw rows, so TanStack never walks Vue proxies; the
  // rows aren't marked raw, which would change the app's own objects. Each watcher reads its option through a
  // computed, so another option changing doesn't re-copy (a deep watcher calls back whenever its getter re-runs).
  const dataOption = computed(() => o.value.data);
  const clientData = shallowRef<TData[] | undefined>();
  watch(
    dataOption,
    (data) => {
      clientData.value = data ? toRaw(data).map((row) => toRaw(row)) : undefined;
    },
    { deep: 1, immediate: true, flush: 'sync' },
  );
  const userColumns = shallowRef<ReadonlyArray<GridColumnDef<TData>>>(EMPTY);
  const columnsOption = computed(() => o.value.columns);
  watch(
    columnsOption,
    (columns) => {
      userColumns.value = toRaw(columns).map((c) => toRaw(c));
    },
    { deep: 1, immediate: true, flush: 'sync' },
  );

  const fetchPage = computed(() => o.value.fetchPage);
  const dataSource = computed(() => o.value.dataSource);
  const pageSize = computed(() => o.value.pageSize ?? 100);
  const getRowId = (row: TData, index: number) => o.value.getRowId(row, index);
  const selectionMode = computed(() => o.value.selectionMode ?? 'none');
  const storageKey = computed(() => o.value.storageKey ?? 'datagrid');
  const isServer = computed(() => !!fetchPage.value || !!dataSource.value);
  const manualSorting = computed(() => o.value.manualSorting ?? isServer.value);
  const manualFiltering = computed(() => o.value.manualFiltering ?? isServer.value);
  const locale = computed(() => mergeLocale(o.value.locale));
  // Edited values by row and column id; editable columns read through it.
  const overlay = createOverlayStore();
  // The row model rebuilds only when an edited value changes (statuses re-render through `editing`).
  const overlayValues = shallowRef(overlay.valueVersion);
  onScopeDispose(
    overlay.subscribe(() => {
      overlayValues.value = overlay.valueVersion;
    }),
  );
  // Tree data adds its own column and wraps the others' accessors.
  const treeColumns = useTreeColumns<TData>(() => ({ columns: userColumns.value, treeData: o.value.treeData, locale: locale.value }));
  const columns = treeColumns.columns;

  /* ----------------------------- column model ----------------------------- */

  const shapes = computed(() => columns.value.map(asShape));
  const tree = computed(() => buildTreeFromDefs(shapes.value));
  const columnInfo = computed(() => indexColumnDefs(shapes.value));
  const systemColumns = computed(() => o.value.systemColumns);
  // Built-in columns (checkbox, expand) aren't in the user's tree but still carry meta (e.g. align).
  const systemInfo = computed(() => indexColumnDefs((systemColumns.value ?? []).map(asShape)));
  const systemIds = computed(() => (systemColumns.value ?? []).map((c) => asShape(c).id ?? ''));

  const initialDensity = computed(() => o.value.initialConfig?.density ?? 'standard');
  const initialSidebar = computed(() => o.value.initialConfig?.sidebarOpen ?? false);
  const configVersion = computed(() => o.value.configVersion ?? CONFIG_VERSION);
  const defaults = computed<ConfigDefaults>(() => ({
    tree: tree.value,
    alignment: {},
    columnVisibility: {},
    density: initialDensity.value,
    sidebarOpen: initialSidebar.value,
    version: configVersion.value,
  }));

  // One counter orders layout and edit undo steps on a single timeline.
  let seq = 0;
  const nextSeq = () => ++seq;
  let clearEditRedo: (() => void) | null = null;
  const configApi = useGridConfig(() => {
    const opts = o.value;
    return {
      defaults: defaults.value,
      ...(opts.initialConfig ? { initialConfig: opts.initialConfig } : {}),
      ...(opts.config ? { config: opts.config } : {}),
      ...(opts.onConfigChange ? { onConfigChange: opts.onConfigChange } : {}),
      ...(opts.storage ? { storage: opts.storage } : {}),
      storageKey: storageKey.value,
      ...(opts.migrate ? { migrate: opts.migrate } : {}),
      nextSeq,
      onPush: () => clearEditRedo?.(),
    };
  });
  const config = computed(() => configApi.config);
  const update = configApi.update;

  const orderedTree = computed(() => orderTree(tree.value, config.value.columnOrder));
  const columnIndex = computed(() => indexTree(orderedTree.value));

  /* ------------------------------- data ---------------------------------- */

  const groupingEnabled = computed(() => !o.value.treeData && !o.value.renderDetail);
  const activeGrouping = computed(() => (groupingEnabled.value ? (config.value.grouping ?? EMPTY) : EMPTY) as string[]);

  const query = computed<DataQuery>(() => ({
    sorting: config.value.sorting,
    columnFilters: config.value.columnFilters,
    globalFilter: config.value.globalFilter ?? '',
    grouping: activeGrouping.value,
  }));
  // Pagination: the page goes back to the first one whenever the query changes.
  const paginated = computed(() => !!o.value.pagination && !o.value.fetchGroups && !dataSource.value);
  useWarnOnce(
    () => !!o.value.pagination && !paginated.value,
    '[vue-gridwise] `pagination` is ignored with `fetchGroups` or `dataSource`, which keep infinite scroll.',
  );
  const pageQueryKey = computed(() => stableStringify(query.value));
  const page = shallowRef({ pageIndex: 0, pageSize: o.value.pageSize ?? 25, key: pageQueryKey.value });
  // Synchronous, like React's reset during render: the first page is what the next read sees.
  watch(
    pageQueryKey,
    (key) => {
      if (paginated.value && page.value.key !== key) page.value = { ...page.value, pageIndex: 0, key };
    },
    { flush: 'sync' },
  );
  const expanded = shallowRef<ExpandedState>({});
  const setExpanded = (updater: Updater<ExpandedState>) => {
    expanded.value = functionalUpdate(updater, expanded.value);
  };
  // Server grouping: lazy group levels from fetchGroups; without it, grouped server data groups the loaded rows.
  const serverGrouping = computed(() => activeGrouping.value.length > 0 && !!o.value.fetchGroups && !!fetchPage.value);
  const serverGroups = useServerGroups<TData>(() => ({
    enabled: serverGrouping.value,
    fetchGroups: o.value.fetchGroups,
    fetchPage: fetchPage.value,
    grouping: activeGrouping.value,
    query: query.value,
    pageSize: pageSize.value,
    defaultExpanded: o.value.groupDefaultExpanded ?? 0,
    expanded: expanded.value,
    setExpanded,
    stuckCursorMessage: locale.value.serverCursorStuck,
  }));
  useWarnOnce(
    () => activeGrouping.value.length > 0 && !!fetchPage.value && !o.value.fetchGroups,
    '[vue-gridwise] Grouping server data without `fetchGroups` groups only the loaded rows. Pass `fetchGroups` to group on the server.',
  );
  const infinite = useInfiniteRows<TData>(() => ({
    fetchPage: fetchPage.value,
    pageSize: paginated.value ? page.value.pageSize : pageSize.value,
    query: query.value,
    enabled: !serverGrouping.value,
    stuckCursorMessage: locale.value.serverCursorStuck,
    ...(paginated.value ? { paged: { pageIndex: page.value.pageIndex } } : {}),
  }));

  const rowsData = computed<TData[]>(() => {
    const ds = dataSource.value;
    if (ds) return toRaw(ds.rows) as TData[];
    if (fetchPage.value) return infinite.rows;
    return clientData.value ?? EMPTY;
  });

  // Stable functions that act on whichever source is in use when called.
  const dataActions = {
    fetchNextPage: () => {
      const ds = dataSource.value;
      if (ds) ds.fetchNextPage();
      else if (!serverGroups.value && fetchPage.value) infinite.fetchNextPage();
    },
    retry: () => {
      const ds = dataSource.value;
      if (ds) ds.retry();
      else if (serverGroups.value) serverGroups.value.retry();
      else if (fetchPage.value) infinite.retry();
    },
    refresh: () => {
      const ds = dataSource.value;
      if (ds) ds.retry();
      else if (serverGroups.value) serverGroups.value.retry();
      else if (fetchPage.value) infinite.refresh();
    },
  };
  const data = computed<DataState>(() => {
    const ds = dataSource.value;
    if (ds) {
      return {
        status: ds.error ? 'error' : ds.isLoading ? 'loading' : ds.isFetching ? 'loadingMore' : 'success',
        error: ds.error,
        hasNextPage: ds.hasNextPage,
        isFetching: ds.isFetching,
        totalCount: ds.totalCount,
        isServer: true,
        ...dataActions,
      };
    }
    const sg = serverGroups.value;
    if (sg) {
      return {
        status: sg.status,
        error: sg.error,
        hasNextPage: false,
        isFetching: sg.isFetching,
        totalCount: sg.totalCount,
        isServer: true,
        ...dataActions,
        fetchNextPage: noop,
      };
    }
    if (fetchPage.value) {
      return {
        status: infinite.status,
        error: infinite.error,
        hasNextPage: infinite.hasNextPage,
        isFetching: infinite.isFetching,
        totalCount: infinite.totalCount,
        isServer: true,
        ...dataActions,
      };
    }
    return {
      status: 'success',
      error: null,
      hasNextPage: false,
      isFetching: false,
      totalCount: clientData.value?.length,
      isServer: false,
      fetchNextPage: noop,
      retry: noop,
      refresh: noop,
    };
  });

  /* --------------------------- transient state --------------------------- */

  const columnResizing = shallowRef<columnResizingState>({
    columnSizingStart: [],
    deltaOffset: null,
    deltaPercentage: null,
    isResizingColumn: false,
    startOffset: null,
    startSize: null,
  });
  const cellSelection = shallowRef<CellSelectionState>([]);

  /* ------------------------------ tree data ------------------------------ */

  const treeState = useTreeModel<TData>(() => ({
    kind: treeColumns.kind.value,
    data: rowsData.value,
    optionsRef: treeColumns.optionsRef,
    treeRef: treeColumns.treeRef,
    getRowId,
    columns: columns.value,
    clientFiltering: !manualFiltering.value,
    columnFilters: config.value.columnFilters,
    globalFilter: config.value.globalFilter ?? '',
    setExpanded,
  }));

  /* ------------------------------ handlers ------------------------------- */

  const stripSystem = (ids: string[]) => ids.filter((id) => !isSystemColumn(id));

  const setSortingConfig = (updater: Updater<SortingState>) => {
    const next = functionalUpdate(updater, config.value.sorting);
    update((c) => ({ ...c, sorting: next }), { type: 'sort', sorting: next });
    o.value.onSortChange?.(next);
  };

  const setFiltersConfig = (updater: Updater<ColumnFiltersState>) => {
    const prev = config.value.columnFilters;
    // normalizeFilter returns undefined for an unfinished filter and for anything that isn't a ColumnFilterValue.
    const next = functionalUpdate(updater, prev).flatMap((f): FilterItem[] => {
      const value = normalizeFilter(f.value as ColumnFilterValue);
      return value ? [value === f.value ? (f as FilterItem) : { ...f, value }] : [];
    });
    const changed =
      next.find((f) => prev.find((p) => p.id === f.id)?.value !== f.value) ?? prev.find((p) => !next.some((f) => f.id === p.id));
    update((c) => ({ ...c, columnFilters: next }), {
      type: 'filter',
      columnId: changed?.id ?? null,
      value: changed ? next.find((f) => f.id === changed.id)?.value : undefined,
    });
    o.value.onFilterChange?.(next, config.value.globalFilter ?? '');
  };

  const setGlobalFilterConfig = (updater: Updater<unknown>) => {
    const raw = functionalUpdate(updater, config.value.globalFilter ?? '');
    const next = typeof raw === 'string' ? raw : '';
    if (next === (config.value.globalFilter ?? '')) return;
    update((c) => ({ ...c, globalFilter: next }), { type: 'globalFilter', value: next }, { coalesceKey: 'search' });
    o.value.onFilterChange?.(config.value.columnFilters, next);
  };

  const resizeEmitter = useDebouncer(
    (sizing: Record<string, number>) => {
      o.value.onColumnSizingChange?.(sizing);
    },
    { wait: 200 },
  );
  const commitSizing = (next: ColumnSizingState) => {
    const ids = Object.keys(next).filter((id) => next[id] !== config.value.columnSizing[id]);
    update((c) => ({ ...c, columnSizing: next }), { type: 'resize', columnIds: ids }, { coalesceKey: 'resize' });
    resizeEmitter.maybeExecute(next);
  };
  // Resizing fires on every pointer move: throttle commits to one per frame.
  const sizingThrottler = useThrottler(commitSizing, { wait: 16, leading: true, trailing: true });
  const setSizingConfig = (updater: Updater<ColumnSizingState>) =>
    sizingThrottler.maybeExecute(functionalUpdate(updater, config.value.columnSizing));

  const setVisibilityConfig = (updater: Updater<ColumnVisibilityState>) => {
    const prev = config.value.columnVisibility;
    const next = functionalUpdate(updater, prev);
    const changed = Object.keys(next).filter((id) => (next[id] ?? true) !== (prev[id] ?? true));
    if (changed.length === 0) return;
    const visible = next[changed[0] as string] ?? true;
    update((c) => ({ ...c, columnVisibility: next }), { type: 'visibility', columnIds: changed, visible });
    o.value.onColumnVisibilityChange?.(next);
  };

  const setOrderConfig = (updater: Updater<string[]>) => {
    const next = stripSystem(functionalUpdate(updater, config.value.columnOrder));
    update((c) => ({ ...c, columnOrder: next }), { type: 'order', columnId: '', from: -1, to: -1 });
  };

  const setPinningConfig = (updater: Updater<ColumnPinningState>) => {
    const prev = config.value.columnPinning;
    const next = functionalUpdate(updater, { start: [...systemIds.value, ...prev.left], end: prev.right });
    const pinning = { left: stripSystem(next.start), right: stripSystem(next.end) };
    update((c) => ({ ...c, columnPinning: pinning }), { type: 'pin', columnIds: [], from: false, to: false });
  };

  const setGroupingConfig = (updater: Updater<GroupingState>) => {
    const next = functionalUpdate(updater, config.value.grouping ?? []);
    update((c) => ({ ...c, grouping: next }), { type: 'grouping', grouping: next });
  };

  /* ------------------------------- table --------------------------------- */

  const preparedColumns = computed(() => [...(systemColumns.value ?? []), ...prepareColumnDefs(columns.value, overlay)]);
  const tableColumnOrder = computed(() => [...systemIds.value, ...config.value.columnOrder]);
  const tablePinning = computed<ColumnPinningState>(() => ({
    start: [...systemIds.value, ...config.value.columnPinning.left],
    end: config.value.columnPinning.right,
  }));

  const tableRowId = (row: TData, index: number) => {
    if (isServerNode(row)) return row.id;
    const t = treeState.value;
    return t ? t.idOf(row) || getRowId(row, index) : getRowId(row, index);
  };
  overlay.idOf = tableRowId as (row: unknown, index: number) => string;
  const baseData = computed(() => {
    const sg = serverGroups.value;
    if (sg) return sg.tree.roots as TData[];
    const t = treeState.value;
    return t ? t.visible.roots : rowsData.value;
  });
  // A new array whenever an edited value changes, so TanStack rebuilds the row model (and its cached values) once per edit.
  const tableData = computed(() => (overlayValues.value ? [...baseData.value] : baseData.value));

  const tableOptions = computed(() => {
    const opts = o.value;
    const tree = treeState.value;
    const server = !!serverGroups.value;
    return {
      features: gridFeatures,
      columns: preparedColumns.value,
      data: tableData.value,
      getRowId: tableRowId,
      getSubRows: tree
        ? (row: TData) => treeState.value?.visible.children.get(row)
        : server
          ? (row: TData) => serverGroups.value?.tree.children.get(row) as TData[] | undefined
          : undefined,
      getRowCanExpand: server
        ? (row: GridRow<TData>) => isServerNode(row.original) && row.original.__dgServer === 'group'
        : opts.renderDetail && !tree
          ? (row: GridRow<TData>) => !o.value.hasDetail || !!o.value.hasDetail(row.original)
          : undefined,
      state: {
        columnOrder: tableColumnOrder.value,
        columnSizing: config.value.columnSizing,
        columnVisibility: config.value.columnVisibility,
        columnPinning: tablePinning.value,
        sorting: config.value.sorting,
        columnFilters: config.value.columnFilters,
        globalFilter: config.value.globalFilter ?? '',
        grouping: activeGrouping.value,
        columnResizing: columnResizing.value,
        cellSelection: cellSelection.value,
        expanded: expanded.value,
      },
      onSortingChange: setSortingConfig,
      onColumnFiltersChange: setFiltersConfig,
      onGlobalFilterChange: setGlobalFilterConfig,
      onColumnSizingChange: setSizingConfig,
      onColumnVisibilityChange: setVisibilityConfig,
      onColumnOrderChange: setOrderConfig,
      onColumnPinningChange: setPinningConfig,
      onGroupingChange: setGroupingConfig,
      onColumnResizingChange: (u: Updater<columnResizingState>) => {
        columnResizing.value = functionalUpdate(u, columnResizing.value);
      },
      onCellSelectionChange: (u: Updater<CellSelectionState>) => {
        cellSelection.value = functionalUpdate(u, cellSelection.value);
      },
      onExpandedChange: setExpanded,
      manualSorting: manualSorting.value,
      // With tree data the grid filters the tree itself (keeping ancestors of matches).
      manualFiltering: manualFiltering.value || !!tree,
      manualGrouping: serverGrouping.value,
      // "Expand all" never opens a last-level server group (that would load its rows), so it mustn't report itself open.
      getIsRowExpanded: serverGrouping.value
        ? (row: GridRow<TData>) => {
            const n = row.original;
            const e = expanded.value;
            if (isServerNode(n) && n.__dgServer === 'group') return isServerGroupOpen(e, row.id, n.path, activeGrouping.value.length);
            return e === true || !!e[row.id];
          }
        : undefined,
      globalFilterFn: 'gridGlobal',
      columnResizeMode: 'onChange',
      columnResizeDirection: opts.dir === 'rtl' ? 'rtl' : 'ltr',
      enableCellSelection: opts.cellSelection ?? true,
      enableCellRangeSelection: true,
      enableCellSelectionDrag: true,
      enableMultiSort: true,
      sortDescFirst: false,
      isMultiSortEvent: (e: unknown) => typeof e === 'object' && e !== null && 'shiftKey' in e && e.shiftKey === true,
      autoResetCellSelection: false,
      // New data (live updates, a loaded server group) must not collapse what the user opened.
      autoResetExpanded: false,
      defaultColumn: {
        size: 150,
        minSize: 48,
        maxSize: 1000,
        ...opts.defaultColumn,
      },
    } as TableOptions<GridFeatures, TData>;
  });

  const table = useTable<GridFeatures, TData>({ ...tableOptions.value });
  // Every option change reaches the table synchronously, so reads right after an action are current (as React's
  // re-render inside `act` makes them). useTable's own ref watchers would apply them on the next tick.
  watch(
    tableOptions,
    (next) => {
      table.setOptions((prev) => ({ ...prev, ...next }));
    },
    { flush: 'sync' },
  );

  const rows = computed(() => table.getRowModel().rows as GridRow<TData>[]);
  const pageRowCount = computed(() => (isServer.value ? data.value.totalCount : rows.value.length));
  const pageCount = computed(() => {
    const count = pageRowCount.value;
    return count === undefined ? undefined : Math.max(1, Math.ceil(count / page.value.pageSize));
  });
  // Data that shrank below the current page (or a request past the end) shows the last page.
  watch(pageCount, (count) => {
    if (paginated.value && count !== undefined && page.value.pageIndex > count - 1) page.value = { ...page.value, pageIndex: count - 1 };
  });
  const pageIndex = computed(() =>
    paginated.value && pageCount.value !== undefined ? Math.min(page.value.pageIndex, pageCount.value - 1) : page.value.pageIndex,
  );
  const pageRows = computed(() =>
    paginated.value && !isServer.value
      ? rows.value.slice(pageIndex.value * page.value.pageSize, (pageIndex.value + 1) * page.value.pageSize)
      : rows.value,
  );

  // Data rows, without group rows. When grouped on the client, rows inside collapsed groups count too.
  const grouped = computed(() => activeGrouping.value.length > 0);
  const clientGrouped = computed(() => grouped.value && !serverGrouping.value);

  // groupDefaultExpanded: open groups above that depth (-1 = all) the first time they appear,
  // so a group the user collapsed stays collapsed when the data changes.
  const groupDefaultExpanded = computed(() => o.value.groupDefaultExpanded ?? 0);
  const seenGroups = new Set<string>();
  const groupedFlatRows = computed(() => (clientGrouped.value ? (table.getGroupedRowModel().flatRows as GridRow<TData>[]) : EMPTY));
  watch(
    [groupedFlatRows, groupDefaultExpanded],
    ([flatRows, depth]) => {
      if (!depth) return;
      const open: Record<string, boolean> = {};
      let any = false;
      for (const r of flatRows) {
        if (!r.getIsGrouped() || seenGroups.has(r.id)) continue;
        seenGroups.add(r.id);
        if (depth < 0 || r.depth < depth) {
          open[r.id] = true;
          any = true;
        }
      }
      if (any) setExpanded((prev) => (prev === true ? prev : { ...prev, ...open }));
    },
    // Synchronous, like React's layout effect: groups open before anything reads the rows.
    { immediate: true, flush: 'sync' },
  );
  const leafRows = computed(() =>
    clientGrouped.value
      ? (table.getFilteredRowModel().rows as GridRow<TData>[])
      : serverGroups.value
        ? rows.value.filter((r) => !isServerNode(r.original))
        : rows.value,
  );
  const leafById = computed(() => new Map(leafRows.value.map((r) => [r.id, r])));
  const allRowIds = computed(() => (treeState.value ? treeState.value.allIds : leafRows.value.map((r) => r.id)));
  const isGroupRow = (row: GridRow<TData>) => row.getIsGrouped() || (isServerNode(row.original) && row.original.__dgServer === 'group');
  // Every checkbox asks on each render whether its row is a group, so look group rows up by id
  // (an empty map when the grid isn't grouped) instead of scanning the rows.
  const groupRows = computed(() =>
    grouped.value ? new Map(rows.value.filter(isGroupRow).map((r) => [r.id, r])) : new Map<string, GridRow<TData>>(),
  );
  const groupRowById = (id: string) => groupRows.value.get(id);
  /** Ids of a group's data rows: all of them on the client, the loaded ones on the server. */
  const groupRowLeafIds = (row: GridRow<TData>): string[] => {
    const node = row.original;
    if (isServerNode(node)) {
      if (node.__dgServer !== 'group') return [];
      return (serverGroups.value?.loadedRows(node.path) ?? []).map((r, i) => getRowId(r, i));
    }
    return groupLeafIds(row);
  };

  /* ------------------------------ selection ------------------------------ */

  // Server groups: loaded rows of a collapsed group aren't in the row model, but selecting the group still selects them.
  const serverRowById = computed(() => {
    const sg = serverGroups.value;
    return sg && o.value.isRowSelectable ? new Map(sg.loadedRows().map((r, i) => [getRowId(r, i), r])) : null;
  });
  const selectableFn = (id: string) => {
    const isRowSelectable = o.value.isRowSelectable;
    if (!isRowSelectable) return true;
    const loaded = serverRowById.value?.get(id);
    if (loaded !== undefined) return isRowSelectable(loaded);
    const t = treeState.value;
    if (t) {
      // Tree rows may be collapsed (not in `rows`); filler rows have no data to check.
      const node = t.nodeById.get(id);
      return node === undefined || t.model.fillers.has(node) ? true : isRowSelectable(node);
    }
    const row = leafById.value.get(id);
    return row ? isRowSelectable(row.original) : true;
  };
  /** Selected data rows: with tree data, every node (expanded or not), fillers excluded. */
  const selectedData = (state: SelectionState): TData[] => {
    const set = new Set(state.mode === 'all' ? state.excludedIds : state.selectedIds);
    const has = (id: string) => (state.mode === 'all' ? !set.has(id) : set.has(id));
    const t = treeState.value;
    if (t) return t.model.all.filter((n) => !t.model.fillers.has(n) && has(t.idOf(n)));
    const server = serverGroups.value;
    if (server) return server.loadedRows().filter((r, i) => has(getRowId(r, i)));
    const out: TData[] = [];
    for (const r of leafById.value.values()) if (has(r.id)) out.push(r.original);
    return out;
  };
  const selectionBase = useRowSelection(() => ({
    mode: selectionMode.value,
    getRowIdsAt: (i) => {
      const row = pageRows.value[i];
      if (!row) return [];
      // A collapsed group stands for its rows; an open group's rows are in the range themselves.
      if (isGroupRow(row)) return row.getIsExpanded() ? [] : groupRowLeafIds(row);
      if (isServerNode(row.original)) return [];
      return [row.id];
    },
    isSelectable: selectableFn,
    onChange: (state) => o.value.onSelectionChange?.(state, selectedData(state)),
  }));

  // Tree data: selecting a parent selects its descendants, and parents follow their children.
  const selectDescendants = () => !!treeState.value && selectionMode.value === 'multiple' && o.value.treeData?.selectDescendants !== false;
  const nodeSelectable = (n: TData) => {
    const t = treeState.value;
    return t ? selectableFn(t.idOf(n)) : true;
  };
  const setTree = (base: SelectionState, id: string, value: boolean): boolean => {
    const t = treeState.value;
    const node = t?.nodeById.get(id);
    if (!t || node === undefined || !selectableFn(id)) return false;
    selectionBase.setState(setTreeRowSelected(base, t.model, node, value, t.idOf, nodeSelectable));
    return true;
  };
  const groupLeaves = (id: string) => {
    const group = groupRowById(id);
    return group ? groupRowLeafIds(group).filter(selectableFn) : undefined;
  };
  const checkState = (id: string): 'checked' | 'mixed' | 'unchecked' => {
    const leaves = groupLeaves(id);
    if (leaves) return groupCheckState(leaves, selectionBase.isSelected);
    const t = treeState.value;
    const node = t?.nodeById.get(id);
    if (selectDescendants() && t && node !== undefined) {
      return treeCheckState(selectionBase.state, t.model, node, t.idOf, nodeSelectable);
    }
    return selectionBase.isSelected(id) ? 'checked' : 'unchecked';
  };
  const toggle: RowSelectionApi['toggle'] = (id, index, shiftKey) => {
    const leaves = !shiftKey ? groupLeaves(id) : undefined;
    if (leaves) {
      // A group selects or deselects all its rows, and anchors Shift-click ranges.
      selectionBase.setRows(leaves, checkState(id) !== 'checked');
      if (index !== undefined) selectionBase.setAnchor(index);
      return;
    }
    if (selectDescendants() && !shiftKey && setTree(selectionBase.state, id, checkState(id) !== 'checked')) return;
    selectionBase.toggle(id, index, shiftKey);
  };
  const handleRowClick: RowSelectionApi['handleRowClick'] = (id, index, event) => {
    const leaves = !event.shiftKey ? groupLeaves(id) : undefined;
    if (leaves && selectionMode.value === 'multiple') {
      const additive = event.metaKey || event.ctrlKey;
      const base: SelectionState = additive ? selectionBase.state : { mode: 'some', selectedIds: [] };
      selectionBase.setState(setRowsSelected(base, leaves, additive ? checkState(id) !== 'checked' : true));
      selectionBase.setAnchor(index);
      return;
    }
    if (leaves) return; // single selection: a group isn't a row to select
    if (selectDescendants() && !event.shiftKey) {
      const additive = event.metaKey || event.ctrlKey;
      const base: SelectionState = additive ? selectionBase.state : { mode: 'some', selectedIds: [] };
      if (setTree(base, id, additive ? checkState(id) !== 'checked' : true)) return;
    }
    selectionBase.handleRowClick(id, index, event);
  };
  const selectionCount = computed(() => {
    const t = treeState.value;
    if (t) return selectedData(selectionBase.state).length;
    const d = data.value;
    return countSelected(selectionBase.state, d.totalCount ?? (d.isServer ? undefined : leafById.value.size));
  });
  // React spreads the base API into a new object each render; here the members forward, so reads stay live.
  const selection: DataGridInstance<TData>['selection'] = {
    get state() {
      return selectionBase.state;
    },
    isSelected: selectionBase.isSelected,
    setRows: selectionBase.setRows,
    selectAllAcrossPages: selectionBase.selectAllAcrossPages,
    clear: selectionBase.clear,
    setState: selectionBase.setState,
    setAnchor: selectionBase.setAnchor,
    toggle,
    handleRowClick,
    checkState,
    get count() {
      return selectionCount.value;
    },
    selectedRows: () => selectedData(selectionBase.state),
  };

  /* ------------------------------- editing ------------------------------- */

  const getColumnInfo = (id: string) => columnInfo.value.get(id);
  const getAnyRow = (id: string): GridRow<TData> | undefined =>
    (table.getPrePaginatedRowModel().rowsById[id] ?? table.getCoreRowModel().rowsById[id]) as GridRow<TData> | undefined;
  const leafColumnIds = computed(() => [...columnInfo.value.values()].filter((c) => !c.isGroup).map((c) => c.id));
  const editing = useCellEditing<TData>(() => ({
    store: overlay,
    getColumnInfo,
    columnIds: leafColumnIds.value,
    getRow: getAnyRow,
    getSourceRow: (id) => {
      const t = treeState.value;
      if (t) {
        const node = t.nodeById.get(id);
        return { row: node, gone: node === undefined };
      }
      const server = serverGroups.value;
      if (server) return { row: server.loadedRows().find((r, i) => getRowId(r, i) === id), gone: false };
      if (o.value.fetchPage || o.value.dataSource) return { row: undefined, gone: false };
      const row = rowsData.value.find((r, i) => getRowId(r, i) === id);
      return { row, gone: row === undefined };
    },
    isGroupRow,
    isFiller: (original) => !!treeState.value?.model.fillers.has(original),
    isServerNode,
    mode: o.value.editMode ?? 'cell',
    onCellEdit: o.value.onCellEdit,
    onCellsEdit: o.value.onCellsEdit,
    locale: locale.value,
    nextSeq,
    configHistory: configApi,
    getRangeContext: () => {
      const rows = table.getRowModel().rows as GridRow<TData>[];
      // Same column positions as copy: range indexes without the system columns.
      const ordered = Object.entries(table.getCellSelectionColumnIndexes()).sort((x, y) => x[1] - y[1]);
      const dataColumns = ordered.filter(([id]) => !isSystemColumn(id));
      const columnIds = dataColumns.map(([id]) => id);
      let bounds: RangeContext<TData>['bounds'] = null;
      const merged = table.getSelectedCellCount() > 1 ? mergeBounds(table.getCellSelectionBounds()) : null;
      if (merged) {
        const min = dataColumns.findIndex(([, i]) => i >= merged.minColumnIndex);
        let max = -1;
        dataColumns.forEach(([, i], k) => {
          if (i <= merged.maxColumnIndex) max = k;
        });
        if (min !== -1 && max >= min) bounds = { ...merged, minColumnIndex: min, maxColumnIndex: max };
      }
      const f = table.getFocusedCell();
      const rowIndex = f ? rows.findIndex((r) => r.id === f.row.id) : -1;
      const columnIndex = f ? columnIds.indexOf(f.column.id) : -1;
      return {
        rows,
        columnIds,
        bounds,
        focused: rowIndex >= 0 && columnIndex >= 0 ? { rowIndex, columnIndex } : null,
        firstRowIndex: paginated.value && !isServer.value ? pageIndex.value * page.value.pageSize : 0,
      };
    },
  }));
  clearEditRedo = editing.clearRedo;

  // The public layout API leaves out the config's own timeline: `history` merges it with edits.
  const publicConfigApi: GridConfigApi = {
    get config() {
      return configApi.config;
    },
    get defaultConfig() {
      return configApi.defaultConfig;
    },
    update: configApi.update,
    setConfig: configApi.setConfig,
    reset: configApi.reset,
    get hydrated() {
      return configApi.hydrated;
    },
  } as GridConfigApi;
  const history: GridHistory = {
    undo: editing.undo,
    redo: editing.redo,
    get canUndo() {
      return editing.canUndo;
    },
    get canRedo() {
      return editing.canRedo;
    },
  };

  // Master-detail: forget panels of rows that are gone (client data) or no longer have a detail (`hasDetail` turned false), so a
  // row that comes back starts closed. Not while server data is reloading (a refresh replaces the rows but keeps their ids).
  watch([baseData, () => data.value.isFetching, () => o.value.renderDetail, treeState, expanded], () => {
    const e = expanded.value;
    if (!o.value.renderDetail || treeState.value || data.value.isFetching || e === true) return;
    const byId = table.getCoreRowModel().rowsById;
    // Server data only holds the loaded pages (and nothing after a failed refresh): a missing id isn't a gone row.
    const server = !!(o.value.fetchPage || o.value.dataSource);
    const gone = new Set(Object.keys(e).filter((id) => (byId[id] ? !byId[id].getCanExpand() : !server)));
    if (gone.size) setExpanded((prev) => (prev === true ? prev : Object.fromEntries(Object.entries(prev).filter(([id]) => !gone.has(id)))));
  });

  // Drop overlay entries once the data has the edited value (or something newer), or the row is gone.
  // Runs after the data changes, never during a render.
  watch(baseData, () => {
    if (overlay.isEmpty()) return;
    const stale: [string, string][] = [];
    const rebased: [string, string, OverlayEntry][] = [];
    overlay.forEach((rowId, columnId, entry) => {
      const row = getAnyRow(rowId);
      const read = overlay.readers.get(columnId);
      if (!row || !read) return void stale.push([rowId, columnId]);
      const source = read(row.original, row.index);
      if (valuesEqual(source, entry.base)) return;
      // Still saving: the app wrote an older save's value. The newer edit stays on screen, based on the new source.
      if (entry.status === 'saving' && !valuesEqual(source, entry.value)) rebased.push([rowId, columnId, { ...entry, base: source }]);
      else stale.push([rowId, columnId]);
    });
    for (const [rowId, columnId] of stale) overlay.delete(rowId, columnId);
    for (const [rowId, columnId, entry] of rebased) overlay.set(rowId, columnId, entry);
  });
  const getLabel = (id: string) => {
    const info = columnInfo.value.get(id);
    return (isRenamable(info) ? config.value.columnLabels?.[id] : undefined) ?? info?.label ?? id;
  };

  /* ------------------------------- actions ------------------------------- */

  const meta = (id: string) => columnInfo.value.get(id)?.meta ?? {};
  const canMove = (id: string) => meta(id).movable !== false && !meta(id).lockPosition;
  const sortByOrder = (ids: string[], order: string[]) => {
    const pos = new Map(order.map((c, i) => [c, i]));
    return [...ids].sort((a, b) => (pos.get(a) ?? 0) - (pos.get(b) ?? 0));
  };
  const pinSideOf = (id: string): PinSide | false => {
    const index = columnIndex.value;
    const node = index.get(getRootId(index, id));
    return node ? getPinSide(config.value.columnPinning, getLeafIds(node)) : false;
  };
  const pin = (id: string, side: PinSide | false) => {
    const index = columnIndex.value;
    if (meta(getRootId(index, id)).pinnable === false) return;
    const c = config.value;
    const from = pinSideOf(id);
    if (from === side) return;
    const next = pinColumnInTree(tree.value, c.columnOrder, c.columnPinning, id, side);
    const root = index.get(getRootId(index, id));
    const ids = root ? getLeafIds(root) : [id];
    update((cfg) => ({ ...cfg, columnPinning: next }), { type: 'pin', columnIds: ids, from, to: side });
    o.value.onColumnPinningChange?.(next, { columnIds: ids, side });
  };
  const getAlign = (id: string) => ({
    ...getDefaultAlignment(columnInfo.value.get(id) ?? systemInfo.value.get(id)),
    ...config.value.alignment[id],
  });

  const actions: GridActions = {
    canMoveColumn: canMove,
    moveColumn: (activeId, overId) => {
      const c = config.value;
      const index = columnIndex.value;
      const a = index.get(activeId);
      const over = index.get(overId);
      if (!a || !over || !canMove(activeId)) return false;
      let pinning = c.columnPinning;
      let pinChange: { from: PinSide | false; to: PinSide | false } | null = null;
      // Top-level columns may cross pin zones; their pin state follows the drop target.
      if (a.parentId === null && over.parentId === null) {
        const from = getPinSide(pinning, getLeafIds(a));
        const to = getPinSide(pinning, getLeafIds(over));
        if (from !== to) {
          if (meta(activeId).pinnable === false) return false;
          pinning = pinColumnInTree(tree.value, c.columnOrder, pinning, activeId, to);
          pinChange = { from, to };
        }
      }
      const order = moveColumnInTree(tree.value, c.columnOrder, activeId, overId, {
        canMove,
        isLocked: (id) => !!meta(id).lockPosition,
      });
      if (!order) return false;
      pinning = { left: sortByOrder(pinning.left, order), right: sortByOrder(pinning.right, order) };
      const from = c.columnOrder.indexOf(getLeafIds(a)[0] ?? activeId);
      const to = order.indexOf(getLeafIds(a)[0] ?? activeId);
      update((cfg) => ({ ...cfg, columnOrder: order, columnPinning: pinning }), {
        type: 'order',
        columnId: activeId,
        from,
        to,
      });
      if (pinChange) {
        o.value.onColumnPinningChange?.(pinning, { columnIds: getLeafIds(a), side: pinChange.to });
      }
      o.value.onColumnOrderChange?.(order, { columnId: activeId });
      return true;
    },
    pinColumn: pin,
    cyclePin: (id) => {
      const side = pinSideOf(id);
      pin(id, side === false ? 'left' : side === 'left' ? 'right' : false);
    },
    getPinSide: pinSideOf,
    getAlign,
    setAlign: (id, target, align) => {
      const prev = getAlign(id);
      const key = target === 'cell' ? 'align' : 'headerAlign';
      if (prev[key] === align) return;
      update(
        (c) => ({ ...c, alignment: { ...c.alignment, [id]: { ...c.alignment[id], [key]: align } } }),
        { type: 'align', columnId: id, target, from: prev[key], to: align },
      );
    },
    renameColumn: (id, label) => {
      const info = columnInfo.value.get(id);
      if (!isRenamable(info)) return;
      update((c) => setColumnLabel(c, id, label, info.label), {
        type: 'rename',
        columnId: id,
        from: config.value.columnLabels?.[id] ?? info.label,
        to: label?.trim() || info.label,
      });
    },
    setVisibility: (ids, visible) => {
      const index = columnIndex.value;
      const leafIds = ids.flatMap((id) => {
        const node = index.get(id);
        return node ? getLeafIds(node) : [id];
      });
      const hideable = leafIds.filter((id) => visible || meta(id).hideable !== false);
      setVisibilityConfig((prev) => {
        const next = { ...prev };
        for (const id of hideable) next[id] = visible;
        return next;
      });
    },
    setColumnFilter: (id, value) =>
      setFiltersConfig((prev) => {
        const rest = prev.filter((f) => f.id !== id);
        return value === undefined ? rest : [...rest, { id, value }];
      }),
    clearFilters: () => {
      update((c) => ({ ...c, columnFilters: [], globalFilter: '' }), { type: 'filter', columnId: null, value: undefined });
      o.value.onFilterChange?.([], '');
    },
    setGlobalFilter: (value) => setGlobalFilterConfig(value),
    setSorting: (sorting) => setSortingConfig(sorting),
    toggleSidebar: (open) => {
      const next = open ?? !config.value.sidebarOpen;
      update((c) => ({ ...c, sidebarOpen: next }), { type: 'sidebar', open: next }, { history: false });
    },
    setDensity: (density) => update((c) => ({ ...c, density }), { type: 'density', density }),
    setGrouping: (grouping) => setGroupingConfig(grouping),
    setColumnSizes: (sizes) =>
      update((c) => ({ ...c, columnSizing: { ...c.columnSizing, ...sizes } }), {
        type: 'resize',
        columnIds: Object.keys(sizes),
      }),
    resetColumn: (id) => {
      const node = columnIndex.value.get(id);
      const ids = node ? [...new Set([id, ...getLeafIds(node)])] : [id];
      update(
        (c) => {
          const sizing = { ...c.columnSizing };
          const visibility = { ...c.columnVisibility };
          const alignment = { ...c.alignment };
          for (const x of ids) {
            delete sizing[x];
            delete visibility[x];
            delete alignment[x];
          }
          return {
            ...ids.reduce((next, x) => setColumnLabel(next, x), c),
            columnSizing: sizing,
            columnVisibility: visibility,
            alignment,
            columnPinning: {
              left: c.columnPinning.left.filter((x) => !ids.includes(x)),
              right: c.columnPinning.right.filter((x) => !ids.includes(x)),
            },
          };
        },
        { type: 'reset', columnId: id },
      );
    },
    resetColumns: () => configApi.reset(),
  };

  /* -------------------------------- views -------------------------------- */

  const views = useViews(() => ({
    ...(o.value.views ? { builtIn: o.value.views } : {}),
    ...(o.value.storage ? { storage: o.value.storage } : {}),
    storageKey: storageKey.value,
    config: config.value,
    applyConfig: (c) => configApi.setConfig(c, 'view'),
    copySuffix: locale.value.copySuffix,
    normalize: (c) => sanitizeConfig(c, defaults.value),
  }));

  const expandAll = () => {
    const t = treeState.value;
    if (!t) return;
    setExpanded(
      Object.fromEntries(
        t.allIds
          .filter((id) => {
            const node = t.nodeById.get(id);
            return node !== undefined && (t.model.children.get(node)?.length ?? 0) > 0;
          })
          .map((id) => [id, true]),
      ),
    );
  };
  const collapseAll = () => setExpanded({});
  const treeApi = computed(() => (treeState.value ? { ...treeState.value, expandAll, collapseAll } : null));

  const setPagination = (next: Partial<PaginationState>) => {
    const s = page.value;
    const size = Math.max(1, next.pageSize ?? s.pageSize);
    // A new page size starts from the first page, unless a page was asked for too.
    const wanted = next.pageIndex ?? (size !== s.pageSize ? 0 : s.pageIndex);
    const count = size === s.pageSize ? pageCount.value : undefined;
    const index = Math.max(0, count === undefined ? wanted : Math.min(wanted, count - 1));
    if (index !== s.pageIndex || size !== s.pageSize) page.value = { ...s, pageIndex: index, pageSize: size };
  };
  let lastPage = { pageIndex: pageIndex.value, pageSize: page.value.pageSize };
  watch([paginated, pageIndex, () => page.value.pageSize], ([on, index, size]) => {
    if (!on) return;
    if (lastPage.pageIndex === index && lastPage.pageSize === size) return;
    lastPage = { pageIndex: index, pageSize: size };
    o.value.onPaginationChange?.({ pageIndex: index, pageSize: size });
  });
  const pagination = computed<GridPaginationApi | null>(() =>
    paginated.value
      ? {
          pageIndex: pageIndex.value,
          pageSize: page.value.pageSize,
          pageCount: pageCount.value,
          rowCount: pageRowCount.value,
          canPreviousPage: pageIndex.value > 0,
          canNextPage: pageCount.value === undefined ? data.value.hasNextPage : pageIndex.value < pageCount.value - 1,
          setPagination,
        }
      : null,
  );

  // Members are getters over computed state, so `grid.rows` in a template or computed is tracked and always current.
  return shallowReactive({
    table: table as VueTable<GridFeatures, TData>,
    get rows() {
      return pageRows.value;
    },
    get pagination() {
      return pagination.value;
    },
    get tree() {
      return treeApi.value;
    },
    get allRowIds() {
      return allRowIds.value;
    },
    isGroupRow,
    get groupingEnabled() {
      return groupingEnabled.value;
    },
    get grouped() {
      return grouped.value;
    },
    get serverGroups() {
      return serverGroups.value;
    },
    get config() {
      return config.value;
    },
    configApi: publicConfigApi,
    history,
    get columnTree() {
      return orderedTree.value;
    },
    get columnIndex() {
      return columnIndex.value;
    },
    getColumnInfo,
    getLabel,
    get data() {
      return data.value;
    },
    selection,
    actions,
    views,
    get locale() {
      return locale.value;
    },
    get options() {
      return o.value;
    },
    editing,
  }) as DataGridInstance<TData>;
}

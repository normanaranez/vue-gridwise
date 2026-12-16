import { inject, provide, type InjectionKey, type Ref } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { Virtualizer } from '@tanstack/vue-virtual';
import type { DataGridInstance } from '../core/useDataGrid';
import type {
  ClassNameSlot,
  ContextMenuItem,
  ContextMenuParams,
  DataGridEmits,
  DataGridProps,
  DataGridSlots,
  ExportOptions,
  FetchGroupsParams,
  FetchGroupsResult,
  FetchPageParams,
  GridRow,
  FetchPageResult,
  RowDropEvent,
} from '../types';
import type { ColumnLayout } from './layout';
import type { CellMenuTarget } from '../features/menu/CellMenu.vue';
import type { FillUi } from '../features/fill/useFillHandle';
import type { RowDragUi } from '../features/rowDrag/useRowDrag';

/** React's notification callbacks, which `<DataGrid>` turns into events (`DataGridEmits`). */
export type DataGridEmitCallback =
  | 'onConfigChange'
  | 'onPaginationChange'
  | 'onRowDrop'
  | 'onRowClick'
  | 'onRowDoubleClick'
  | 'onCellClick'
  | 'onSortChange'
  | 'onFilterChange'
  | 'onColumnOrderChange'
  | 'onColumnSizingChange'
  | 'onColumnPinningChange'
  | 'onColumnVisibilityChange'
  | 'onSelectionChange'
  | 'onScrollEnd'
  | 'onExport'
  | 'onRenderError'
  | 'onDetailExpandedChange';

/** `<DataGrid>`'s props: React's, minus the callbacks that are events. */
/**
 * The props `DataGrid.vue` declares. `defineProps` turns these types into runtime prop types, and it reads a
 * `BivariantFn` (`{ bivarianceHack(...): R }['bivarianceHack']`) as its return type: `fetchPage` became a `Promise`
 * prop and `canDropRow` a `Boolean` one (left out, it was `false`). Plain function types here keep them functions; the
 * public `DataGridProps` keep `BivariantFn`, and `any` cursors accept the same typed fetchers it does.
 */
export type DataGridComponentProps<TData extends RowData> = Omit<
  DataGridProps<TData>,
  DataGridEmitCallback | 'fetchPage' | 'fetchGroups' | 'canDropRow' | 'hasDetail'
> & {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  /** @see DataGridProps.fetchPage */
  fetchPage?: (params: FetchPageParams<any>) => Promise<FetchPageResult<TData, any>>;
  /** @see DataGridProps.fetchGroups */
  fetchGroups?: (params: FetchGroupsParams<any>) => Promise<FetchGroupsResult<any>>;
  /* eslint-enable @typescript-eslint/no-explicit-any */
  /** @see DataGridProps.canDropRow */
  canDropRow?: (event: RowDropEvent<TData>) => boolean;
  /** @see DataGridProps.hasDetail */
  hasDetail?: (row: TData) => boolean;
};

/** `<DataGrid>`'s `emit`, typed by event. */
export type GridEmit<TData extends RowData> = <K extends keyof DataGridEmits<TData>>(event: K, ...args: DataGridEmits<TData>[K]) => void;

/**
 * What `<DataGrid>` provides to the components inside it. Every value member is a getter, so it is current wherever it
 * is read (React passes a fresh object each render instead).
 */
export interface GridUiContextValue<TData extends RowData = RowData> {
  grid: DataGridInstance<TData>;
  /** All of `<DataGrid>`'s props, including the UI-only ones `useDataGrid` doesn't take. */
  props: DataGridComponentProps<TData>;
  /** Emits one of `<DataGrid>`'s events (React calls `props.onX`). */
  emit: GridEmit<TData>;
  slots: DataGridSlots<TData>;
  rootRef: Ref<HTMLDivElement | null>;
  scrollRef: Ref<HTMLDivElement | null>;
  searchRef: Ref<HTMLInputElement | null>;
  portal: HTMLElement | null;
  layout: ColumnLayout<TData>;
  rowVirtualizer: Virtualizer<HTMLDivElement, HTMLDivElement>;
  columnVirtualizer: Virtualizer<HTMLDivElement, HTMLDivElement>;
  dynamicRowHeight: boolean;
  headerRowCount: number;
  classNames: Partial<Record<ClassNameSlot, string>>;
  rowHeight: number;
  headerHeight: number;
  isRtl: boolean;
  floatingFilters: boolean;
  /** Opens a header's filter popover. */
  filterOpenFor: string | null;
  setFilterOpenFor: (id: string | null) => void;
  autosize: (columnIds?: string[]) => void;
  /** Sizes the visible columns to fill the grid's width (an undo step). */
  sizeColumnsToFit: () => void;
  /** Focuses a grid cell (e.g. after an editor closes). */
  focusCell: (rowId: string, columnId: string) => void;
  /** Row drag state (`rowDrag`). */
  rowDrag: RowDragUi<TData>;
  /** Master-detail: opens or closes a row's detail panel (respects `hasDetail` and `detailExpandMode`, emits the change). */
  setDetail: (row: GridRow<TData>, expanded: boolean) => void;
  /** Row editing: moves to the row's next or previous editor without saving. */
  moveRowEditor: (rowId: string, columnId: string, move: 'next' | 'previous') => void;
  /** Fill handle state (`fillHandle`). */
  fill: FillUi;
  /** Opens the cell menu (`cellContextMenu`) on a cell. */
  openCellMenu: (target: CellMenuTarget) => void;
  exportData: (options: ExportOptions) => Promise<void>;
  /** Copies the selected cell range (or selected rows, or the focused cell), with or without a header line. */
  copyRange: (withHeaders: boolean) => Promise<string>;
  exportProgress: { loaded: number; total?: number } | null;
  cancelExport: () => void;
  exportMenuOpen: boolean;
  setExportMenuOpen: (open: boolean) => void;
  openShortcuts: () => void;
  formatHotkey: (action: string) => string | undefined;
  getFilterOptions?: DataGridProps<TData>['getFilterOptions'];
  getContextMenuItems?: (params: ContextMenuParams<TData>) => ContextMenuItem[];
}

export const GridUiKey: InjectionKey<GridUiContextValue> = Symbol('dgGridUi');

export function provideGridUi<TData extends RowData>(value: GridUiContextValue<TData>): void {
  provide(GridUiKey, value as unknown as GridUiContextValue);
}

export function useGridUi<TData extends RowData = RowData>(): GridUiContextValue<TData> {
  const ctx = inject(GridUiKey, null);
  if (!ctx) throw new Error('[datagrid] Grid components must be rendered inside <DataGrid>.');
  return ctx as unknown as GridUiContextValue<TData>;
}

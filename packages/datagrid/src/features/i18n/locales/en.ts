import type { GridHotkeyAction } from '../../../types';

/** A shortcut named in the shortcuts dialog: a configurable hotkey action or one of the fixed keys. */
export type ShortcutLabel = GridHotkeyAction | 'navigate' | 'extend' | 'sortHeader' | 'multiSort' | 'edit' | 'cancelEdit' | 'nextCell';

/** Every user-visible string in the grid. Pass a partial object to override some. */
export interface GridLocale {
  /** BCP 47 tag used for `Intl` number and date formatting. */
  code: string;
  grid: string;
  loading: string;
  loadingMore: string;
  noRows: string;
  noRowsFiltered: string;
  error: string;
  retry: string;
  endOfData: string;
  rowsCount: (shown: number, total: number | undefined) => string;
  renderError: string;

  search: string;
  searchPlaceholder: string;
  clearSearch: string;
  export: string;
  exportCsv: string;
  exportExcel: string;
  exportScope: string;
  exportScopeSelected: string;
  exportScopeLoaded: string;
  exportScopeAll: string;
  exportProgress: (loaded: number, total?: number) => string;
  cancel: string;
  density: string;
  densityCompact: string;
  densityStandard: string;
  densityComfortable: string;
  toggleSidebar: string;
  shortcuts: string;
  undo: string;
  redo: string;

  sortAscending: string;
  sortDescending: string;
  clearSort: string;
  filter: string;
  clearFilter: string;
  clearAllFilters: string;
  activeFilters: string;
  pinLeft: string;
  pinRight: string;
  unpin: string;
  alignLeft: string;
  alignCenter: string;
  alignRight: string;
  cellAlignment: string;
  headerAlignment: string;
  autosizeColumn: string;
  autosizeAll: string;
  sizeColumnsToFit: string;
  hideColumn: string;
  resetColumn: string;
  resetColumns: string;
  columnMenu: (column: string) => string;
  resizeColumn: (column: string) => string;
  dragColumn: (column: string) => string;
  groupBy: string;
  ungroup: string;

  filterContains: string;
  filterNotContains: string;
  filterEquals: string;
  filterStartsWith: string;
  filterEndsWith: string;
  filterBlank: string;
  filterNotBlank: string;
  filterNotEquals: string;
  filterLessThan: string;
  filterLessThanOrEqual: string;
  filterGreaterThan: string;
  filterGreaterThanOrEqual: string;
  filterBetween: string;
  filterOn: string;
  filterBefore: string;
  filterAfter: string;
  filterToday: string;
  filterLast7Days: string;
  filterThisMonth: string;
  filterValue: string;
  filterValueTo: string;
  filterOperator: string;
  filterSearchValues: string;
  filterSelectAll: string;
  apply: string;
  reset: string;

  selectRow: string;
  selectAllRows: string;
  selectAllAcrossPages: (total: number | undefined) => string;
  allRowsSelected: (count: number | undefined) => string;
  rowsSelected: (count: number) => string;
  clearSelection: string;

  columns: string;
  filters: string;
  views: string;
  searchColumns: string;
  noFilterableColumns: string;
  showColumn: (column: string) => string;
  pin: string;
  alignment: string;

  viewName: string;
  saveView: string;
  saveAsNewView: string;
  renameView: string;
  duplicateView: string;
  deleteView: string;
  setDefaultView: string;
  defaultView: string;
  viewModified: string;
  noView: string;
  builtIn: string;
  copySuffix: string;
  newViewName: string;

  shortcutsTitle: string;
  close: string;
  /** Names of the shortcuts in the shortcuts dialog: one per hotkey action, plus the built-in keys. */
  shortcutLabels: Partial<Record<ShortcutLabel, string>>;

  edit: string;
  invalidValue: string;
  /** Accessible name of a cell editor. */
  editCell: (column: string) => string;
  editSaving: string;
  editSaveFailed: string;
  editInvalid: (message: string) => string;
  pasteSkipped: (count: number) => string;
  cellsCleared: (count: number) => string;
  /** Announced after a fill. */
  cellsFilled: (count: number) => string;
  /** Accessible name of a row's drag grip. */
  rowDragHandle: string;
  /** Announced when a row is picked up with the keyboard. */
  rowDragStart: (row: string) => string;
  /** Announced as the drop position changes. */
  rowDragOver: (row: string, position: 'before' | 'after' | 'inside', target: string) => string;
  /** Announced after a drop. */
  rowDrop: (row: string, position: 'before' | 'after' | 'inside', target: string) => string;
  /** Announced when a drag is cancelled. */
  rowDragCancel: (row: string) => string;
  expandRow: string;
  /** Accessible name of the master-detail expand column (visually hidden). */
  detailColumn: string;
  /** Accessible name of a master-detail panel. */
  detailPanel: (rowNumber: number) => string;
  collapseRow: string;
  /** Default header of the tree data column. */
  treeColumn: string;
  expandAll: string;
  collapseAll: string;
  groupPanelPlaceholder: string;
  total: string;
  groupRowCount: (count: number) => string;
  /** Label of the group holding blank values. */
  groupBlank: string;
  /** Shown when a server group's rows or subgroups fail to load. */
  groupLoadError: string;
  /** Cell menu: copies the cell, or the selected range around it. */
  copy: string;
  /** Cell menu: copies with the column headers as the first line. */
  copyWithHeaders: string;
  /** Cell menu: filters the column to this cell's value. */
  filterByValue: (value: string) => string;
  /** Accessible name of the pager. */
  pagination: string;
  /** Label of the page-size choice in the pager. */
  rowsPerPage: string;
  firstPage: string;
  previousPage: string;
  nextPage: string;
  lastPage: string;
  /** "Page 3 of 12"; without a page count, "Page 3". */
  pageStatus: (page: number, pageCount?: number) => string;
  /** "51–75 of 300"; without a total, "51–75". */
  pageRange: (from: number, to: number, total?: number) => string;
  /** Shown when the server keeps returning an empty page with the same `nextCursor`, so paging stops. */
  serverCursorStuck: string;
  rowGroups: string;
  /** The sidebar's Row groups section with no grouping (it isn't a drop zone, unlike the group panel). */
  rowGroupsEmpty: string;
  moveGroupUp: string;
  moveGroupDown: string;
  groupByColumn: (label: string) => string;
  /** Screen readers call a group panel chip this instead of "button" (`aria-roledescription`). */
  groupChipRoleDescription: string;
  /** Read when a group panel chip gets focus: how to move it with the keyboard. */
  groupChipInstructions: string;
  groupChipPickedUp: (label: string) => string;
  groupChipMoved: (label: string, position: number, total: number) => string;
  /** Read while a dragged chip is outside the group panel, where letting go removes the group. */
  groupChipOutside: (label: string) => string;
  groupChipDropped: (label: string, position: number, total: number) => string;
  groupChipRemoved: (label: string) => string;
  groupChipCancelled: (label: string) => string;
}

export const en: GridLocale = {
  code: 'en-US',
  grid: 'Data grid',
  loading: 'Loading…',
  loadingMore: 'Loading more rows…',
  noRows: 'No rows to show',
  noRowsFiltered: 'No rows match the current filters',
  error: 'Could not load data',
  retry: 'Retry',
  endOfData: 'End of data',
  rowsCount: (shown, total) =>
    total === undefined ? `${shown.toLocaleString('en-US')} rows` : `${shown.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} rows`,
  renderError: 'Error',

  search: 'Search',
  searchPlaceholder: 'Search all columns…',
  clearSearch: 'Clear search',
  export: 'Export',
  exportCsv: 'Export CSV',
  exportExcel: 'Export Excel (.xlsx)',
  exportScope: 'Rows to export',
  exportScopeSelected: 'Selected rows',
  exportScopeLoaded: 'Loaded rows',
  exportScopeAll: 'All rows',
  exportProgress: (loaded, total) =>
    total === undefined ? `Exporting… ${loaded} rows` : `Exporting… ${loaded} of ${total} rows`,
  cancel: 'Cancel',
  density: 'Density',
  densityCompact: 'Compact',
  densityStandard: 'Standard',
  densityComfortable: 'Comfortable',
  toggleSidebar: 'Toggle sidebar',
  shortcuts: 'Keyboard shortcuts',
  undo: 'Undo',
  redo: 'Redo',

  sortAscending: 'Sort ascending',
  sortDescending: 'Sort descending',
  clearSort: 'Clear sort',
  filter: 'Filter',
  clearFilter: 'Clear filter',
  clearAllFilters: 'Clear all filters',
  activeFilters: 'Active filters',
  pinLeft: 'Pin left',
  pinRight: 'Pin right',
  unpin: 'Unpin',
  alignLeft: 'Align left',
  alignCenter: 'Align center',
  alignRight: 'Align right',
  cellAlignment: 'Cell alignment',
  headerAlignment: 'Header alignment',
  autosizeColumn: 'Autosize this column',
  autosizeAll: 'Autosize all columns',
  sizeColumnsToFit: 'Size columns to fit',
  hideColumn: 'Hide column',
  resetColumn: 'Reset this column',
  resetColumns: 'Reset columns',
  columnMenu: (column) => `${column} column menu`,
  resizeColumn: (column) => `Resize ${column}`,
  dragColumn: (column) => `Move ${column}`,
  groupBy: 'Group by this column',
  ungroup: 'Ungroup',

  filterContains: 'Contains',
  filterNotContains: 'Does not contain',
  filterEquals: 'Equals',
  filterStartsWith: 'Starts with',
  filterEndsWith: 'Ends with',
  filterBlank: 'Blank',
  filterNotBlank: 'Not blank',
  filterNotEquals: 'Not equal',
  filterLessThan: 'Less than',
  filterLessThanOrEqual: 'Less than or equal',
  filterGreaterThan: 'Greater than',
  filterGreaterThanOrEqual: 'Greater than or equal',
  filterBetween: 'Between',
  filterOn: 'On',
  filterBefore: 'Before',
  filterAfter: 'After',
  filterToday: 'Today',
  filterLast7Days: 'Last 7 days',
  filterThisMonth: 'This month',
  filterValue: 'Value',
  filterValueTo: 'To',
  filterOperator: 'Condition',
  filterSearchValues: 'Search values…',
  filterSelectAll: '(Select all)',
  apply: 'Apply',
  reset: 'Reset',

  selectRow: 'Select row',
  selectAllRows: 'Select all rows',
  selectAllAcrossPages: (total) =>
    total === undefined ? 'Select all rows across all pages' : `Select all ${total.toLocaleString('en-US')} rows`,
  allRowsSelected: (count) =>
    count === undefined ? 'All rows selected' : `All ${count.toLocaleString('en-US')} rows selected`,
  rowsSelected: (count) => `${count.toLocaleString('en-US')} selected`,
  clearSelection: 'Clear selection',

  columns: 'Columns',
  filters: 'Filters',
  views: 'Views',
  searchColumns: 'Search columns…',
  noFilterableColumns: 'No filterable columns',
  showColumn: (column) => `Show ${column}`,
  pin: 'Pin',
  alignment: 'Alignment',

  viewName: 'View name',
  saveView: 'Save',
  saveAsNewView: 'Save as new view',
  renameView: 'Rename',
  duplicateView: 'Duplicate',
  deleteView: 'Delete',
  setDefaultView: 'Set as default',
  defaultView: 'Default',
  viewModified: 'Modified',
  noView: 'No view',
  builtIn: 'Built-in',
  copySuffix: 'copy',
  newViewName: 'My view',

  shortcutsTitle: 'Keyboard shortcuts',
  close: 'Close',
  shortcutLabels: {
    navigate: 'Move between cells',
    extend: 'Extend cell range',
    toggleRowSelection: 'Toggle row selection',
    selectAll: 'Select all cells',
    copy: 'Copy',
    paste: 'Paste',
    sortHeader: 'Sort by column (on header)',
    multiSort: 'Add to multi-sort (on header)',
    focusSearch: 'Focus search',
    openFilter: 'Open column filter',
    alignLeft: 'Align column left',
    alignCenter: 'Align column center',
    alignRight: 'Align column right',
    cyclePin: 'Cycle column pin',
    toggleSidebar: 'Toggle sidebar',
    undo: 'Undo',
    redo: 'Redo',
    export: 'Export',
    help: 'Show shortcuts',
    toggleExpand: 'Expand or collapse row',
    clearCells: 'Clear cells',
    fillDown: 'Fill down',
    edit: 'Edit cell',
    cancelEdit: 'Cancel editing',
    nextCell: 'Save and edit next cell',
  },

  edit: 'Edit',
  invalidValue: 'Invalid value',
  editCell: (column) => `Edit ${column}`,
  editSaving: 'Saving…',
  editSaveFailed: "Couldn't save this change",
  editInvalid: (message) => `Invalid value: ${message}`,
  pasteSkipped: (count) =>
    count === 1
      ? "1 cell wasn't pasted because it isn't editable or valid"
      : `${count} cells weren't pasted because they aren't editable or valid`,
  cellsCleared: (count) => (count === 1 ? 'Cleared 1 cell' : `Cleared ${count} cells`),
  cellsFilled: (count) => (count === 1 ? 'Filled 1 cell' : `Filled ${count} cells`),
  rowDragHandle: 'Drag to move row',
  rowDragStart: (row) => `Picked up ${row}. Use the arrow keys to move, Space to drop, Escape to cancel.`,
  rowDragOver: (row, position, target) => `${row}: ${position} ${target}`,
  rowDrop: (row, position, target) => `Moved ${row} ${position} ${target}`,
  rowDragCancel: (row) => `Move of ${row} cancelled`,
  expandRow: 'Expand row',
  detailColumn: 'Details',
  detailPanel: (rowNumber) => `Details for row ${rowNumber}`,
  collapseRow: 'Collapse row',
  treeColumn: 'Group',
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  groupPanelPlaceholder: 'Drag a column header here to group by it',
  total: 'Total',
  groupRowCount: (count) => `(${count.toLocaleString('en-US')})`,
  groupBlank: '(Blank)',
  groupLoadError: "Couldn't load this group.",
  copy: 'Copy',
  copyWithHeaders: 'Copy with headers',
  filterByValue: (value) => `Filter by “${value}”`,
  pagination: 'Pagination',
  rowsPerPage: 'Rows per page',
  firstPage: 'First page',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  lastPage: 'Last page',
  pageStatus: (page, pageCount) => (pageCount === undefined ? `Page ${page}` : `Page ${page} of ${pageCount}`),
  pageRange: (from, to, total) => (total === undefined ? `${from}–${to}` : `${from}–${to} of ${total}`),
  serverCursorStuck: 'The server returned the same page again.',
  rowGroups: 'Row groups',
  rowGroupsEmpty: "Use a column's menu to group by it",
  moveGroupUp: 'Move group up',
  moveGroupDown: 'Move group down',
  groupByColumn: (label) => `Group by ${label}`,
  groupChipRoleDescription: 'row group',
  groupChipInstructions:
    'To move a row group, press Space. Use the arrow keys to move it, then press Space or Enter to drop it, or Escape to cancel.',
  groupChipPickedUp: (label) => `Picked up row group ${label}.`,
  groupChipMoved: (label, position, total) => `Row group ${label} moved to position ${position} of ${total}.`,
  groupChipOutside: (label) => `Release to remove row group ${label}.`,
  groupChipDropped: (label, position, total) => `Row group ${label} dropped at position ${position} of ${total}.`,
  groupChipRemoved: (label) => `Removed row group ${label}.`,
  groupChipCancelled: (label) => `Moving row group ${label} was cancelled.`,
};

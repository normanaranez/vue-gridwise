import { computed, onBeforeUnmount, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue';
import type { RowData, Table } from '@tanstack/vue-table';
import type { GridFeatures } from '../../core/features';
import type { EditingInternal } from '../editing/useCellEditing';
import { fillTarget, type FillBounds } from '@gridwise/core';

export interface FillUi {
  /** The cell that shows the handle, or null (fill off, nothing focused, or editing). */
  readonly corner: { rowId: string; columnId: string } | null;
  /** Whether the cell is in the block a drag would fill (outlined while dragging). */
  isPreview: (rowId: string, columnId: string) => boolean;
  readonly dragging: boolean;
  /** Mouse down on the handle. */
  start: (e: MouseEvent) => void;
  /** The pointer entered a cell while dragging. */
  over: (rowId: string, columnId: string) => void;
}

interface Drag {
  source: FillBounds;
  target: FillBounds | null;
}

/** The fill handle (`fillHandle`): drag the focused cell's or range's corner to copy or extend it (React's `useFillHandle`). */
export function useFillHandle<TData extends RowData>(
  table: Table<GridFeatures, TData>,
  editing: EditingInternal<TData>,
  mode: MaybeRefOrGetter<boolean | 'series' | undefined>,
): FillUi {
  const drag = shallowRef<Drag | null>(null);
  const on = computed(() => !!toValue(mode) && editing.hasEditableColumns && !editing.active);
  const ctx = computed(() => (on.value ? editing.getRangeContext() : undefined));
  const source = computed<FillBounds | null>(() => {
    const c = ctx.value;
    if (c?.bounds) return c.bounds;
    if (!c?.focused) return null;
    const { rowIndex, columnIndex } = c.focused;
    return { minRowIndex: rowIndex, maxRowIndex: rowIndex, minColumnIndex: columnIndex, maxColumnIndex: columnIndex };
  });

  const preview = computed(() => {
    const d = drag.value;
    const c = ctx.value;
    if (!d?.target || !c) return null;
    const ids = (min: number, max: number, list: readonly { id: string }[] | readonly string[]) => {
      const set = new Set<string>();
      for (let i = min; i <= max; i++) {
        const item = list[i];
        if (item !== undefined) set.add(typeof item === 'string' ? item : item.id);
      }
      return set;
    };
    const { source: s, target: t } = d;
    return {
      rows: ids(t.minRowIndex, t.maxRowIndex, c.rows),
      columns: ids(t.minColumnIndex, t.maxColumnIndex, c.columnIds),
      sourceRows: ids(s.minRowIndex, s.maxRowIndex, c.rows),
      sourceColumns: ids(s.minColumnIndex, s.maxColumnIndex, c.columnIds),
    };
  });

  // Rows by id, only while dragging: a pointer over a cell needs its position.
  const rowIndex = computed(() => (drag.value && ctx.value ? new Map(ctx.value.rows.map((r, i) => [r.id, i])) : null));

  const finish = () => {
    const d = drag.value;
    const c = ctx.value;
    drag.value = null;
    if (!d?.target || !c) return;
    const filled = editing.fill(d.source, d.target, toValue(mode) === 'series');
    const first = filled && c.rows[filled.minRowIndex];
    const last = filled && c.rows[filled.maxRowIndex];
    const firstColumn = filled && c.columnIds[filled.minColumnIndex];
    const lastColumn = filled && c.columnIds[filled.maxColumnIndex];
    if (first && last && firstColumn && lastColumn) {
      table.selectCellRange({ anchorRowId: first.id, anchorColumnId: firstColumn, focusRowId: last.id, focusColumnId: lastColumn });
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    // Cancelled: the mouse up that follows fills nothing.
    drag.value = null;
  };
  const stopListening = () => {
    document.removeEventListener('mouseup', finish);
    document.removeEventListener('keydown', onKey, true);
  };
  watch(
    () => drag.value !== null,
    (dragging) => {
      stopListening();
      if (!dragging) return;
      document.addEventListener('mouseup', finish);
      document.addEventListener('keydown', onKey, true);
    },
  );
  onBeforeUnmount(stopListening);

  const live = () => on.value || drag.value !== null;
  return {
    get corner() {
      if (!live() || drag.value) return null;
      const s = source.value;
      const row = s && ctx.value?.rows[s.maxRowIndex];
      const columnId = s && ctx.value?.columnIds[s.maxColumnIndex];
      return row && columnId ? { rowId: row.id, columnId } : null;
    },
    isPreview: (rowId, columnId) => {
      const p = preview.value;
      return !!p && p.rows.has(rowId) && p.columns.has(columnId) && !(p.sourceRows.has(rowId) && p.sourceColumns.has(columnId));
    },
    get dragging() {
      return drag.value !== null;
    },
    start: (e) => {
      const s = source.value;
      if (!live() || e.button !== 0 || !s) return;
      // Not a range selection start, and no text selection while dragging.
      e.preventDefault();
      e.stopPropagation();
      drag.value = { source: s, target: null };
    },
    over: (rowId, columnId) => {
      const d = drag.value;
      const r = rowIndex.value?.get(rowId);
      const c = ctx.value?.columnIds.indexOf(columnId) ?? -1;
      if (!d || r === undefined || c < 0) return;
      drag.value = { source: d.source, target: fillTarget(d.source, { rowIndex: r, columnIndex: c }) };
    },
  };
}

import { defineComponent, h, nextTick, type PropType } from 'vue';
import type { CellContext, RowData } from '@tanstack/vue-table';
import type { GridFeatures } from '../../core/features';
import type { GridColumnDef } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { SELECT_COLUMN_ID } from '../../core/columns';

/**
 * Controlled like React's: after the click, the box shows the state again, so a click that changes nothing (a
 * rejected row) doesn't leave it toggled. Not `preventDefault`: a browser undoes a cancelled toggle *after* Vue's
 * re-render (a microtask), which would undo the change itself.
 */
export function syncChecked(el: HTMLInputElement, state: () => { checked: boolean; indeterminate: boolean }): void {
  void nextTick(() => {
    el.checked = state().checked;
    el.indeterminate = state().indeterminate;
  });
}

export const Checkbox = defineComponent({
  name: 'DgCheckbox',
  props: {
    checked: { type: Boolean, required: true },
    indeterminate: { type: Boolean, default: false },
    label: { type: String, required: true },
    disabled: { type: Boolean, default: false },
  },
  emits: { change: (_e: MouseEvent) => true },
  setup(props, { emit }) {
    return () =>
      h('input', {
        type: 'checkbox',
        class: 'size-4 cursor-pointer accent-[var(--dg-accent)]',
        // `indeterminate` is a DOM property only; Vue sets it as one.
        checked: props.checked,
        indeterminate: props.indeterminate,
        disabled: props.disabled,
        'aria-label': props.label,
        readonly: true,
        onMousedown: (e: MouseEvent) => e.stopPropagation(),
        onClick: (e: MouseEvent) => {
          e.stopPropagation();
          emit('change', e);
          syncChecked(e.target as HTMLInputElement, () => props);
        },
      });
  },
});

const SelectAllCheckbox = defineComponent({
  name: 'DgSelectAllCheckbox',
  setup() {
    const ui = useGridUi();
    return () => {
      const { grid } = ui;
      const { selection, locale } = grid;
      if (grid.options.selectionMode !== 'multiple') return null;
      // With tree data or grouping, "all" includes rows inside collapsed parents and groups.
      const loadedIds = grid.allRowIds;
      const selectedLoaded = loadedIds.filter((id) => selection.isSelected(id)).length;
      const all = loadedIds.length > 0 && selectedLoaded === loadedIds.length;
      return h(Checkbox, {
        checked: all,
        indeterminate: selectedLoaded > 0 && !all,
        label: locale.selectAllRows,
        onChange: () => {
          if (all) selection.clear();
          else selection.setRows(loadedIds, true);
        },
      });
    };
  },
});

const RowCheckbox = defineComponent({
  name: 'DgRowCheckbox',
  props: { ctx: { type: Object as PropType<CellContext<GridFeatures, RowData, unknown>>, required: true } },
  setup(props) {
    const ui = useGridUi();
    return () => {
      const { grid } = ui;
      const { row } = props.ctx;
      const filler = grid.tree?.model.fillers.has(row.original) ?? false;
      const selectable = grid.options.isRowSelectable && !filler ? grid.options.isRowSelectable(row.original) : true;
      const state = grid.selection.checkState(row.id);
      return h(Checkbox, {
        checked: state === 'checked',
        indeterminate: state === 'mixed',
        disabled: !selectable,
        label: grid.locale.selectRow,
        // Shift-click ranges use the row's position on screen (row.index is its index among siblings).
        onChange: (e: MouseEvent) => grid.selection.toggle(row.id, grid.rows.findIndex((r) => r.id === row.id), e.shiftKey),
      });
    };
  },
});

/** The checkbox column, pinned to the start edge. */
export function createSelectionColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: SELECT_COLUMN_ID,
    size: 44,
    minSize: 44,
    maxSize: 44,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => h(SelectAllCheckbox),
    cell: (ctx: CellContext<GridFeatures, RowData, unknown>) => h(RowCheckbox, { ctx }),
    meta: { label: 'Selection', align: 'center', headerAlign: 'center', exportable: false, movable: false },
  } as unknown as GridColumnDef<TData>;
}

import { defineComponent, h, type PropType } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { GridColumnDef, GridRow } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { DRAG_COLUMN_ID } from '../../core/columns';
import { IconGrip } from '../../components/Icons';

const DragHandle = defineComponent({
  name: 'DgDragHandle',
  props: { row: { type: Object as PropType<GridRow<RowData>>, required: true } },
  setup(props) {
    const ui = useGridUi();
    return () => {
      const { grid, rowDrag } = ui;
      const row = props.row;
      if (!rowDrag.canDrag(row)) return null;
      // Roving: only the focused row's grip is a tab stop (Shift+Tab from its cell).
      const focusedRow = grid.table.getFocusedCell()?.row.id;
      return h(
        'button',
        {
          type: 'button',
          'data-dg-drag-handle': '',
          'aria-label': grid.locale.rowDragHandle,
          'aria-disabled': rowDrag.disabled || undefined,
          tabindex: focusedRow === row.id ? 0 : -1,
          onMousedown: (e: MouseEvent) => rowDrag.onHandleMouseDown(row, e),
          onKeydown: (e: KeyboardEvent) => rowDrag.onHandleKeyDown(row, e),
          onClick: (e: MouseEvent) => e.stopPropagation(),
          class: `dg-drag-handle flex size-6 items-center justify-center rounded text-dg-muted ${rowDrag.disabled ? 'cursor-not-allowed opacity-40' : 'cursor-grab hover:text-dg-text'} ${ui.classNames.rowDragHandle ?? ''}`,
        },
        [h(IconGrip, { 'aria-hidden': 'true', class: 'size-3.5' })],
      );
    };
  },
});

// Screen readers need a column name; the grip's own label says what the column is for.
const DragHeader = defineComponent({
  name: 'DgDragHeader',
  setup() {
    const ui = useGridUi();
    return () => h('span', { class: 'dg-sr' }, ui.grid.locale.rowDragHandle);
  },
});

/** The grip column (`rowDrag`), pinned to the start edge. */
export function createDragColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: DRAG_COLUMN_ID,
    size: 32,
    minSize: 32,
    maxSize: 32,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => h(DragHeader),
    cell: (ctx: { row: GridRow<TData> }) => h(DragHandle, { row: ctx.row as GridRow<RowData> }),
    meta: { label: 'Drag', align: 'center', headerAlign: 'center', exportable: false, movable: false },
  } as GridColumnDef<TData>;
}

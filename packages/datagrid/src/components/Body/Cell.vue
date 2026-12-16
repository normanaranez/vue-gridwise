<script setup lang="ts">
import { computed } from 'vue';
import { FlexRender, type RowData } from '@tanstack/vue-table';
import type { GridCell } from '../../types';
import { useGridUi } from '../GridContext';
import CellErrorBoundary from './CellErrorBoundary.vue';
import { formatValue } from '../../core/format';
import { isSystemColumn } from '../../core/columns';
import type { EditingInternal } from '../../features/editing/useCellEditing';
import CellEditor from '../../features/editing/CellEditor.vue';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

const props = defineProps<{
  cell: GridCell<RowData>;
  align: 'left' | 'center' | 'right';
  /** `aria-colindex` (an `aria-*` prop name would read as the attribute). */
  colIndex: number | undefined;
  selected: boolean;
  focused: boolean;
  edges: { top: boolean; bottom: boolean; left: boolean; right: boolean } | null;
  rowHeight: number | undefined;
  width: number;
  /** `meta.cellBgColor` resolved for this cell. */
  bg?: string | undefined;
  editable?: boolean | undefined;
  /** An editor is open in this cell; `editorActive` when it should hold focus. */
  editing?: boolean | undefined;
  editorActive?: boolean | undefined;
  editStatus?: 'saving' | 'saved' | undefined;
  editError?: string | undefined;
  /** This cell shows the fill handle. */
  fillCorner?: boolean | undefined;
  /** A fill drag would write into this cell. */
  fillPreview?: boolean | undefined;
}>();

const ui = useGridUi();
const edit = ui.grid.editing as EditingInternal<RowData>;
const column = computed(() => props.cell.column);
const info = computed(() => ui.grid.getColumnInfo(column.value.id));
const hasRenderer = computed(
  () => isSystemColumn(column.value.id) || (info.value?.def as { cell?: unknown } | undefined)?.cell !== undefined,
);
const value = computed(() => props.cell.getValue());
const editor = computed(() => (props.editable ? edit.editorOf(column.value.id) : undefined));
const checkbox = computed(() => editor.value === 'checkbox' && !hasRenderer.value);
const formatted = computed(() => formatValue(value.value, props.cell.row.original, column.value.columnDef.meta, ui.grid.locale.code));

const onMouseDown = (e: MouseEvent) => {
  if (props.editing) return;
  if (e.button !== 0 || isSystemColumn(column.value.id)) return;
  props.cell.getSelectionStartHandler()(e);
};
const onDoubleClick = () => {
  if (!props.editable || checkbox.value || props.editing) return;
  // A checkbox column with its own cell renderer has no checkbox to click: double-click toggles it.
  if (editor.value === 'checkbox' && edit.mode === 'cell') edit.toggle(props.cell.row.id, column.value.id);
  else edit.start(props.cell.row.id, column.value.id);
};
const onMouseEnter = (e: MouseEvent) => {
  if (ui.fill.dragging) ui.fill.over(props.cell.row.id, column.value.id);
  else if (ui.grid.table._isSelectingCells) props.cell.getSelectionExtendHandler()(e);
};
const onContextMenu = (e: MouseEvent) => {
  const params = { row: props.cell.row, columnId: column.value.id, value: value.value, event: e };
  if (ui.props.onCellContextMenu) {
    e.preventDefault();
    ui.props.onCellContextMenu(params);
  }
  if (ui.props.cellContextMenu && !isSystemColumn(column.value.id)) {
    e.preventDefault();
    // Outside the selected range, the menu is about this cell: make it the focused one.
    if (!props.selected) ui.grid.table.setFocusedCell(props.cell.row.id, column.value.id);
    ui.openCellMenu({ rowId: props.cell.row.id, columnId: column.value.id, anchor: e.currentTarget as HTMLElement });
  }
};
const onRenderError = (error: unknown) => ui.emit('render-error', error, { rowId: props.cell.row.id, columnId: column.value.id });
</script>

<template>
  <div
    role="gridcell"
    :aria-colindex="colIndex"
    :aria-selected="selected || undefined"
    :data-col-id="column.id"
    :data-range="selected || undefined"
    :data-focused="focused || undefined"
    :data-edge-top="edges?.top || undefined"
    :data-edge-bottom="edges?.bottom || undefined"
    :data-edge-start="edges?.left || undefined"
    :data-edge-end="edges?.right || undefined"
    :tabindex="focused ? 0 : -1"
    :data-editing="(editing && editor !== 'checkbox') || undefined"
    :data-edit-status="editStatus === 'saving' ? 'saving' : undefined"
    :data-edit-error="editError ? true : undefined"
    :data-fill="fillPreview || undefined"
    :data-bg="bg ? true : undefined"
    :aria-busy="editStatus === 'saving' || undefined"
    :aria-invalid="editError && !editing ? true : undefined"
    :class="`dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[align]}${fillCorner ? ' relative' : ''} ${ui.classNames.cell ?? ''}`"
    :style="{ width: `${width}px`, minHeight: rowHeight === undefined ? undefined : `${rowHeight}px`, ...(bg ? { '--dg-cell-bg': bg } : {}) }"
    @mousedown="onMouseDown"
    @dblclick="onDoubleClick"
    @mouseenter="onMouseEnter"
    @click="ui.emit('cell-click', { row: cell.row, columnId: column.id, value, event: $event })"
    @contextmenu="onContextMenu"
  >
    <CellEditor
      v-if="editing && editor && editor !== 'checkbox'"
      :row="cell.row"
      :column-id="column.id"
      :meta="info?.meta ?? {}"
      :editor="editor"
      :active="!!editorActive"
    />
    <div v-else :class="`dg-cell-content min-w-0 truncate ${textAlign[align]}`">
      <input
        v-if="checkbox"
        type="checkbox"
        tabindex="-1"
        class="cursor-pointer accent-dg-accent"
        :aria-label="ui.grid.locale.editCell(ui.grid.getLabel(column.id))"
        :checked="!!(editing ? edit.getDraft(cell.row.id, column.id) : value)"
        @change="edit.toggle(cell.row.id, column.id)"
        @mousedown.stop
      />
      <CellErrorBoundary v-else-if="hasRenderer" :reset-key="value" @error="onRenderError">
        <FlexRender :cell="cell" />
        <template #fallback>
          <span class="text-dg-danger" role="img" :aria-label="ui.grid.locale.renderError" :title="ui.grid.locale.renderError">
            ⚠ {{ ui.grid.locale.renderError }}
          </span>
        </template>
      </CellErrorBoundary>
      <template v-else>{{ formatted }}</template>
    </div>
    <!-- Mouse only: the keyboard fills with Mod+D. -->
    <span
      v-if="fillCorner"
      aria-hidden="true"
      data-dg-fill-handle=""
      :class="`dg-fill-handle absolute end-0 bottom-0 z-10 size-[7px] cursor-crosshair border border-dg-bg bg-dg-accent ${ui.classNames.fillHandle ?? ''}`"
      @mousedown="ui.fill.start"
    />
    <span v-if="editError && !editing" class="ms-1 shrink-0 text-dg-danger" role="img" :aria-label="editError" :title="editError">⚠</span>
  </div>
</template>

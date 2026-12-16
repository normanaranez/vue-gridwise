<script setup lang="ts">
import type { RowData } from '@tanstack/vue-table';
import type { GridColumn, GridRow } from '../../types';
import { useGridUi } from '../GridContext';
import type { EditingInternal } from '../../features/editing/useCellEditing';
import Cell from './Cell.vue';
import { cellBgColor } from '../../core/format';

/** One pin region's cells of a row (React's `RegionCells`, in `Row.tsx`). */
defineProps<{ row: GridRow<RowData>; columns: GridColumn<RowData>[] }>();
const ui = useGridUi();
const edit = ui.grid.editing as EditingInternal<RowData>;
</script>

<template>
  <template v-for="column in columns" :key="column.id">
    <Cell
      v-if="row.getAllCellsByColumnId()[column.id]"
      :cell="row.getAllCellsByColumnId()[column.id]!"
      :align="ui.grid.actions.getAlign(column.id).align"
      :col-index="ui.layout.ariaColIndex.get(column.id)"
      :selected="row.getAllCellsByColumnId()[column.id]!.getIsSelected()"
      :focused="row.getAllCellsByColumnId()[column.id]!.getIsFocused()"
      :edges="row.getAllCellsByColumnId()[column.id]!.getIsSelected() ? row.getAllCellsByColumnId()[column.id]!.getSelectionEdges() : null"
      :row-height="ui.dynamicRowHeight ? ui.rowHeight : undefined"
      :width="column.getSize()"
      :bg="cellBgColor(row.getAllCellsByColumnId()[column.id]!.getValue(), row.original, column.columnDef.meta)"
      :fill-corner="ui.fill.corner?.rowId === row.id && ui.fill.corner.columnId === column.id"
      :fill-preview="ui.fill.dragging && ui.fill.isPreview(row.id, column.id)"
      :editable="edit.hasEditableColumns ? edit.isEditable(row, column.id) : undefined"
      :editing="edit.hasEditableColumns ? edit.hasDraft(row.id, column.id) : undefined"
      :editor-active="edit.hasEditableColumns ? edit.active?.rowId === row.id && edit.active.columnId === column.id : undefined"
      :edit-status="edit.hasEditableColumns ? edit.getStatus(row.id, column.id) : undefined"
      :edit-error="edit.hasEditableColumns ? edit.getError(row.id, column.id) : undefined"
    />
  </template>
</template>

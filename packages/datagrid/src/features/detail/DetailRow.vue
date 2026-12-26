<script setup lang="ts">
import { computed, type FunctionalComponent } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { GridRow } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { pageOffset } from '../../components/Body/Row.vue';
import CellErrorBoundary from '../../components/Body/CellErrorBoundary.vue';
import { isSystemColumn } from '../../core/columns';

/**
 * Detail panel under an expanded row. It stays pinned to the visible width of
 * the grid while the row scrolls horizontally, and its height is measured.
 */
const props = defineProps<{ row: GridRow<RowData>; index: number }>();
const ui = useGridUi();
// A component of its own, so CellErrorBoundary catches what the slot or `renderDetail` throws while rendering.
// The row goes in as a prop: a functional component without props wouldn't re-render when the row changes.
const DetailContent: FunctionalComponent<{ row: GridRow<RowData> }> = (p) =>
  ui.slots.detail ? ui.slots.detail({ row: p.row }) : (ui.props.renderDetail?.(p.row) as ReturnType<FunctionalComponent>);
DetailContent.props = ['row'];
const height = computed(() => {
  const h = ui.props.detailHeight ?? 'auto';
  return h === 'auto' ? undefined : typeof h === 'number' ? `${h}px` : h;
});
// The number a screen reader announces for the row itself (Row's aria-rowindex).
const rowNumber = computed(() => ui.headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(ui.grid) + props.index + 1);

const onKeyDown = (e: KeyboardEvent) => {
  // No stopPropagation here: hotkeys listen on the document, so stopping the key would also silence a
  // nested grid's shortcuts. The grid ignores panel keys itself (useGridHotkeys `run`, isGridTarget).
  // Escape goes back to the row, unless something in the panel used it (a menu, a nested editor).
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  const panel = e.currentTarget as HTMLElement;
  // A popup teleported elsewhere (date picker, dropdown) never reaches here; one inside the panel that is open
  // (a combobox or menu button) owns its Escape, which closes it.
  const target = e.target as Element;
  if (!panel.contains(target)) return;
  const open = target.closest('[aria-expanded="true"]');
  if (open && panel.contains(open)) return;
  e.preventDefault();
  const row = props.row;
  const focused = ui.grid.table.getFocusedCell();
  const columnId =
    focused?.row.id === row.id ? focused.column.id : row.getVisibleCells().find((c) => !isSystemColumn(c.column.id))?.column.id;
  if (columnId) ui.focusCell(row.id, columnId);
};
</script>

<template>
  <!-- A row may only contain cells: the panel sits in one cell spanning the row, pinned to the visible width. -->
  <div
    v-if="ui.slots.detail || ui.props.renderDetail"
    role="gridcell"
    :aria-colspan="row.getVisibleCells().length"
    data-dg-detail=""
    class="sticky start-0"
    :style="{ width: ui.scrollRef.value?.clientWidth === undefined ? undefined : `${ui.scrollRef.value.clientWidth}px` }"
  >
    <div
      role="region"
      :aria-label="ui.grid.locale.detailPanel(rowNumber)"
      class="overflow-auto border-b border-dg-border bg-dg-bg p-3"
      :style="{ height }"
      @click.stop
      @mousedown.stop
      @dblclick.stop
      @keydown="onKeyDown"
    >
      <CellErrorBoundary :reset-key="row.id">
        <DetailContent :row="row" />
        <template #fallback>
          <span class="text-dg-danger">{{ ui.grid.locale.renderError }}</span>
        </template>
      </CellErrorBoundary>
    </div>
  </div>
</template>

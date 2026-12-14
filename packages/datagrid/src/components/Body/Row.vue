<script lang="ts">
import { defineComponent, h } from 'vue';
import { useGridUi } from '../GridContext';

/** Rows before the current page, so `aria-rowindex` is a row's place in the whole list. */
export function pageOffset(grid: { pagination: { pageIndex: number; pageSize: number } | null }): number {
  return grid.pagination ? grid.pagination.pageIndex * grid.pagination.pageSize : 0;
}

export const SkeletonRow = defineComponent({
  name: 'SkeletonRow',
  props: { start: { type: Number, required: true }, index: { type: Number, required: true } },
  setup(props) {
    const ui = useGridUi();
    return () =>
      h(
        'div',
        {
          role: 'row',
          'aria-rowindex': ui.headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(ui.grid) + props.index + 1,
          'aria-busy': 'true',
          class: 'absolute start-0 top-0 flex items-center border-b border-dg-border',
          style: { transform: `translateY(${props.start}px)`, width: `${ui.layout.totalWidth}px`, height: `${ui.rowHeight}px` },
        },
        ui.layout.displayColumns.slice(0, 12).map((c) =>
          h('div', { key: c.id, class: 'dg-cell shrink-0', style: { width: `${c.getSize()}px` } }, [h('div', { class: 'dg-skeleton h-3 w-3/4 rounded' })]),
        ),
      );
  },
});
</script>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { GridRow } from '../../types';
import type { EditingInternal } from '../../features/editing/useCellEditing';
import RegionCells from './RegionCells.vue';

const props = defineProps<{
  row: GridRow<RowData>;
  index: number;
  start: number;
  selected: boolean;
  /** The row has content under its cells (master-detail): it is measured. */
  hasDetail?: boolean;
}>();
defineSlots<{
  /** Replaces the cells (group rows). */
  default?(): unknown;
  /** Extra content rendered under the cells (master-detail). */
  detail?(): unknown;
}>();

const ui = useGridUi();
const edit = ui.grid.editing as EditingInternal<RowData>;

const onClick = (e: MouseEvent) => {
  const mode = ui.props.selectionMode;
  if (mode && mode !== 'none' && !ui.props.checkboxSelection) {
    ui.grid.selection.handleRowClick(props.row.id, props.index, e);
  }
  ui.emit('row-click', props.row, e);
};
const measure = (el: Element | ComponentPublicInstance | null) => ui.rowVirtualizer.measureElement(el as HTMLDivElement | null);
</script>

<template>
  <div
    role="row"
    :aria-rowindex="ui.headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(ui.grid) + index + 1"
    :aria-level="ui.grid.tree || ui.grid.grouped ? row.depth + 1 : undefined"
    :aria-selected="ui.props.selectionMode && ui.props.selectionMode !== 'none' ? selected : undefined"
    :aria-expanded="(ui.grid.tree || ui.grid.grouped) && row.getCanExpand() ? row.getIsExpanded() : undefined"
    :aria-busy="edit.isRowSaving(row.id) || undefined"
    :data-index="index"
    :data-row-id="row.id"
    :data-dragging="ui.rowDrag.state?.rowId === row.id || undefined"
    :data-drop="ui.rowDrag.state?.target?.rowId === row.id ? ui.rowDrag.state.target.position : undefined"
    :ref="ui.dynamicRowHeight || hasDetail ? measure : undefined"
    :class="`dg-row absolute start-0 top-0 flex flex-col ${ui.classNames.row ?? ''}`"
    :style="{
      // The editing row stays above its neighbours, so an error message under a cell isn't covered.
      zIndex: ui.grid.editing.active?.rowId === row.id ? 30 : undefined,
      transform: `translateY(${start}px)`,
      width: `${ui.layout.totalWidth}px`,
      height: ui.dynamicRowHeight || hasDetail ? undefined : `${ui.rowHeight}px`,
    }"
    @click="onClick"
    @dblclick="ui.emit('row-double-click', row, $event)"
  >
    <div class="flex" :style="{ minHeight: `${ui.rowHeight}px`, height: ui.dynamicRowHeight ? undefined : `${ui.rowHeight}px` }">
      <slot>
        <div v-if="ui.layout.start.length" class="dg-pinned-start sticky start-0 z-10 flex bg-dg-bg" :style="{ width: `${ui.layout.startWidth}px` }">
          <RegionCells :row="row" :columns="ui.layout.start" />
        </div>
        <div class="flex bg-dg-bg" :style="{ width: `${ui.layout.centerWidth}px` }">
          <div aria-hidden="true" class="shrink-0" :style="{ width: `${ui.layout.centerOffset}px` }" />
          <RegionCells :row="row" :columns="ui.layout.visibleCenter" />
        </div>
        <div v-if="ui.layout.end.length" class="dg-pinned-end sticky end-0 z-10 flex bg-dg-bg" :style="{ width: `${ui.layout.endWidth}px` }">
          <RegionCells :row="row" :columns="ui.layout.end" />
        </div>
      </slot>
    </div>
    <slot name="detail" />
  </div>
</template>

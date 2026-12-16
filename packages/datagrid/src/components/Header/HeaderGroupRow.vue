<script lang="ts">
import type { RowData } from '@tanstack/vue-table';
import type { GridHeader } from '../../types';

/** Center headers that overlap the rendered column window, plus the leading spacer width. */
export function windowHeaders<TData extends RowData>(
  headers: GridHeader<TData>[],
  range: [number, number],
): { offset: number; headers: GridHeader<TData>[] } {
  let x = 0;
  let offset = -1;
  const out: GridHeader<TData>[] = [];
  for (const h of headers) {
    const w = h.getSize();
    if (x + w > range[0] && x < range[1]) {
      if (offset < 0) offset = x;
      out.push(h);
    }
    x += w;
  }
  return { offset: Math.max(0, offset), headers: out };
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import type { HeaderGroup } from '@tanstack/vue-table';
import type { GridFeatures } from '../../core/features';
import { useGridUi } from '../GridContext';
import HeaderCell, { PlaceholderHeaderCell } from './HeaderCell.vue';

type Group = HeaderGroup<GridFeatures, RowData>;

const props = defineProps<{
  level: number;
  start: Group | undefined;
  center: Group | undefined;
  end: Group | undefined;
}>();

const ui = useGridUi();

interface Cell {
  header: GridHeader<RowData>;
  parentId: string | null;
}

/**
 * One region's headers with their sibling group: a run of same-parent headers can only be reordered among
 * themselves.
 */
function regionCells(headers: GridHeader<RowData>[]): Cell[] {
  return headers.map((h) => {
    if (h.isPlaceholder) return { header: h, parentId: null };
    const node = ui.grid.columnIndex.get(h.column.id);
    return { header: h, parentId: node?.parentId ?? null };
  });
}

const win = computed(() => windowHeaders(props.center?.headers ?? [], ui.layout.centerRange));
const startCells = computed(() => regionCells(props.start?.headers ?? []));
const centerCells = computed(() => regionCells(win.value.headers));
const endCells = computed(() => regionCells(props.end?.headers ?? []));
// A leaf column shallower than this row has empty placeholders above it: span them, so its label is centred.
const rowSpan = (h: GridHeader<RowData>) => (h.subHeaders.length ? 1 : props.level - h.column.depth + 1);
const colIndex = (h: GridHeader<RowData>) => ui.layout.ariaColIndex.get(h.getLeafHeaders()[0]?.column.id ?? h.column.id);
</script>

<template>
  <div role="row" :aria-rowindex="level + 1" class="flex" :style="{ height: `${ui.headerHeight}px`, width: `${ui.layout.totalWidth}px` }">
    <div v-if="ui.layout.start.length" class="dg-pinned-start sticky start-0 z-20 flex bg-dg-header" :style="{ width: `${ui.layout.startWidth}px` }">
      <template v-for="c in startCells" :key="c.header.id">
        <PlaceholderHeaderCell v-if="c.header.isPlaceholder" :width="c.header.getSize()" />
        <HeaderCell v-else :header="c.header" :row-span="rowSpan(c.header)" :col-index="colIndex(c.header)" :drag-disabled="!ui.grid.actions.canMoveColumn(c.header.column.id)" :parent-id="c.parentId" />
      </template>
    </div>
    <div class="flex" :style="{ width: `${ui.layout.centerWidth}px` }">
      <div aria-hidden="true" class="shrink-0" :style="{ width: `${win.offset}px` }" />
      <template v-for="c in centerCells" :key="c.header.id">
        <PlaceholderHeaderCell v-if="c.header.isPlaceholder" :width="c.header.getSize()" />
        <HeaderCell v-else :header="c.header" :row-span="rowSpan(c.header)" :col-index="colIndex(c.header)" :drag-disabled="!ui.grid.actions.canMoveColumn(c.header.column.id)" :parent-id="c.parentId" />
      </template>
    </div>
    <div v-if="ui.layout.end.length" class="dg-pinned-end sticky end-0 z-20 flex bg-dg-header" :style="{ width: `${ui.layout.endWidth}px` }">
      <template v-for="c in endCells" :key="c.header.id">
        <PlaceholderHeaderCell v-if="c.header.isPlaceholder" :width="c.header.getSize()" />
        <HeaderCell v-else :header="c.header" :row-span="rowSpan(c.header)" :col-index="colIndex(c.header)" :drag-disabled="!ui.grid.actions.canMoveColumn(c.header.column.id)" :parent-id="c.parentId" />
      </template>
    </div>
    <slot />
  </div>
</template>

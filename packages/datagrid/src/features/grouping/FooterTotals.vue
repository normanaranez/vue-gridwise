<script setup lang="ts">
import { computed } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { GridColumn } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { formatValue } from '../../core/format';
import { getAggregatedValue, leafRowsOf } from './useRowGrouping';
import { combineAggregates } from './serverGroups';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;

/** Pinned footer with `meta.aggregation` totals over every loaded (filtered) row. */
const ui = useGridUi();
const leaves = computed(() => ui.grid.rows.flatMap(leafRowsOf));
const first = computed(() => ui.layout.displayColumns.find((c) => !c.id.startsWith('__'))?.id);
const content = (c: GridColumn<RowData>) => {
  const { grid } = ui;
  const agg = c.columnDef.meta?.aggregation;
  if (c.id === first.value && !agg) return grid.locale.total;
  if (!agg) return '';
  return formatValue(
    grid.serverGroups ? combineAggregates(agg, grid.serverGroups.topGroups, c.id) : getAggregatedValue(leaves.value, c),
    undefined,
    c.columnDef.meta,
    grid.locale.code,
  );
};
const cellClass = (c: GridColumn<RowData>) =>
  `dg-cell flex shrink-0 items-center border-e border-dg-border font-semibold ${justify[ui.grid.actions.getAlign(c.id).align]}`;
</script>

<template>
  <div role="rowgroup" data-dg-sticky="bottom" class="sticky bottom-0 z-20 border-t-2 border-dg-border bg-dg-header" :style="{ width: `${ui.layout.totalWidth}px` }">
    <div role="row" class="flex">
      <div v-if="ui.layout.start.length" class="dg-pinned-start sticky start-0 z-10 flex bg-dg-header" :style="{ width: `${ui.layout.startWidth}px` }">
        <div v-for="c in ui.layout.start" :key="c.id" role="gridcell" :class="cellClass(c)" :style="{ width: `${c.getSize()}px`, height: `${ui.rowHeight}px` }">
          {{ content(c) }}
        </div>
      </div>
      <div class="flex" :style="{ width: `${ui.layout.centerWidth}px` }">
        <div aria-hidden="true" class="shrink-0" :style="{ width: `${ui.layout.centerOffset}px` }" />
        <div v-for="c in ui.layout.visibleCenter" :key="c.id" role="gridcell" :class="cellClass(c)" :style="{ width: `${c.getSize()}px`, height: `${ui.rowHeight}px` }">
          {{ content(c) }}
        </div>
      </div>
      <div v-if="ui.layout.end.length" class="dg-pinned-end sticky end-0 z-10 flex bg-dg-header" :style="{ width: `${ui.layout.endWidth}px` }">
        <div v-for="c in ui.layout.end" :key="c.id" role="gridcell" :class="cellClass(c)" :style="{ width: `${c.getSize()}px`, height: `${ui.rowHeight}px` }">
          {{ content(c) }}
        </div>
      </div>
    </div>
  </div>
</template>

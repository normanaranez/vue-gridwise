<script setup lang="ts">
import { computed } from 'vue';
import { useGridUi } from '../GridContext';
import HeaderGroupRow from './HeaderGroupRow.vue';
import FilterRow from './FilterRow.vue';

/**
 * Sticky header: grouped header rows and the optional floating filter row.
 * The drag & drop context is provided by `DataGrid` so headers can also be
 * dropped on the group panel.
 */
const ui = useGridUi();
const groups = computed(() => {
  const table = ui.grid.table;
  const start = table.getStartHeaderGroups();
  const center = table.getCenterHeaderGroups();
  const end = table.getEndHeaderGroups();
  return { start, center, end, levels: Math.max(start.length, center.length, end.length) };
});
</script>

<template>
  <div role="rowgroup" data-dg-sticky="top" :class="`sticky top-0 z-30 bg-dg-header ${ui.classNames.header ?? ''}`" :style="{ width: `${ui.layout.totalWidth}px` }">
    <HeaderGroupRow
      v-for="level in groups.levels"
      :key="level - 1"
      :level="level - 1"
      :start="groups.start[level - 1]"
      :center="groups.center[level - 1]"
      :end="groups.end[level - 1]"
    />
    <FilterRow v-if="ui.floatingFilters" />
  </div>
</template>

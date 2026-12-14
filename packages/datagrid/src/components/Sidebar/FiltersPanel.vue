<script setup lang="ts">
import { computed } from 'vue';
import { useGridUi } from '../GridContext';
import ColumnFilter from '../../features/filter/ColumnFilter.vue';
import { isSystemColumn } from '../../core/columns';

/** Every filterable column with its filter editor. */
const ui = useGridUi();
const columns = computed(() => ui.grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id) && c.getCanFilter()));
</script>

<template>
  <p v-if="columns.length === 0" class="p-2 text-dg-muted">{{ ui.grid.locale.noFilterableColumns }}</p>
  <div v-else class="flex flex-col">
    <details v-for="c in columns" :key="c.id" class="border-b border-dg-border" :open="c.getIsFiltered()">
      <summary class="cursor-pointer px-2 py-1.5 font-medium">
        {{ ui.grid.getLabel(c.id) }}
        <span v-if="c.getIsFiltered()" class="ms-1.5 inline-block size-2 rounded-full bg-dg-accent" :aria-label="ui.grid.locale.activeFilters" />
      </summary>
      <ColumnFilter :column="c" />
    </details>
  </div>
</template>

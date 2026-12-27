<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { useGridUi } from '../GridContext';
import ColumnFilter from '../../features/filter/ColumnFilter.vue';
import { isSystemColumn } from '../../core/columns';

/** Every filterable column with its filter editor. */
const ui = useGridUi();
const columns = computed(() => ui.grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id) && c.getCanFilter()));

// A section opens when its column gets a filter; after that only the user closes it, so emptying a value doesn't.
const open = reactive(new Set<string>());
const filtered = computed(() => columns.value.filter((c) => c.getIsFiltered()).map((c) => c.id));
watch(
  filtered,
  (now, before) => {
    for (const id of now) if (!before?.includes(id)) open.add(id);
  },
  { immediate: true },
);
const onToggle = (id: string, e: Event) => {
  if ((e.currentTarget as HTMLDetailsElement).open) open.add(id);
  else open.delete(id);
};
</script>

<template>
  <p v-if="columns.length === 0" class="p-2 text-dg-muted">{{ ui.grid.locale.noFilterableColumns }}</p>
  <div v-else class="flex flex-col">
    <details v-for="c in columns" :key="c.id" class="border-b border-dg-border" :open="open.has(c.id)" @toggle="onToggle(c.id, $event)">
      <summary class="cursor-pointer px-2 py-1.5 font-medium">
        {{ ui.grid.getLabel(c.id) }}
        <span v-if="c.getIsFiltered()" class="ms-1.5 inline-block size-2 rounded-full bg-dg-accent" :aria-label="ui.grid.locale.activeFilters" />
      </summary>
      <ColumnFilter :column="c" :active="open.has(c.id)" />
    </details>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { DataGrid, type DataGridRef, type SidebarTab } from '@gridwise/vue';
import { personColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(300);
const btn = 'rounded-md border border-zinc-300 px-2.5 py-1 text-sm hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800';
const panels: { tab: SidebarTab; label: string }[] = [
  { tab: 'columns', label: 'Columns' },
  { tab: 'filters', label: 'Filters' },
  { tab: 'views', label: 'Views' },
];

// The grid shows no toolbar and no sidebar buttons: every control here is the app's own, calling the grid's ref.
const grid = ref<DataGridRef<Person> | null>(null);
// The ref's state is reactive, so the controls follow the grid without copying anything.
const canUndo = computed(() => grid.value?.canUndo() ?? false);
const canRedo = computed(() => grid.value?.canRedo() ?? false);
const views = computed(() => grid.value?.views.state.views ?? []);
const activeViewId = computed(() => grid.value?.views.activeView?.id ?? '');

const chooseView = (e: Event) => {
  const id = (e.target as HTMLSelectElement).value;
  if (id) grid.value?.views.apply(id);
  else grid.value?.views.clearActive();
};
</script>

<template>
  <div>
    <div class="mb-2 flex flex-wrap items-center gap-2">
      <input
        type="search"
        aria-label="Search people"
        placeholder="Search people…"
        class="w-48 rounded-md border border-zinc-300 bg-transparent px-2.5 py-1 text-sm dark:border-zinc-700"
        @input="grid?.setSearch(($event.target as HTMLInputElement).value)"
      />
      <button v-for="p in panels" :key="p.tab" type="button" :class="btn" @click="grid?.openSidebar(p.tab)">{{ p.label }}</button>
      <button type="button" :class="btn" :disabled="!canUndo" @click="grid?.undo()">Undo</button>
      <button type="button" :class="btn" :disabled="!canRedo" @click="grid?.redo()">Redo</button>
      <select aria-label="Saved view" class="rounded-md border border-zinc-300 bg-transparent px-2 py-1 text-sm dark:border-zinc-700" :value="activeViewId" @change="chooseView">
        <option value="">No view</option>
        <option v-for="v in views" :key="v.id" :value="v.id">{{ v.name }}</option>
      </select>
      <button type="button" :class="btn" @click="grid?.views.saveAsNew(`View ${views.length + 1}`)">Save view</button>
      <button type="button" :class="btn" @click="grid?.exportData({ format: 'csv' })">Export CSV</button>
      <button type="button" :class="btn" @click="grid?.openShortcuts()">Shortcuts</button>
    </div>
    <DataGrid
      ref="grid"
      :columns="personColumns"
      :data="data"
      :get-row-id="(r) => r.id"
      :height="400"
      :show-toolbar="false"
      :sidebar="{ buttons: false, tabs: ['columns', 'filters', 'views'] }"
    />
  </div>
</template>

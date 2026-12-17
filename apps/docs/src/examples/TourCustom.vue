<script setup lang="ts">
import { computed, ref } from 'vue';
import { DataGrid, type DataGridRef, type Density, type GridColumnDef, type SidebarTab } from '@gridwise/vue';
import { currency, people, type Person } from './mockApi';

const usd = currency();
const data = people(500);

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department', size: 150, meta: { filterType: 'set' } },
  { accessorKey: 'title', header: 'Title', size: 180 },
  { accessorKey: 'salary', header: 'Salary', size: 130, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
  { accessorKey: 'status', header: 'Status', size: 120, meta: { filterType: 'set' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

const panels: { tab: SidebarTab; label: string }[] = [
  { tab: 'columns', label: 'Columns' },
  { tab: 'filters', label: 'Filters' },
  { tab: 'views', label: 'Views' },
];
const densities: Density[] = ['compact', 'standard', 'comfortable'];

const field = 'h-8 rounded-md border border-line bg-transparent px-2.5 text-sm text-heading';
const button = 'h-8 rounded-md px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-gw-blue-600/10 hover:text-heading disabled:pointer-events-none disabled:opacity-40';
const pressed = `${button} bg-gw-blue-600 text-white hover:bg-gw-blue-600 hover:text-white`;
const group = 'flex items-center gap-0.5 rounded-md border border-line p-0.5';
const divider = 'hidden h-6 w-px bg-line sm:block';

// The grid's own toolbar and sidebar buttons are hidden: everything above the grid is the app's own design,
// and each control calls the grid's ref (setSearch, openSidebar, undo, setConfig, exportData, openShortcuts).
const grid = ref<DataGridRef<Person> | null>(null);
// The ref's state is reactive, so the controls follow the grid without copying anything.
const config = computed(() => grid.value?.getConfig());
const canUndo = computed(() => grid.value?.canUndo() ?? false);
const canRedo = computed(() => grid.value?.canRedo() ?? false);
// The panel last opened from here, so its button shows as pressed while the sidebar is open.
const panel = ref<SidebarTab>('columns');
const selected = ref(0);

const isOpen = (tab: SidebarTab) => !!config.value?.sidebarOpen && panel.value === tab;
const togglePanel = (tab: SidebarTab) => {
  if (isOpen(tab)) grid.value?.closeSidebar();
  else grid.value?.openSidebar(tab);
  panel.value = tab;
};
</script>

<template>
  <div>
    <div role="toolbar" aria-label="Employee controls" class="mb-3 flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface p-2">
      <input
        type="search"
        aria-label="Search employees"
        placeholder="Search employees…"
        :class="`${field} w-full sm:w-56`"
        @input="grid?.setSearch(($event.target as HTMLInputElement).value)"
      />
      <span :class="divider" />
      <div :class="group">
        <button v-for="p in panels" :key="p.tab" type="button" :aria-pressed="isOpen(p.tab)" :class="isOpen(p.tab) ? pressed : button" @click="togglePanel(p.tab)">
          {{ p.label }}
        </button>
      </div>
      <div :class="group">
        <button type="button" :class="button" :disabled="!canUndo" @click="grid?.undo()">Undo</button>
        <button type="button" :class="button" :disabled="!canRedo" @click="grid?.redo()">Redo</button>
      </div>
      <select
        aria-label="Row density"
        :class="field"
        :value="config?.density ?? 'standard'"
        @change="grid?.setConfig({ density: ($event.target as HTMLSelectElement).value as Density })"
      >
        <option v-for="d in densities" :key="d" :value="d">{{ d[0]!.toUpperCase() + d.slice(1) }}</option>
      </select>
      <div class="ml-auto flex items-center gap-2">
        <span aria-live="polite" class="text-xs text-fg-muted">{{ selected ? `${selected} selected` : '' }}</span>
        <button type="button" :class="button" @click="grid?.exportData({ format: 'csv', fileName: 'employees' })">Export CSV</button>
        <button type="button" :class="button" @click="grid?.openShortcuts()">Shortcuts</button>
      </div>
    </div>
    <DataGrid
      ref="grid"
      aria-label="Employees"
      :columns="columns"
      :data="data"
      :get-row-id="(r) => r.id"
      :height="520"
      :show-toolbar="false"
      :sidebar="{ buttons: false, tabs: ['columns', 'filters', 'views'] }"
      selection-mode="multiple"
      checkbox-selection
      floating-filters
      @selection-change="(_state, rows) => (selected = rows.length)"
    />
  </div>
</template>

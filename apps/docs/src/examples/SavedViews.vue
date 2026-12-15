<script setup lang="ts">
import { DataGrid, type GridView } from '@gridwise/vue';
import { allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(500);

const columnOrder = personColumns.map((c) => ('accessorKey' in c ? String(c.accessorKey) : String(c.id)));
const base = {
  version: 1,
  columnOrder,
  columnSizing: {},
  columnVisibility: {},
  columnPinning: { left: [], right: [] },
  sorting: [],
  columnFilters: [],
  alignment: {},
};

// Built-in views are read-only; users can save their own from the Views tab.
const views: GridView[] = [
  {
    id: 'top-earners',
    name: 'Top earners',
    readOnly: true,
    config: { ...base, sorting: [{ id: 'salary', desc: true }], columnVisibility: { email: false, age: false } },
  },
  {
    id: 'engineering',
    name: 'Engineering',
    readOnly: true,
    config: { ...base, columnFilters: [{ id: 'department', value: { kind: 'set', values: ['Engineering'] } }] },
  },
];
</script>

<template>
  <DataGrid
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="460"
    :views="views"
    storage-key="views-example"
    :toolbar-controls="allToolbarControls"
    :sidebar="{ tabs: ['views', 'columns', 'filters'], defaultTab: 'views' }"
    :initial-config="{ sidebarOpen: true }"
  />
</template>

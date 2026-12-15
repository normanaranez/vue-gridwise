<script setup lang="ts">
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { currency, people, type Person } from './mockApi';

const usd = currency();
const data = people(2000);

// `meta.aggregation` decides what group rows and the footer show for a column.
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', size: 140 },
  { accessorKey: 'lastName', header: 'Last name', size: 140 },
  { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
  { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'age', header: 'Age (avg)', size: 110, meta: { dataType: 'number', aggregation: 'avg', valueFormatter: (v) => Number(v).toFixed(1) } },
  {
    accessorKey: 'salary',
    header: 'Salary (sum)',
    size: 150,
    meta: { dataType: 'number', aggregation: 'sum', valueFormatter: (v) => usd.format(Number(v)) },
  },
];

// Drag a header into the bar above the grid, use a header menu's "Group by this column",
// or open the sidebar's Columns tab. Groups can be ticked to select every row inside them.
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="columns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="480"
    show-group-panel
    show-footer-totals
    selection-mode="multiple"
    checkbox-selection
    :initial-config="{ grouping: ['department'] }"
  />
</template>

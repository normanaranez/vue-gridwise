<script setup lang="ts">
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { currency, fetchPeople, mockFetchGroups, type Person } from './mockApi';

const usd = currency();

// On the server, a group row shows the `aggregates` its `fetchGroups` result carries,
// keyed by column id. Here the "server" sends `salary` (sum) and `age` (avg).
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', size: 140 },
  { accessorKey: 'lastName', header: 'Last name', size: 140 },
  { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
  { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'age', header: 'Age (avg)', size: 110, meta: { dataType: 'number', aggregation: 'avg', valueFormatter: (v) => Number(v).toFixed(1) } },
  {
    accessorKey: 'salary',
    header: 'Salary (sum)',
    size: 150,
    meta: { dataType: 'number', aggregation: 'sum', valueFormatter: (v) => usd.format(Number(v)) },
  },
];

// 100,000 rows that never reach the browser at once: each level of groups is one
// `fetchGroups` request, and a group's rows load through `fetchPage` when it opens.
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="columns"
    :fetch-page="fetchPeople"
    :fetch-groups="mockFetchGroups"
    :get-row-id="(r) => r.id"
    :height="480"
    show-group-panel
    show-footer-totals
    :group-default-expanded="1"
    :initial-config="{ grouping: ['country', 'department'] }"
  />
</template>

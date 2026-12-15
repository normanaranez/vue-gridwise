<script setup lang="ts">
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { people, type Person } from './mockApi';

// Columns and rows are plain constants: the grid copies what it needs and never deep-watches them.
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'email', header: 'Email', size: 260 },
  { accessorKey: 'age', header: 'Age', size: 90, meta: { dataType: 'number' } },
  { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
  { accessorKey: 'city', header: 'City' },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

const data = people(500);
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="columns" :data="data" :get-row-id="(row) => row.id" :height="420" />
</template>

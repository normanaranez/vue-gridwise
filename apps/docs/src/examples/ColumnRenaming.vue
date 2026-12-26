<script setup lang="ts">
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { currency, people, type Person } from './mockApi';

const data = people(200);
const usd = currency();

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'salary', header: 'Salary', meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  // Locked: no "Rename column" in its menu.
  { accessorKey: 'status', header: 'Status', size: 120, meta: { renamable: false } },
];
</script>

<template>
  <DataGrid
    :columns="columns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="400"
    column-renaming
    :initial-config="{ columnLabels: { department: 'Team' } }"
  />
</template>

<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { groupedPersonColumns } from './columns';
import { people } from './mockApi';

const data = people(300);

// Columns with `columns: [...]` become header groups. Drag a child header:
// it only moves among its siblings. Drag a group header: the whole group moves.
</script>

<template>
  <DataGrid :columns="groupedPersonColumns" :data="data" :get-row-id="(r) => r.id" :height="420" aria-label="Employees" />
</template>

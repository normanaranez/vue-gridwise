<script setup lang="ts">
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(300);

// "ID" is locked: it can't be moved and nothing can be dropped before it.
// Keyboard: focus a header, press Space, move with the arrows, Space to drop.
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'id', header: 'ID', size: 90, meta: { lockPosition: true } },
  ...groupedPersonColumns,
];
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="columns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="420"
    @column-order-change="(order, { columnId }) => console.info('moved', columnId, order)"
  />
</template>

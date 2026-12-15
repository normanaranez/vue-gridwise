<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(1000);

// Click a header to sort; Shift+click (or Shift+Enter) adds a secondary sort.
// The small numbers next to the arrows show the sort order.
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="420"
    :initial-config="{ sorting: [{ id: 'department', desc: false }, { id: 'salary', desc: true }] }"
  />
</template>

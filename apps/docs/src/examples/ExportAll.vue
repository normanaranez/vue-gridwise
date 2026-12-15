<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { fetchAllPeople, fetchPeople } from './mockApi';

// With infinite loading only some rows are in memory. "All rows" calls
// `fetchAllForExport`, shows progress and can be cancelled.
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="personColumns"
    :fetch-page="fetchPeople"
    :fetch-all-for-export="fetchAllPeople"
    :get-row-id="(r) => r.id"
    :height="420"
  />
</template>

<script setup lang="ts">
import { DataGrid, localStorageAdapter } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { groupedPersonColumns } from './columns';
import { fetchAllPeople, fetchPeople, getFilterOptions } from './mockApi';

const storage = localStorageAdapter('docs');

// Server data: 100k rows from a paged "server" with infinite scroll. Sorting, filtering,
// set-filter options and "export all" go to the server; the grid loads pages as you scroll.
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    aria-label="Employees"
    :columns="groupedPersonColumns"
    :fetch-page="fetchPeople"
    :fetch-all-for-export="fetchAllPeople"
    :get-filter-options="getFilterOptions"
    :get-row-id="(r) => r.id"
    :height="560"
    selection-mode="multiple"
    checkbox-selection
    cell-selection
    floating-filters
    :storage="storage"
    storage-key="kitchen-sink-server"
    :initial-config="{ columnPinning: { left: ['name'], right: [] } }"
  />
</template>

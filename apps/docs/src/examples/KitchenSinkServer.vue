<script setup lang="ts">
import { DataGrid, localStorageAdapter } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { groupedPersonColumns } from './columns';
import { fetchAllPeople, fetchPeople, getFilterOptions } from './mockApi';

const storage = localStorageAdapter('docs');

// Everything on: 100k rows from a paged "server", grouped headers, pinning,
// floating filters, checkbox selection, cell ranges, sidebar and persistence.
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
    storage-key="kitchen-sink"
    :initial-config="{ columnPinning: { left: ['name'], right: [] } }"
  />
</template>

<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { fetchPeople, getFilterOptions } from './mockApi';

// With `fetchPage`, filtering and sorting are manual: the grid sends them to the
// server. Set filters load their options from the server too.
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="personColumns"
    :fetch-page="fetchPeople"
    :get-filter-options="getFilterOptions"
    :get-row-id="(r) => r.id"
    :height="460"
    floating-filters
  />
</template>

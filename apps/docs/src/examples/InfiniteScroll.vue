<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { fetchPeople } from './mockApi';
</script>

<!--
  `fetchPage` receives the cursor, page size, sorting, filters and an AbortSignal.
  Sorting and filtering are sent to the "server"; the grid refetches from page 1.
-->
<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="personColumns" :fetch-page="fetchPeople" :page-size="100" :load-more-threshold="20" :get-row-id="(r) => r.id" :height="460" />
</template>

<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { useGridInfiniteQuery } from '@gridwise/vue/vue-query';
import { personColumns } from './columns';
import { fetchPeople } from './mockApi';

// With Vue Query the pages live in the query cache: leave the page and come
// back, and the rows are still there.
const { dataSource, gridProps } = useGridInfiniteQuery({
  queryKey: ['people'],
  fetchPage: fetchPeople,
  pageSize: 100,
  staleTime: 60_000,
});
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="personColumns" :data-source="dataSource" v-bind="gridProps" :get-row-id="(r) => r.id" :height="460" />
</template>

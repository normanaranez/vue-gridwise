<script setup lang="ts">
import { DataGrid, type FetchPageParams } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { fetchPeople } from './mockApi';

// An offset-based API: turn the page number into an offset, so "Last page" can jump straight there.
// `totalCount` in the response gives the pager its "Page 3 of 12".
const fetchByPage = (params: FetchPageParams) => fetchPeople({ ...params, pageParam: params.pageIndex * params.pageSize });
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="personColumns" :fetch-page="fetchByPage" :get-row-id="(r) => r.id" :height="460" pagination :page-size="50" />
</template>

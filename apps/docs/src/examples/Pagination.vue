<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(500);
</script>

<!-- Client data, one page at a time. The pager offers 10, 25, 50 or 100 rows per page. -->
<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="personColumns" :data="data" :get-row-id="(r) => r.id" :height="460" pagination />
</template>

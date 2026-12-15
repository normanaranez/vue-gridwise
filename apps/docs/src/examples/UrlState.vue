<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { DataGrid, type GridConfig } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(500);

function parse<T>(raw: unknown, fallback: T): T {
  try {
    return typeof raw === 'string' && raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

// Recipe: keep sorting and filters in the URL so a link reproduces the view.
// The grid validates whatever it is given, so a hand-edited URL can't break it.
const route = useRoute();
const router = useRouter();
// Read the URL once, on setup.
const initialConfig: Partial<GridConfig> = {
  sorting: parse<GridConfig['sorting']>(route.query.sort, []),
  columnFilters: parse<GridConfig['columnFilters']>(route.query.filters, []),
};
const onConfigChange = (config: GridConfig) =>
  void router.replace({
    query: { ...route.query, sort: JSON.stringify(config.sorting), filters: JSON.stringify(config.columnFilters) },
    hash: route.hash,
  });
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="400"
    :initial-config="initialConfig"
    @config-change="onConfigChange"
  />
</template>

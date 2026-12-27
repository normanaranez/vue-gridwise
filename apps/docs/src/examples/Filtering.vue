<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(2000);

// Text, number, date and set filters are picked from `meta.filterType`
// or `meta.dataType`. Floating filters add a quick-filter row under the headers,
// and `:filter-conditions="2"` lets a column filter by two conditions.
// `:date-filter-presets` chooses the date presets.
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="460"
    floating-filters
    :filter-conditions="2"
    :date-filter-presets="['today', 'last30Days', 'lastMonth', 'thisYear', 'lastYear']"
    :initial-config="{ columnFilters: [{ id: 'age', value: { kind: 'number', op: 'greaterThanOrEqual', value: 40 } }] }"
  />
</template>

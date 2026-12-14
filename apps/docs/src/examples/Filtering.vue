<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(2000);

// Text, number, date and set filters are picked from `meta.filterType`
// or `meta.dataType`. Floating filters add a quick-filter row under the headers.
</script>

<template>
  <DataGrid
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="460"
    floating-filters
    :initial-config="{ columnFilters: [{ id: 'age', value: { kind: 'number', op: 'greaterThanOrEqual', value: 40 } }] }"
  />
</template>

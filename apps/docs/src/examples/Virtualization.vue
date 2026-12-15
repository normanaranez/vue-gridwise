<script setup lang="ts">
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { allPeople, METRIC_COUNT, type Person } from './mockApi';
import { personColumns } from './columns';

// 100,000 rows × 49 columns. Only the visible rows *and* columns are rendered.
const metricColumns: GridColumnDef<Person>[] = Array.from({ length: METRIC_COUNT }, (_, i) => ({
  id: `m${i + 1}`,
  accessorFn: (row: Person) => row[`m${i + 1}`],
  header: `Metric ${i + 1}`,
  size: 110,
  meta: { dataType: 'number' as const },
}));

const columns = [...personColumns, ...metricColumns];
const data = allPeople();
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="columns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="520"
    :initial-config="{ columnPinning: { left: ['firstName'], right: [] } }"
  />
</template>

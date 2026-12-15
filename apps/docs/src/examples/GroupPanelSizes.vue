<script setup lang="ts">
import { ref } from 'vue';
import { DataGrid, type DataGridProps, type GridColumnDef } from '@gridwise/vue';
import { people, type Person } from './mockApi';

const data = people(300);
const select = 'rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900';
type Size = NonNullable<DataGridProps<Person>['groupPanelSize']>;

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', size: 140 },
  { accessorKey: 'lastName', header: 'Last name', size: 140 },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'country', header: 'Country' },
  { accessorKey: 'title', header: 'Title' },
];

const size = ref<Size>('large');
const height = ref(56);
</script>

<!-- `groupPanelSize` scales the chips, the hint and the buttons; `groupPanelHeight` is the bar's minimum height. -->
<template>
  <div>
    <div class="mb-2 flex flex-wrap gap-2">
      <select v-model="size" aria-label="Group panel size" :class="select">
        <option value="small">small</option>
        <option value="medium">medium</option>
        <option value="large">large</option>
      </select>
      <select v-model.number="height" aria-label="Group panel height" :class="select">
        <option :value="40">40px</option>
        <option :value="56">56px</option>
        <option :value="72">72px</option>
      </select>
    </div>
    <DataGrid
      :columns="columns"
      :data="data"
      :get-row-id="(r) => r.id"
      :height="360"
      show-group-panel
      :group-panel-size="size"
      :group-panel-height="height"
      :initial-config="{ grouping: ['department', 'country'] }"
    />
  </div>
</template>

<script setup lang="ts">
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { createFetchPeople, type Person } from './mockApi';

// Half of the requests fail. Failed pages show a retry button; a broken cell
// renderer only breaks its own cell.
const flakyFetch = createFetchPeople({ failureRate: 0.5 });

const columns: GridColumnDef<Person>[] = [
  ...personColumns,
  {
    id: 'fragile',
    header: 'Fragile cell',
    cell: ({ row }) => {
      if (row.original.rating < 2) throw new Error('Cannot render low ratings');
      return `★ ${row.original.rating}`;
    },
  },
];
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="columns"
    :fetch-page="flakyFetch"
    :get-row-id="(r) => r.id"
    :height="420"
    @render-error="(error, info) => console.warn('cell failed', info, error)"
  >
    <template #error="{ error, retry }">
      <div role="alert" class="text-center">
        <p class="mb-2">{{ error instanceof Error ? error.message : 'Something went wrong.' }}</p>
        <button type="button" class="rounded-md border px-3 py-1" @click="retry">Try again</button>
      </div>
    </template>
  </DataGrid>
</template>

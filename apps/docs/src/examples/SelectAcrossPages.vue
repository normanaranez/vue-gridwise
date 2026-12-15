<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid, type SelectionState } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { fetchPeople } from './mockApi';

const selection = shallowRef<SelectionState | null>(null);

// "Select all" on an infinite grid selects every row on the server, not only the
// loaded ones. The selection is stored as "all, except these ids".
</script>

<template>
  <div>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
      :columns="personColumns"
      :fetch-page="fetchPeople"
      :get-row-id="(r) => r.id"
      :height="400"
      selection-mode="multiple"
      checkbox-selection
      @selection-change="(state) => (selection = state)"
    />
    <pre class="mt-2 overflow-x-auto rounded bg-zinc-100 p-2 text-xs dark:bg-zinc-900">{{ JSON.stringify(selection, null, 2) }}</pre>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { DataGrid, type DataGridRef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(300);
const grid = ref<DataGridRef<Person> | null>(null);

// Drag a header's edge to resize. Double-click the edge to fit the content.
// Resizing a group spreads the change over its children.
</script>

<template>
  <div>
    <button
      type="button"
      class="mb-2 rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
      @click="grid?.autosizeColumns()"
    >
      Autosize all columns
    </button>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" ref="grid" :columns="groupedPersonColumns" :data="data" :get-row-id="(r) => r.id" :height="400" />
  </div>
</template>

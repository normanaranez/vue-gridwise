<script setup lang="ts">
import { ref } from 'vue';
import { DataGrid, type DataGridRef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(300);
const grid = ref<DataGridRef<Person> | null>(null);

// Drag a header's edge to resize. Double-click the edge to fit the content.
// "Size columns to fit" stretches or shrinks the columns to the grid's width.
// Resizing a group spreads the change over its children.
</script>

<template>
  <div>
    <div class="mb-2 flex gap-2">
      <button
        type="button"
        class="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
        @click="grid?.autosizeColumns()"
      >
        Autosize all columns
      </button>
      <button
        type="button"
        class="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
        @click="grid?.sizeColumnsToFit()"
      >
        Size columns to fit
      </button>
    </div>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" ref="grid" :columns="groupedPersonColumns" :data="data" :get-row-id="(r) => r.id" :height="400" />
  </div>
</template>

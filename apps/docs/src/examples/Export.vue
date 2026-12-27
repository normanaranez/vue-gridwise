<script setup lang="ts">
import { ref } from 'vue';
import { DataGrid, type DataGridRef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(1000);
const grid = ref<DataGridRef<Person> | null>(null);
const button = 'rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800';

// Exports use the current column order, visibility, sorting and filters.
// Grouped headers become merged cells in Excel. Use the toolbar's Export menu
// or call `exportData` on the ref. `:export-defaults` names the file and the sheet for both.
</script>

<template>
  <div>
    <div class="mb-2 flex gap-2">
      <button type="button" :class="button" @click="void grid?.exportData({ format: 'csv' })">Download CSV</button>
      <button type="button" :class="button" @click="void grid?.exportData({ format: 'xlsx' })">Download Excel</button>
      <button type="button" :class="button" @click="void grid?.exportData({ format: 'csv', columns: ['lastName', 'salary'], csvDelimiter: ';', csvDecimal: ',' })">Download names and salaries</button>
    </div>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" ref="grid" :columns="groupedPersonColumns" :data="data" :get-row-id="(r) => r.id" :height="400" selection-mode="multiple" :export-defaults="{ fileName: 'people', sheetName: 'People' }" />
  </div>
</template>
